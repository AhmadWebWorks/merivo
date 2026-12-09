-- Merivo Phase 4 foundation: workspace plans, subscription mirror, webhook idempotency,
-- and database-enforced Free tier limits. Roles remain independent from plan entitlements.

create schema if not exists private;

create table public.workspace_subscriptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.workspaces(id) on delete cascade,
  plan_key text not null default 'free' check (plan_key in ('free','premium')),
  status text not null default 'free' check (status in ('free','trialing','active','past_due','paused','canceled')),
  billing_provider text check (billing_provider in ('paddle')),
  provider_customer_id text,
  provider_subscription_id text unique,
  provider_price_id text,
  billing_interval text check (billing_interval in ('month')),
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  canceled_at timestamptz,
  last_provider_event_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workspace_subscription_state_check check (
    (plan_key = 'free' and status = 'free' and billing_provider is null and provider_subscription_id is null)
    or
    (plan_key = 'premium' and status <> 'free' and billing_provider = 'paddle')
  )
);

create index workspace_subscriptions_plan_status_idx
  on public.workspace_subscriptions(plan_key, status);

create table public.billing_webhook_events (
  event_id text primary key,
  event_type text not null,
  occurred_at timestamptz,
  processed_at timestamptz,
  processing_error text,
  payload jsonb not null,
  received_at timestamptz not null default now()
);

alter table public.workspace_subscriptions enable row level security;
alter table public.billing_webhook_events enable row level security;

revoke all on public.workspace_subscriptions from anon, authenticated;
grant select on public.workspace_subscriptions to authenticated;
revoke all on public.billing_webhook_events from anon, authenticated;

create policy "Workspace members can view their subscription"
  on public.workspace_subscriptions
  for select to authenticated
  using (
    exists (
      select 1 from public.workspace_memberships wm
      where wm.workspace_id = workspace_subscriptions.workspace_id
        and wm.user_id = (select auth.uid())
    )
  );

insert into public.workspace_subscriptions(workspace_id)
select w.id from public.workspaces w
on conflict (workspace_id) do nothing;

create or replace function private.merivo_create_free_subscription()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.workspace_subscriptions(workspace_id)
  values (new.id)
  on conflict (workspace_id) do nothing;
  return new;
end;
$$;

revoke all on function private.merivo_create_free_subscription() from public, anon, authenticated;

drop trigger if exists merivo_create_free_subscription on public.workspaces;
create trigger merivo_create_free_subscription
after insert on public.workspaces
for each row execute function private.merivo_create_free_subscription();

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
  if not found then
    raise exception 'Workspace not found' using errcode = '23503';
  end if;

  select s.plan_key, s.status into v_plan, v_status
  from public.workspace_subscriptions s
  where s.workspace_id = new.workspace_id;

  if not found then
    insert into public.workspace_subscriptions(workspace_id) values (new.workspace_id)
    on conflict (workspace_id) do nothing;
    v_plan := 'free';
    v_status := 'free';
  end if;

  v_limit := case when v_plan = 'premium' and v_status in ('active','trialing') then null else 100 end;
  if v_limit is not null then
    select count(*) into v_count from public.products p where p.workspace_id = new.workspace_id;
    if v_count >= v_limit then
      raise exception 'Free plan product limit reached (100). Upgrade to Premium to add more products.'
        using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.merivo_enforce_product_entitlement() from public, anon, authenticated;

drop trigger if exists merivo_enforce_product_entitlement on public.products;
create trigger merivo_enforce_product_entitlement
before insert on public.products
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
  v_count integer;
begin
  perform 1 from public.workspaces w where w.id = new.workspace_id for update;
  if not found then
    raise exception 'Workspace not found' using errcode = '23503';
  end if;

  select s.plan_key, s.status into v_plan, v_status
  from public.workspace_subscriptions s
  where s.workspace_id = new.workspace_id;

  if not found then
    insert into public.workspace_subscriptions(workspace_id) values (new.workspace_id)
    on conflict (workspace_id) do nothing;
    v_plan := 'free';
    v_status := 'free';
  end if;

  if not (v_plan = 'premium' and v_status in ('active','trialing')) then
    select count(*) into v_count
    from public.workspace_memberships wm
    where wm.workspace_id = new.workspace_id;
    if v_count >= 2 then
      raise exception 'Free plan allows 2 workspace users. Upgrade to Premium to add more members.'
        using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.merivo_enforce_member_entitlement() from public, anon, authenticated;

drop trigger if exists merivo_enforce_member_entitlement on public.workspace_memberships;
create trigger merivo_enforce_member_entitlement
before insert on public.workspace_memberships
for each row execute function private.merivo_enforce_member_entitlement();

create or replace function private.merivo_touch_subscription_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function private.merivo_touch_subscription_updated_at() from public, anon, authenticated;

drop trigger if exists merivo_touch_subscription_updated_at on public.workspace_subscriptions;
create trigger merivo_touch_subscription_updated_at
before update on public.workspace_subscriptions
for each row execute function private.merivo_touch_subscription_updated_at();
