-- Durable notification outbox. The DB triggers enqueue events; the Edge Function delivers them through Brevo.
create table if not exists public.workspace_notification_outbox (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  event_type text not null check (event_type in ('new_order', 'low_stock')),
  reference_id uuid not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  attempts integer not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index if not exists workspace_notification_outbox_pending_idx
  on public.workspace_notification_outbox (created_at)
  where status = 'pending';

alter table public.workspace_notification_outbox enable row level security;
revoke all on public.workspace_notification_outbox from public, anon, authenticated;
grant all on public.workspace_notification_outbox to service_role;

create or replace function private.enqueue_merivo_new_order_notification()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  customer_label text;
begin
  select coalesce(nullif(trim(c.name), ''), 'Walk-in customer')
    into customer_label
  from public.customers c
  where c.id = new.customer_id and c.workspace_id = new.workspace_id;

  insert into public.workspace_notification_outbox(workspace_id, event_type, reference_id, payload)
  values (
    new.workspace_id,
    'new_order',
    new.id,
    jsonb_build_object(
      'order_id', new.id,
      'order_number', new.number,
      'amount', new.total,
      'channel', new.channel,
      'customer', coalesce(customer_label, 'Walk-in customer'),
      'status', new.status
    )
  )
  on conflict do nothing;
  return new;
end;
$function$;

drop trigger if exists merivo_notify_new_order on public.orders;
create trigger merivo_notify_new_order
after insert on public.orders
for each row execute function private.enqueue_merivo_new_order_notification();

create or replace function private.enqueue_merivo_low_stock_notification()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if new.stock <= new.reorder_level and old.stock > old.reorder_level then
    insert into public.workspace_notification_outbox(workspace_id, event_type, reference_id, payload)
    values (
      new.workspace_id,
      'low_stock',
      new.id,
      jsonb_build_object(
        'product_id', new.id,
        'product_name', new.name,
        'sku', coalesce(new.sku, ''),
        'stock', new.stock,
        'reorder_level', new.reorder_level
      )
    );
  end if;
  return new;
end;
$function$;

drop trigger if exists merivo_notify_low_stock on public.products;
create trigger merivo_notify_low_stock
after update of stock, reorder_level on public.products
for each row execute function private.enqueue_merivo_low_stock_notification();
