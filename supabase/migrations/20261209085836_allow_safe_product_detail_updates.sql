-- Product details are editable by workspace members, but stock remains writable
-- only through the atomic inventory/order functions in the private schema.
grant update (sku, name, category_id, category_name, price, cost, reorder_level, status, description, updated_at)
on public.products to authenticated;
