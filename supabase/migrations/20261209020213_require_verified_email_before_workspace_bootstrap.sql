-- Provision a Merivo workspace only after Supabase Auth confirms the user's email.
-- Supabase Auth confirmation must also be enabled in Authentication > Providers.

create or replace function private.bootstrap_merivo_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  display_name text;
  business_name text;
  base_slug text;
  final_slug text;
  target_workspace_id uuid;
begin
  if new.email_confirmed_at is null then
    return new;
  end if;

  display_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1));
  business_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'business_name'), ''), display_name || '''s Workspace');
  base_slug := trim(both '-' from regexp_replace(lower(business_name), '[^a-z0-9]+', '-', 'g'));
  if base_slug = '' then base_slug := 'workspace'; end if;
  final_slug := left(base_slug, 42) || '-' || left(replace(new.id::text, '-', ''), 8);

  insert into public.profiles (id, full_name)
  values (new.id, display_name)
  on conflict (id) do update set full_name = excluded.full_name, updated_at = now();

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

drop trigger if exists on_auth_user_email_verified_merivo on auth.users;
create trigger on_auth_user_email_verified_merivo
after update of email_confirmed_at on auth.users
for each row
when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
execute function private.bootstrap_merivo_user();
