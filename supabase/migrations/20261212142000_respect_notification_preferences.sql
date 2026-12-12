create or replace function private.enqueue_merivo_new_order_notification()
returns trigger language plpgsql security definer set search_path to '' as $function$
declare customer_label text; notifications_enabled boolean;
begin
  select coalesce((w.settings #>> '{preferences,emailNotifications}')::boolean, true)
    into notifications_enabled from public.workspaces w where w.id=new.workspace_id;
  if not coalesce(notifications_enabled,true) then return new; end if;
  select coalesce(nullif(trim(c.name),''),'Walk-in customer') into customer_label
    from public.customers c where c.id=new.customer_id and c.workspace_id=new.workspace_id;
  insert into public.workspace_notification_outbox(workspace_id,event_type,reference_id,payload)
  values(new.workspace_id,'new_order',new.id,jsonb_build_object('order_id',new.id,'order_number',new.number,'amount',new.total,'channel',new.channel,'customer',coalesce(customer_label,'Walk-in customer'),'status',new.status))
  on conflict do nothing;
  return new;
end;$function$;

create or replace function private.enqueue_merivo_low_stock_notification()
returns trigger language plpgsql security definer set search_path to '' as $function$
declare alerts_enabled boolean;
begin
  select coalesce((w.settings #>> '{preferences,lowStockAlerts}')::boolean, true)
    into alerts_enabled from public.workspaces w where w.id=new.workspace_id;
  if not coalesce(alerts_enabled,true) then return new; end if;
  if new.stock <= new.reorder_level and old.stock > old.reorder_level then
    insert into public.workspace_notification_outbox(workspace_id,event_type,reference_id,payload)
    values(new.workspace_id,'low_stock',new.id,jsonb_build_object('product_id',new.id,'product_name',new.name,'sku',coalesce(new.sku,''),'stock',new.stock,'reorder_level',new.reorder_level));
  end if;
  return new;
end;$function$;