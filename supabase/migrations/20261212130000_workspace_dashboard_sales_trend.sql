create or replace function public.merivo_workspace_dashboard_metrics()
returns jsonb
language plpgsql
stable
security invoker
set search_path to ''
as $function$
declare
  v_user uuid := auth.uid();
  v_workspace uuid;
  v_timezone text := 'Asia/Karachi';
  v_today date;
  v_result jsonb;
  v_trend jsonb;
begin
  if v_user is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select wm.workspace_id into v_workspace
  from public.workspace_memberships wm
  where wm.user_id = v_user
  order by wm.created_at desc
  limit 1;

  if v_workspace is null then
    raise exception 'Workspace membership required' using errcode = '42501';
  end if;

  select coalesce(nullif(w.timezone, ''), 'Asia/Karachi')
    into v_timezone
  from public.workspaces w
  where w.id = v_workspace;
  v_today := (now() at time zone v_timezone)::date;

  select coalesce(jsonb_agg(
    jsonb_build_object('date', to_char(days.day::date, 'YYYY-MM-DD'), 'revenue', coalesce(sales.total, 0))
    order by days.day
  ), '[]'::jsonb)
  into v_trend
  from generate_series(v_today - 29, v_today, interval '1 day') as days(day)
  left join lateral (
    select sum(o.total) as total
    from public.orders o
    where o.workspace_id = v_workspace
      and o.status <> 'cancelled'
      and (o.created_at at time zone v_timezone)::date = days.day::date
  ) sales on true;

  select jsonb_build_object(
    'revenue', coalesce(sum(o.total) filter (where o.status <> 'cancelled'), 0),
    'orders', count(*) filter (where o.status <> 'cancelled'),
    'average_order_value', coalesce(avg(o.total) filter (where o.status <> 'cancelled'), 0),
    'pending_orders', count(*) filter (where o.status in ('pending', 'processing')),
    'walk_in_orders', count(*) filter (where o.status <> 'cancelled' and o.customer_id is null),
    'walk_in_revenue', coalesce(sum(o.total) filter (where o.status <> 'cancelled' and o.customer_id is null), 0),
    'channels', coalesce((
      select jsonb_object_agg(channel_name, channel_revenue)
      from (
        select coalesce(nullif(o2.channel, ''), 'other') as channel_name, sum(o2.total) as channel_revenue
        from public.orders o2
        where o2.workspace_id = v_workspace and o2.status <> 'cancelled'
        group by coalesce(nullif(o2.channel, ''), 'other')
      ) channel_data
    ), '{}'::jsonb),
    'sales_trend', v_trend
  ) into v_result
  from public.orders o
  where o.workspace_id = v_workspace;

  return coalesce(v_result, '{}'::jsonb);
end;
$function$;

revoke all on function public.merivo_workspace_dashboard_metrics() from public, anon;
grant execute on function public.merivo_workspace_dashboard_metrics() to authenticated;
