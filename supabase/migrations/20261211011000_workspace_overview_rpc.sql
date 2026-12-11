-- Consolidate the workspace overview into one database round-trip.
create or replace function public.merivo_workspace_overview()
returns jsonb
language sql
stable
security invoker
set search_path to ''
as $function$
  with active_workspace as (
    select wm.workspace_id, wm.role
    from public.workspace_memberships wm
    where wm.user_id = (select auth.uid())
    order by wm.created_at desc
    limit 1
  )
  select jsonb_build_object(
    'profile', (
      select jsonb_build_object('full_name', p.full_name)
      from public.profiles p
      where p.id = (select auth.uid())
    ),
    'workspace', (
      select jsonb_build_object(
        'id', w.id,
        'name', w.name,
        'currency', w.currency,
        'timezone', w.timezone,
        'role', aw.role,
        'counts', jsonb_build_object(
          'products', (select count(*) from public.products p where p.workspace_id = w.id),
          'customers', (select count(*) from public.customers c where c.workspace_id = w.id),
          'orders', (select count(*) from public.orders o where o.workspace_id = w.id),
          'out_of_stock', (select count(*) from public.products p where p.workspace_id = w.id and p.stock <= 0)
        )
      )
      from active_workspace aw
      join public.workspaces w on w.id = aw.workspace_id
    )
  );
$function$;

revoke all on function public.merivo_workspace_overview() from public, anon;
grant execute on function public.merivo_workspace_overview() to authenticated;
comment on function public.merivo_workspace_overview() is 'Returns the signed-in user profile, most recently joined workspace and dashboard counts in one RLS-protected query.';
