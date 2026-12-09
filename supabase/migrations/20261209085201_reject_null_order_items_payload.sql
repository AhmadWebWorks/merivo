-- Reject null and malformed order item payloads before any order writes.
CREATE OR REPLACE FUNCTION public.merivo_create_order(p_customer_id uuid, p_channel text, p_notes text, p_items jsonb)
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
  order by wm.created_at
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
