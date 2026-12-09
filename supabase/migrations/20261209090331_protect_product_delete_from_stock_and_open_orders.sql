-- Admin product deletion is allowed only when stock is zero and no pending/processing
-- order depends on the product. Enforced in RLS as well as the server action.
drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products"
on public.products
for delete
to authenticated
using (
  private.is_workspace_admin(workspace_id)
  and stock = 0
  and not exists (
    select 1
    from public.order_items oi
    join public.orders o
      on o.id = oi.order_id and o.workspace_id = oi.workspace_id
    where oi.product_id = products.id
      and oi.workspace_id = products.workspace_id
      and o.status in ('pending','processing')
  )
);
