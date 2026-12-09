-- Add covering indexes for foreign keys used by workspace-scoped joins and deletes.
-- Existing workspace-first indexes are retained; these cover FK column order.
create index if not exists activity_logs_actor_id_idx on public.activity_logs (actor_id);
create index if not exists order_items_order_workspace_idx on public.order_items (order_id, workspace_id);
create index if not exists order_items_product_workspace_idx on public.order_items (product_id, workspace_id);
create index if not exists order_items_workspace_idx on public.order_items (workspace_id);
create index if not exists orders_customer_workspace_idx on public.orders (customer_id, workspace_id);
create index if not exists products_category_workspace_idx on public.products (category_id, workspace_id);
create index if not exists stock_movements_product_workspace_idx on public.stock_movements (product_id, workspace_id);
create index if not exists workspaces_owner_id_idx on public.workspaces (owner_id);
