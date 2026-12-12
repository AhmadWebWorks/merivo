-- Normalize legacy fixed-offset labels to a real IANA timezone.
update public.workspaces
set timezone = 'Asia/Karachi', updated_at = now()
where timezone in ('UTC+5', 'UTC+05:00', 'GMT+5', 'GMT+05:00');

create or replace function private.merivo_update_workspace_settings(
  p_full_name text,
  p_business_name text,
  p_currency text,
  p_timezone text,
  p_settings jsonb default '{}'::jsonb
) returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_user uuid := auth.uid();
  v_workspace uuid;
  v_settings jsonb := coalesce(p_settings, '{}'::jsonb);
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if p_full_name is null or char_length(trim(p_full_name)) < 2 or char_length(trim(p_full_name)) > 120 then raise exception 'Invalid display name' using errcode = '22023'; end if;
  if p_business_name is null or char_length(trim(p_business_name)) < 2 or char_length(trim(p_business_name)) > 120 then raise exception 'Invalid business name' using errcode = '22023'; end if;
  if p_currency is null or p_currency !~ '^[A-Z]{3}$' then raise exception 'Invalid currency code' using errcode = '22023'; end if;
  if p_timezone is null or not exists (select 1 from pg_catalog.pg_timezone_names tz where tz.name = trim(p_timezone)) then raise exception 'Use a valid IANA timezone such as Asia/Karachi' using errcode = '22023'; end if;
  if jsonb_typeof(v_settings) <> 'object' then raise exception 'Invalid settings payload' using errcode = '22023'; end if;
  if length(coalesce(v_settings #>> '{business,email}', '')) > 254
    or length(coalesce(v_settings #>> '{business,phone}', '')) > 40
    or length(coalesce(v_settings #>> '{business,website}', '')) > 240
    or length(coalesce(v_settings #>> '{business,address}', '')) > 500
    or length(coalesce(v_settings #>> '{business,taxId}', '')) > 60 then raise exception 'Business profile field is too long' using errcode = '22023'; end if;
  select wm.workspace_id into v_workspace from public.workspace_memberships wm where wm.user_id = v_user and wm.role in ('owner','admin') order by wm.created_at desc limit 1;
  if v_workspace is null then raise exception 'Workspace admin role required' using errcode = '42501'; end if;
  update public.profiles set full_name = trim(p_full_name), updated_at = now() where id = v_user;
  update public.workspaces set name = trim(p_business_name), currency = p_currency, timezone = trim(p_timezone), settings = coalesce(settings, '{}'::jsonb) || v_settings, updated_at = now() where id = v_workspace;
end;
$function$;

create or replace function public.merivo_update_workspace_settings(p_full_name text,p_business_name text,p_currency text,p_timezone text,p_settings jsonb default '{}'::jsonb)
returns void language sql set search_path to '' as $function$ select private.merivo_update_workspace_settings(p_full_name,p_business_name,p_currency,p_timezone,p_settings); $function$;
revoke all on function private.merivo_update_workspace_settings(text,text,text,text,jsonb) from public, anon;
grant execute on function private.merivo_update_workspace_settings(text,text,text,text,jsonb) to authenticated;
revoke all on function public.merivo_update_workspace_settings(text,text,text,text,jsonb) from public, anon;
grant execute on function public.merivo_update_workspace_settings(text,text,text,text,jsonb) to authenticated;