-- Workspace-scoped foreign keys prevent cross-tenant references.
alter table public."activity_logs" add constraint "activity_logs_actor_id_fkey" FOREIGN KEY (actor_id) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table public."activity_logs" add constraint "activity_logs_workspace_id_fkey" FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
alter table public."categories" add constraint "categories_workspace_id_fkey" FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
alter table public."customers" add constraint "customers_workspace_id_fkey" FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
alter table public."order_items" add constraint "order_items_order_id_workspace_id_fkey" FOREIGN KEY (order_id, workspace_id) REFERENCES orders(id, workspace_id) ON DELETE CASCADE;
alter table public."order_items" add constraint "order_items_product_id_workspace_id_fkey" FOREIGN KEY (product_id, workspace_id) REFERENCES products(id, workspace_id) ON DELETE SET NULL (product_id);
alter table public."order_items" add constraint "order_items_workspace_id_fkey" FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
alter table public."orders" add constraint "orders_customer_id_workspace_id_fkey" FOREIGN KEY (customer_id, workspace_id) REFERENCES customers(id, workspace_id) ON DELETE RESTRICT;
alter table public."orders" add constraint "orders_workspace_id_fkey" FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
alter table public."products" add constraint "products_category_id_workspace_id_fkey" FOREIGN KEY (category_id, workspace_id) REFERENCES categories(id, workspace_id) ON DELETE SET NULL (category_id);
alter table public."products" add constraint "products_workspace_id_fkey" FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
alter table public."profiles" add constraint "profiles_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public."stock_movements" add constraint "stock_movements_product_id_workspace_id_fkey" FOREIGN KEY (product_id, workspace_id) REFERENCES products(id, workspace_id) ON DELETE SET NULL (product_id);
alter table public."stock_movements" add constraint "stock_movements_workspace_id_fkey" FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
alter table public."workspace_memberships" add constraint "workspace_memberships_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public."workspace_memberships" add constraint "workspace_memberships_workspace_id_fkey" FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
alter table public."workspaces" add constraint "workspaces_owner_id_fkey" FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE RESTRICT;
