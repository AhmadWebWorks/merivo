-- Phase 4 hardening: atomic Paddle event processing, stale-event protection,
-- and explicit database-level RBAC/entitlement boundaries.

create or replace function public.merivo_process_paddle_subscription_event(
  p_event_id text,
  p_event_type text,
  p_occurred_at timestamptz,
  p_payload jsonb,
  p_workspace_id uuid,
  p_subscription_id text,
  p_status text,
  p_customer_id text,
  p_price_id text,
  p_period_start timestamptz,
  p_period_end timestamptz,
  p_cancel_at_period_end boolean,
  p_canceled_at timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_processed_at timestamptz;
  v_current public.workspace_subscriptions%rowtype;
begin
  if p_event_id is null or length(trim(p_event_id)) = 0
     or p_event_type is null or length(trim(p_event_type)) = 0
     or p_occurred_at is null or p_payload is null then
    raise exception 'A complete Paddle event is required' using errcode = '22023';
  end if;

  insert into public.billing_webhook_events(event_id, event_type, occurred_at, payload)
  values (p_event_id, p_event_type, p_occurred_at, p_payload)
  on conflict (event_id) do nothing;

  -- The unique event row is also the per-event mutex. Concurrent retries wait here.
  select e.processed_at into v_processed_at
  from public.billing_webhook_events e
  where e.event_id = p_event_id
  for update;

  if v_processed_at is not null then
    return jsonb_build_object('received', true, 'duplicate', true);
  end if;

  if p_event_type not in ('subscription.created', 'subscription.updated', 'subscription.canceled') then
    update public.billing_webhook_events
    set processed_at = now(), processing_error = null
    where event_id = p_event_id;
    return jsonb_build_object('received', true, 'ignored', true);
  end if;

  if p_workspace_id is null or p_subscription_id is null or length(trim(p_subscription_id)) = 0
     or p_status is null
     or p_status not in ('trialing', 'active', 'past_due', 'paused', 'canceled') then
    raise exception 'Paddle subscription data is incomplete or invalid' using errcode = '22023';
  end if;

  select s.* into v_current
  from public.workspace_subscriptions s
  where s.workspace_id = p_workspace_id
  for update;

  if not found then
    raise exception 'Workspace subscription record was not found' using errcode = 'P0002';
  end if;

  -- Ignore delayed events that would roll a workspace back to an older billing state.
  if v_current.last_provider_event_at is not null
     and p_occurred_at < v_current.last_provider_event_at then
    update public.billing_webhook_events
    set processed_at = now(), processing_error = 'Ignored stale event; a newer subscription event is already applied.'
    where event_id = p_event_id;
    return jsonb_build_object('received', true, 'stale', true);
  end if;

  -- A delayed event for a replaced subscription must never overwrite the new one.
  if v_current.provider_subscription_id is not null
     and v_current.provider_subscription_id <> p_subscription_id
     and not (
       p_event_type = 'subscription.created'
       and v_current.status in ('canceled', 'past_due', 'paused')
     ) then
    update public.billing_webhook_events
    set processed_at = now(), processing_error = 'Ignored event for a superseded subscription.'
    where event_id = p_event_id;
    return jsonb_build_object('received', true, 'superseded', true);
  end if;

  update public.workspace_subscriptions
  set plan_key = 'premium',
      status = p_status,
      billing_provider = 'paddle',
      provider_customer_id = p_customer_id,
      provider_subscription_id = p_subscription_id,
      provider_price_id = p_price_id,
      billing_interval = 'month',
      current_period_start = p_period_start,
      current_period_end = p_period_end,
      cancel_at_period_end = coalesce(p_cancel_at_period_end, false),
      canceled_at = case when p_status = 'canceled' then coalesce(p_canceled_at, p_occurred_at) else null end,
      last_provider_event_at = p_occurred_at
  where workspace_id = p_workspace_id;

  update public.billing_webhook_events
  set processed_at = now(), processing_error = null
  where event_id = p_event_id;

  return jsonb_build_object('received', true, 'processed', true);
end;
$function$;

revoke all on function public.merivo_process_paddle_subscription_event(
  text, text, timestamptz, jsonb, uuid, text, text, text, text, timestamptz, timestamptz, boolean, timestamptz
) from public, anon, authenticated;
grant execute on function public.merivo_process_paddle_subscription_event(
  text, text, timestamptz, jsonb, uuid, text, text, text, text, timestamptz, timestamptz, boolean, timestamptz
) to service_role;

comment on function public.merivo_process_paddle_subscription_event(
  text, text, timestamptz, jsonb, uuid, text, text, text, text, timestamptz, timestamptz, boolean, timestamptz
) is 'Service-role-only atomic Paddle webhook processor with event idempotency and stale/superseded subscription protection.';

-- Make the intended RBAC boundary explicit: transactional order lines and stock
-- history are read-only to authenticated clients. Trusted SECURITY DEFINER
-- transaction functions remain responsible for writes.
revoke insert, update, delete, truncate, references, trigger
on public.order_items, public.stock_movements
from public, anon, authenticated;

-- Stock may only be changed through the atomic inventory/order workflows.
revoke update (stock) on public.products from anon, authenticated;

-- Subscription state and raw provider events remain server-managed.
revoke insert, update, delete, truncate, references, trigger
on public.workspace_subscriptions, public.billing_webhook_events
from anon, authenticated;

