-- Workspace invitations: owners invite people by email without requiring them to create a business workspace.
create table if not exists public.workspace_invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null,
  invited_by uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role = 'member'),
  status text not null default 'pending' check (status in ('pending','accepted','cancelled','expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  constraint workspace_invitations_email_normalized check (email = lower(trim(email)))
);
create unique index if not exists workspace_invitations_pending_email_workspace_idx
  on public.workspace_invitations (workspace_id, email) where status = 'pending';
create index if not exists workspace_invitations_email_status_idx
  on public.workspace_invitations (email, status, expires_at);
alter table public.workspace_invitations enable row level security;
revoke all on public.workspace_invitations from anon, authenticated;
grant all on public.workspace_invitations to service_role;

-- On first email verification, attach an invited account to its employer's workspace.
-- Only non-invited registrations receive a new owner workspace.
create or replace function private.bootstrap_merivo_user()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  display_name text;
  business_name text;
  base_slug text;
  final_slug text;
  target_workspace_id uuid;
  invitation record;
begin
  if new.email_confirmed_at is null then
    return new;
  end if;

  display_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1));

  select wi.id, wi.workspace_id into invitation
  from public.workspace_invitations wi
  where wi.email = lower(new.email)
    and wi.status = 'pending'
    and wi.expires_at > now()
  order by wi.created_at desc
  limit 1;

  insert into public.profiles (id, full_name)
  values (new.id, display_name)
  on conflict (id) do update
    set full_name = coalesce(nullif(public.profiles.full_name, ''), excluded.full_name),
        updated_at = now();

  if invitation.id is not null then
    insert into public.workspace_memberships (workspace_id, user_id, role)
    values (invitation.workspace_id, new.id, 'member')
    on conflict (workspace_id, user_id) do nothing;

    update public.workspace_invitations
    set status = 'accepted', accepted_at = now()
    where id = invitation.id;
    return new;
  end if;

  business_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'business_name'), ''), display_name || '''s Workspace');
  base_slug := trim(both '-' from regexp_replace(lower(business_name), '[^a-z0-9]+', '-', 'g'));
  if base_slug = '' then base_slug := 'workspace'; end if;
  final_slug := left(base_slug, 42) || '-' || left(replace(new.id::text, '-', ''), 8);

  select w.id into target_workspace_id
  from public.workspaces w
  where w.owner_id = new.id
  order by w.created_at
  limit 1;

  if target_workspace_id is null then
    insert into public.workspaces (name, slug, owner_id)
    values (business_name, final_slug, new.id)
    returning id into target_workspace_id;
  end if;

  insert into public.workspace_memberships (workspace_id, user_id, role)
  values (target_workspace_id, new.id, 'owner')
  on conflict (workspace_id, user_id) do nothing;

  return new;
end;
$function$;

comment on table public.workspace_invitations is 'Pending and accepted email invitations to join an existing Merivo workspace. Access is restricted to service role.';
