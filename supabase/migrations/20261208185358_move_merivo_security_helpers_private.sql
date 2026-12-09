-- Move authorization helpers into a non-exposed schema.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

CREATE OR REPLACE FUNCTION private.is_workspace_admin(target_workspace uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1 from public.workspace_memberships wm
    where wm.workspace_id = target_workspace and wm.user_id = (select auth.uid())
      and wm.role in ('owner','admin')
  );
$function$
;

CREATE OR REPLACE FUNCTION private.is_workspace_member(target_workspace uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1 from public.workspace_memberships wm
    where wm.workspace_id = target_workspace and wm.user_id = (select auth.uid())
  );
$function$
;

revoke all on function private.is_workspace_member(uuid) from public, anon;
revoke all on function private.is_workspace_admin(uuid) from public, anon;
grant execute on function private.is_workspace_member(uuid) to authenticated;
grant execute on function private.is_workspace_admin(uuid) to authenticated;

drop policy "Members can add activity" on public."activity_logs";
drop policy "Members can view activity" on public."activity_logs";
drop policy "Admins can create categories" on public."categories";
drop policy "Admins can delete categories" on public."categories";
drop policy "Admins can update categories" on public."categories";
drop policy "Members can view categories" on public."categories";
drop policy "Admins can delete customers" on public."customers";
drop policy "Members can create customers" on public."customers";
drop policy "Members can update customers" on public."customers";
drop policy "Members can view customers" on public."customers";
drop policy "Members can create order items" on public."order_items";
drop policy "Members can delete order items" on public."order_items";
drop policy "Members can update order items" on public."order_items";
drop policy "Members can view order items" on public."order_items";
drop policy "Admins can delete orders" on public."orders";
drop policy "Members can create orders" on public."orders";
drop policy "Members can update orders" on public."orders";
drop policy "Members can view orders" on public."orders";
drop policy "Admins can delete products" on public."products";
drop policy "Members can create products" on public."products";
drop policy "Members can update products" on public."products";
drop policy "Members can view products" on public."products";
drop policy "Users can update their own profile" on public."profiles";
drop policy "Users can view their own profile" on public."profiles";
drop policy "Members can create stock movements" on public."stock_movements";
drop policy "Members can view stock movements" on public."stock_movements";
drop policy "Members can view workspace memberships" on public."workspace_memberships";
drop policy "Workspace admins can update workspace" on public."workspaces";
drop policy "Workspace members can view their workspace" on public."workspaces";
create policy "Members can add activity" on public."activity_logs" as permissive for insert to authenticated with check ((private.is_workspace_member(workspace_id) AND (actor_id = ( SELECT auth.uid() AS uid))));
create policy "Members can view activity" on public."activity_logs" as permissive for select to authenticated using (private.is_workspace_member(workspace_id));
create policy "Admins can create categories" on public."categories" as permissive for insert to authenticated with check (private.is_workspace_admin(workspace_id));
create policy "Admins can delete categories" on public."categories" as permissive for delete to authenticated using (private.is_workspace_admin(workspace_id));
create policy "Admins can update categories" on public."categories" as permissive for update to authenticated using (private.is_workspace_admin(workspace_id)) with check (private.is_workspace_admin(workspace_id));
create policy "Members can view categories" on public."categories" as permissive for select to authenticated using (private.is_workspace_member(workspace_id));
create policy "Admins can delete customers" on public."customers" as permissive for delete to authenticated using (private.is_workspace_admin(workspace_id));
create policy "Members can create customers" on public."customers" as permissive for insert to authenticated with check (private.is_workspace_member(workspace_id));
create policy "Members can update customers" on public."customers" as permissive for update to authenticated using (private.is_workspace_member(workspace_id)) with check (private.is_workspace_member(workspace_id));
create policy "Members can view customers" on public."customers" as permissive for select to authenticated using (private.is_workspace_member(workspace_id));
create policy "Members can create order items" on public."order_items" as permissive for insert to authenticated with check (private.is_workspace_member(workspace_id));
create policy "Members can delete order items" on public."order_items" as permissive for delete to authenticated using (private.is_workspace_member(workspace_id));
create policy "Members can update order items" on public."order_items" as permissive for update to authenticated using (private.is_workspace_member(workspace_id)) with check (private.is_workspace_member(workspace_id));
create policy "Members can view order items" on public."order_items" as permissive for select to authenticated using (private.is_workspace_member(workspace_id));
create policy "Admins can delete orders" on public."orders" as permissive for delete to authenticated using (private.is_workspace_admin(workspace_id));
create policy "Members can create orders" on public."orders" as permissive for insert to authenticated with check (private.is_workspace_member(workspace_id));
create policy "Members can update orders" on public."orders" as permissive for update to authenticated using (private.is_workspace_member(workspace_id)) with check (private.is_workspace_member(workspace_id));
create policy "Members can view orders" on public."orders" as permissive for select to authenticated using (private.is_workspace_member(workspace_id));
create policy "Admins can delete products" on public."products" as permissive for delete to authenticated using (private.is_workspace_admin(workspace_id));
create policy "Members can create products" on public."products" as permissive for insert to authenticated with check (private.is_workspace_member(workspace_id));
create policy "Members can update products" on public."products" as permissive for update to authenticated using (private.is_workspace_member(workspace_id)) with check (private.is_workspace_member(workspace_id));
create policy "Members can view products" on public."products" as permissive for select to authenticated using (private.is_workspace_member(workspace_id));
create policy "Users can update their own profile" on public."profiles" as permissive for update to authenticated using ((id = ( SELECT auth.uid() AS uid))) with check ((id = ( SELECT auth.uid() AS uid)));
create policy "Users can view their own profile" on public."profiles" as permissive for select to authenticated using ((id = ( SELECT auth.uid() AS uid)));
create policy "Members can create stock movements" on public."stock_movements" as permissive for insert to authenticated with check (private.is_workspace_member(workspace_id));
create policy "Members can view stock movements" on public."stock_movements" as permissive for select to authenticated using (private.is_workspace_member(workspace_id));
create policy "Members can view workspace memberships" on public."workspace_memberships" as permissive for select to authenticated using (((user_id = ( SELECT auth.uid() AS uid)) OR private.is_workspace_member(workspace_id)));
create policy "Workspace admins can update workspace" on public."workspaces" as permissive for update to authenticated using (private.is_workspace_admin(id)) with check (private.is_workspace_admin(id));
create policy "Workspace members can view their workspace" on public."workspaces" as permissive for select to authenticated using (private.is_workspace_member(id));

drop function public.is_workspace_member(uuid);
drop function public.is_workspace_admin(uuid);
