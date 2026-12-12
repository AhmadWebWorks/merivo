-- Keep all single-workspace RPCs aligned with the most recently accepted workspace membership.
-- This ensures an invited existing user operates in the workspace they just joined.
-- Keep transaction implementations private and expose only SECURITY INVOKER RPC wrappers.
CREATE OR REPLACE FUNCTION private.merivo_adjust_stock(p_product_id uuid, p_change integer, p_reason text DEFAULT ''::text)
 RETURNS TABLE(product_id uuid, new_stock integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := auth.uid();
  v_workspace uuid;
  v_stock integer;
  v_new_stock integer;
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if p_product_id is null or p_change is null or p_change = 0 then
    raise exception 'Choose a product and a non-zero stock change' using errcode = '22023';
  end if;
  if length(coalesce(p_reason, '')) > 240 then raise exception 'Reason is too long' using errcode = '22023'; end if;

  select wm.workspace_id into v_workspace
  from public.workspace_memberships wm
  where wm.user_id = v_user
  order by wm.created_at desc
  limit 1;
  if v_workspace is null then raise exception 'Workspace membership required' using errcode = '42501'; end if;

  select p.stock into v_stock
  from public.products p
  where p.id = p_product_id and p.workspace_id = v_workspace and p.status = 'active'
  for update;
  if not found then raise exception 'Product not found in this workspace' using errcode = 'P0002'; end if;

  v_new_stock := v_stock + p_change;
  if v_new_stock < 0 then raise exception 'Stock cannot become negative' using errcode = '22023'; end if;

  update public.products set stock = v_new_stock, updated_at = now()
  where id = p_product_id and workspace_id = v_workspace;

  insert into public.stock_movements(workspace_id, product_id, change, resulting_stock, reason)
  values(v_workspace, p_product_id, p_change, v_new_stock, coalesce(nullif(trim(p_reason), ''), 'Manual adjustment'));

  insert into public.activity_logs(workspace_id, actor_id, type, message)
  values(v_workspace, v_user, 'inventory', 'Stock adjusted by ' || p_change::text || ' units.');

  return query select p_product_id, v_new_stock;
end;
$function$
;

CREATE OR REPLACE FUNCTION private.merivo_create_order(p_customer_id uuid, p_channel text, p_notes text, p_items jsonb)
 RETURNS TABLE(order_id uuid, order_number text, order_total numeric)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := auth.uid();
  v_workspace uuid;
  v_order_id uuid;
  v_number text;
  v_total numeric := 0;
  v_item record;
  v_product public.products%rowtype;
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  select wm.workspace_id into v_workspace
  from public.workspace_memberships wm
  where wm.user_id = v_user
  order by wm.created_at desc
  limit 1;
  if v_workspace is null then raise exception 'Workspace membership required' using errcode = '42501'; end if;

  if p_channel is null or p_channel not in ('online', 'wholesale', 'in-store') then raise exception 'Invalid order channel' using errcode = '22023'; end if;
  if length(coalesce(p_notes, '')) > 2000 then raise exception 'Order notes are too long' using errcode = '22023'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 100 then
    raise exception 'Add between 1 and 100 order lines' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
    where x.product_id is null or x.quantity is null or x.quantity < 1 or x.quantity > 100000
  ) then raise exception 'Each line needs a valid product and positive quantity' using errcode = '22023'; end if;

  if p_customer_id is not null and not exists (
    select 1 from public.customers c where c.id = p_customer_id and c.workspace_id = v_workspace
  ) then raise exception 'Customer not found in this workspace' using errcode = '22023'; end if;

  for v_item in
    select x.product_id, sum(x.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
    group by x.product_id
    order by x.product_id
  loop
    select p.* into v_product
    from public.products p
    where p.id = v_item.product_id and p.workspace_id = v_workspace and p.status = 'active'
    for update;
    if not found then raise exception 'An order product is unavailable' using errcode = '22023'; end if;
    if v_product.stock < v_item.quantity then
      raise exception 'Insufficient stock for % (available %, requested %)', v_product.name, v_product.stock, v_item.quantity using errcode = '22023';
    end if;
    v_total := v_total + (v_product.price * v_item.quantity);
  end loop;

  v_order_id := gen_random_uuid();
  v_number := 'MV-' || to_char(now() at time zone 'UTC', 'YYYYMMDD') || '-' || upper(substr(replace(v_order_id::text, '-', ''), 1, 8));
  insert into public.orders(id, workspace_id, number, customer_id, status, channel, total, notes)
  values(v_order_id, v_workspace, v_number, p_customer_id, 'pending', p_channel, v_total, coalesce(p_notes, ''));

  for v_item in
    select x.product_id, sum(x.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
    group by x.product_id
    order by x.product_id
  loop
    select p.* into v_product from public.products p
    where p.id = v_item.product_id and p.workspace_id = v_workspace for update;
    insert into public.order_items(workspace_id, order_id, product_id, name, sku, price, quantity)
    values(v_workspace, v_order_id, v_product.id, v_product.name, coalesce(v_product.sku, ''), v_product.price, v_item.quantity);
    update public.products set stock = stock - v_item.quantity, updated_at = now()
    where id = v_product.id and workspace_id = v_workspace;
    insert into public.stock_movements(workspace_id, product_id, change, resulting_stock, reason)
    values(v_workspace, v_product.id, -v_item.quantity, v_product.stock - v_item.quantity, 'Order ' || v_number);
  end loop;

  insert into public.activity_logs(workspace_id, actor_id, type, message)
  values(v_workspace, v_user, 'order', 'Created order ' || v_number || ' and reserved stock.');
  return query select v_order_id, v_number, v_total;
end;
$function$
;

CREATE OR REPLACE FUNCTION private.merivo_update_order_status(p_order_id uuid, p_new_status text)
 RETURNS TABLE(order_id uuid, new_status text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := auth.uid();
  v_workspace uuid;
  v_order public.orders%rowtype;
  v_item record;
  v_product public.products%rowtype;
  v_new_stock integer;
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  select wm.workspace_id into v_workspace
  from public.workspace_memberships wm
  where wm.user_id = v_user
  order by wm.created_at desc
  limit 1;
  if v_workspace is null then raise exception 'Workspace membership required' using errcode = '42501'; end if;

  select o.* into v_order from public.orders o
  where o.id = p_order_id and o.workspace_id = v_workspace
  for update;
  if not found then raise exception 'Order not found' using errcode = 'P0002'; end if;

  if p_new_status not in ('processing', 'shipped', 'delivered', 'cancelled') then
    raise exception 'Invalid order status' using errcode = '22023';
  end if;
  if p_new_status = v_order.status then
    return query select v_order.id, v_order.status;
    return;
  end if;

  if not (
    (v_order.status = 'pending' and p_new_status in ('processing','cancelled')) or
    (v_order.status = 'processing' and p_new_status in ('shipped','cancelled')) or
    (v_order.status = 'shipped' and p_new_status = 'delivered')
  ) then raise exception 'This order status transition is not allowed' using errcode = '22023'; end if;

  if p_new_status = 'cancelled' then
    for v_item in
      select oi.product_id, sum(oi.quantity)::integer as quantity
      from public.order_items oi
      where oi.order_id = v_order.id and oi.workspace_id = v_workspace and oi.product_id is not null
      group by oi.product_id
      order by oi.product_id
    loop
      select p.* into v_product from public.products p
      where p.id = v_item.product_id and p.workspace_id = v_workspace
      for update;
      if not found then raise exception 'A product for this order no longer exists' using errcode = '23503'; end if;
      v_new_stock := v_product.stock + v_item.quantity;
      update public.products set stock = v_new_stock, updated_at = now()
      where id = v_product.id and workspace_id = v_workspace;
      insert into public.stock_movements(workspace_id, product_id, change, resulting_stock, reason)
      values(v_workspace, v_product.id, v_item.quantity, v_new_stock, 'Cancellation ' || v_order.number);
    end loop;
  end if;

  update public.orders set status = p_new_status, updated_at = now()
  where id = v_order.id and workspace_id = v_workspace;

  insert into public.activity_logs(workspace_id, actor_id, type, message)
  values(v_workspace, v_user, 'order', 'Order ' || v_order.number || ' changed to ' || p_new_status || '.');

  return query select v_order.id, p_new_status;
end;
$function$
;

revoke all on function private.merivo_adjust_stock(uuid, integer, text) from public, anon;
revoke all on function private.merivo_create_order(uuid, text, text, jsonb) from public, anon;
revoke all on function private.merivo_update_order_status(uuid, text) from public, anon;
grant execute on function private.merivo_adjust_stock(uuid, integer, text) to authenticated;
grant execute on function private.merivo_create_order(uuid, text, text, jsonb) to authenticated;
grant execute on function private.merivo_update_order_status(uuid, text) to authenticated;

CREATE OR REPLACE FUNCTION public.merivo_adjust_stock(p_product_id uuid, p_change integer, p_reason text DEFAULT ''::text)
 RETURNS TABLE(product_id uuid, new_stock integer)
 LANGUAGE sql
 SET search_path TO ''
AS $function$ select * from private.merivo_adjust_stock(p_product_id, p_change, p_reason); $function$
;

CREATE OR REPLACE FUNCTION public.merivo_create_order(p_customer_id uuid, p_channel text, p_notes text, p_items jsonb)
 RETURNS TABLE(order_id uuid, order_number text, order_total numeric)
 LANGUAGE sql
 SET search_path TO ''
AS $function$ select * from private.merivo_create_order(p_customer_id, p_channel, p_notes, p_items); $function$
;

CREATE OR REPLACE FUNCTION public.merivo_update_order_status(p_order_id uuid, p_new_status text)
 RETURNS TABLE(order_id uuid, new_status text)
 LANGUAGE sql
 SET search_path TO ''
AS $function$ select * from private.merivo_update_order_status(p_order_id, p_new_status); $function$
;

revoke all on function public.merivo_adjust_stock(uuid, integer, text) from public, anon;
revoke all on function public.merivo_create_order(uuid, text, text, jsonb) from public, anon;
revoke all on function public.merivo_update_order_status(uuid, text) from public, anon;
grant execute on function public.merivo_adjust_stock(uuid, integer, text) to authenticated;
grant execute on function public.merivo_create_order(uuid, text, text, jsonb) to authenticated;
grant execute on function public.merivo_update_order_status(uuid, text) to authenticated;


CREATE OR REPLACE FUNCTION private.merivo_update_workspace_settings(p_full_name text, p_business_name text, p_currency text, p_timezone text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := auth.uid();
  v_workspace uuid;
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if p_full_name is null or char_length(trim(p_full_name)) < 2 or char_length(trim(p_full_name)) > 120 then
    raise exception 'Invalid display name' using errcode = '22023';
  end if;
  if p_business_name is null or char_length(trim(p_business_name)) < 2 or char_length(trim(p_business_name)) > 120 then
    raise exception 'Invalid business name' using errcode = '22023';
  end if;
  if p_currency is null or p_currency !~ '^[A-Z]{3}$' then
    raise exception 'Invalid currency code' using errcode = '22023';
  end if;
  if p_timezone is null or char_length(trim(p_timezone)) < 1 or char_length(trim(p_timezone)) > 80 then
    raise exception 'Invalid timezone' using errcode = '22023';
  end if;

  select wm.workspace_id into v_workspace
  from public.workspace_memberships wm
  where wm.user_id = v_user and wm.role in ('owner','admin')
  order by wm.created_at desc limit 1;
  if v_workspace is null then raise exception 'Workspace admin role required' using errcode = '42501'; end if;

  update public.profiles set full_name = trim(p_full_name), updated_at = now() where id = v_user;
  update public.workspaces set name = trim(p_business_name), currency = p_currency, timezone = trim(p_timezone), updated_at = now()
  where id = v_workspace;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.merivo_update_workspace_settings(p_full_name text, p_business_name text, p_currency text, p_timezone text)
 RETURNS void
 LANGUAGE sql
 SET search_path TO ''
AS $function$ select private.merivo_update_workspace_settings(p_full_name,p_business_name,p_currency,p_timezone); $function$
;

revoke all on function private.merivo_update_workspace_settings(text,text,text,text) from public, anon;
grant execute on function private.merivo_update_workspace_settings(text,text,text,text) to authenticated;
revoke all on function public.merivo_update_workspace_settings(text,text,text,text) from public, anon;
grant execute on function public.merivo_update_workspace_settings(text,text,text,text) to authenticated;
