-- Also notify when a newly created product starts at or below its configured reorder threshold.
drop trigger if exists merivo_notify_low_stock_insert on public.products;
create trigger merivo_notify_low_stock_insert
after insert on public.products
for each row execute function private.enqueue_merivo_low_stock_notification();

create or replace function private.enqueue_merivo_low_stock_notification()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if new.stock <= new.reorder_level
     and (tg_op = 'INSERT' or old.stock > old.reorder_level) then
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
