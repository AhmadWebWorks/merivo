-- New product rows always begin with the table default stock=0.
-- Stock can only be added via the private atomic inventory RPC.
revoke insert on public.products from anon, authenticated;
grant insert (workspace_id, sku, name, category_id, category_name, price, cost, reorder_level, status, description)
on public.products to authenticated;
