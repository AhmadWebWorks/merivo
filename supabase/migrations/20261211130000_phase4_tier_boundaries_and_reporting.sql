-- Phase 4 tier boundaries and Premium reporting foundations.
-- Free: 20 products, owner only. Premium: 100 products, five workspace members total.

alter table public.orders
  add column if not exists invoice_status text not null default 'not_issued',
  add column if not exists invoice_number text,
  add column if not exists invoice_issued_at timestamptz,
  add column if not exists invoice_due_at timestamptz,
  add column if not exists invoice_paid_at timestamptz;

alter table public.orders
  drop constraint if exists orders_invoice_status_check;
alter table public.orders
  add constraint orders_invoice_status_check
  check (invoice_status in ('not_issued','issued','paid','overdue'));

create unique index if not exists orders_workspace_invoice_number_idx
  on public.orders(workspace_id, invoice_number)
  where invoice_number is not null;

create or replace function private.merivo_enforce_product_entitlement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan text;
  v_status text;
  v_limit integer;
  v_count integer;
begin
  perform 1 from public.workspaces w where w.id = new.workspace_id for update;
  if not found then raise exception 'Workspace not found' using errcode = '23503'; end if;

  select s.plan_key, s.status into v_plan, v_status
  from public.workspace_subscriptions s where s.workspace_id = new.workspace_id;

  if not found then
    insert into public.workspace_subscriptions(workspace_id) values (new.workspace_id)
    on conflict (workspace_id) do nothing;
    v_plan := 'free';
    v_status := 'free';
  end if;

  v_limit := case when v_plan = 'premium' and v_status in ('active','trialing') then 100 else 20 end;
  select count(*) into v_count from public.products p
  where p.workspace_id = new.workspace_id and p.id is distinct from new.id;

  if v_count >= v_limit then
    raise exception 'Product limit reached (%). Upgrade your plan to add more products.', v_limit
      using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke all on function private.merivo_enforce_product_entitlement() from public, anon, authenticated;
drop trigger if exists merivo_enforce_product_entitlement on public.products;
create trigger merivo_enforce_product_entitlement
before insert or update of workspace_id on public.products
for each row execute function private.merivo_enforce_product_entitlement();

create or replace function private.merivo_enforce_member_entitlement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan text;
  v_status text;
  v_limit integer;
  v_count integer;
begin
  perform 1 from public.workspaces w where w.id = new.workspace_id for update;
  if not found then raise exception 'Workspace not found' using errcode = '23503'; end if;

  select s.plan_key, s.status into v_plan, v_status
  from public.workspace_subscriptions s where s.workspace_id = new.workspace_id;

  if not found then
    insert into public.workspace_subscriptions(workspace_id) values (new.workspace_id)
    on conflict (workspace_id) do nothing;
    v_plan := 'free';
    v_status := 'free';
  end if;

  v_limit := case when v_plan = 'premium' and v_status in ('active','trialing') then 5 else 1 end;
  select count(*) into v_count from public.workspace_memberships wm
  where wm.workspace_id = new.workspace_id;

  if v_count >= v_limit then
    raise exception 'Workspace member limit reached (%). Upgrade to Premium to add more people.', v_limit
      using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke all on function private.merivo_enforce_member_entitlement() from public, anon, authenticated;
drop trigger if exists merivo_enforce_member_entitlement on public.workspace_memberships;
create trigger merivo_enforce_member_entitlement
before insert on public.workspace_memberships
for each row execute function private.merivo_enforce_member_entitlement();

create or replace function public.merivo_create_workspace_invitation(
  p_workspace_id uuid,
  p_email text,
  p_invited_by uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_plan text;
  v_subscription_status text;
  v_member_count integer;
  v_pending_count integer;
  v_limit integer;
  v_invitation_id uuid;
begin
  if p_email is null or p_email <> lower(trim(p_email))
     or p_email !~ '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$'
     or char_length(p_email) > 254 then
    raise exception 'Invalid invitation email' using errcode = '22023';
  end if;

  perform 1 from public.workspaces w where w.id = p_workspace_id for update;
  if not found then raise exception 'Workspace not found' using errcode = '23503'; end if;

  if not exists (
    select 1 from public.workspace_memberships wm
    where wm.workspace_id = p_workspace_id and wm.user_id = p_invited_by and wm.role = 'owner'
  ) then
    raise exception 'Only the workspace owner can invite members' using errcode = '42501';
  end if;

  update public.workspace_invitations set status = 'expired'
  where workspace_id = p_workspace_id and status = 'pending' and expires_at <= now();

  if exists (
    select 1 from public.workspace_invitations wi
    where wi.workspace_id = p_workspace_id and wi.email = p_email
      and wi.status = 'pending' and wi.expires_at > now()
  ) then
    raise exception 'An invitation is already pending for this email' using errcode = '23505';
  end if;

  select s.plan_key, s.status into v_plan, v_subscription_status
  from public.workspace_subscriptions s where s.workspace_id = p_workspace_id;

  v_limit := case when coalesce(v_plan,'free') = 'premium'
    and coalesce(v_subscription_status,'free') in ('active','trialing') then 5 else 1 end;

  select count(*) into v_member_count
  from public.workspace_memberships wm where wm.workspace_id = p_workspace_id;

  select count(*) into v_pending_count
  from public.workspace_invitations wi
  where wi.workspace_id = p_workspace_id and wi.status = 'pending' and wi.expires_at > now();

  if v_member_count + v_pending_count >= v_limit then
    raise exception 'This workspace has reached its % member limit. Free includes only the owner; Premium allows five people total.', v_limit
      using errcode = '23514';
  end if;

  insert into public.workspace_invitations (workspace_id, email, invited_by, role)
  values (p_workspace_id, p_email, p_invited_by, 'member')
  returning id into v_invitation_id;

  return v_invitation_id;
end;
$function$;

revoke all on function public.merivo_create_workspace_invitation(uuid,text,uuid) from public, anon;
grant execute on function public.merivo_create_workspace_invitation(uuid,text,uuid) to service_role;
