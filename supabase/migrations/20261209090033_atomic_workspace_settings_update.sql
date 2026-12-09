CREATE OR REPLACE FUNCTION private.merivo_update_workspace_settings(p_full_name text, p_business_name text, p_currency text, p_timezone text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := auth.uid();
  v_workspace uuid;
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if p_full_name is null or char_length(trim(p_full_name)) < 2 or char_length(trim(p_full_name)) > 120 then
    raise exception 'Invalid display name' using errcode = '22023';
  end if;
  if p_business_name is null or char_length(trim(p_business_name)) < 2 or char_length(trim(p_business_name)) > 120 then
    raise exception 'Invalid business name' using errcode = '22023';
  end if;
  if p_currency is null or p_currency !~ '^[A-Z]{3}$' then
    raise exception 'Invalid currency code' using errcode = '22023';
  end if;
  if p_timezone is null or char_length(trim(p_timezone)) < 1 or char_length(trim(p_timezone)) > 80 then
    raise exception 'Invalid timezone' using errcode = '22023';
  end if;

  select wm.workspace_id into v_workspace
  from public.workspace_memberships wm
  where wm.user_id = v_user and wm.role in ('owner','admin')
  order by wm.created_at limit 1;
  if v_workspace is null then raise exception 'Workspace admin role required' using errcode = '42501'; end if;

  update public.profiles set full_name = trim(p_full_name), updated_at = now() where id = v_user;
  update public.workspaces set name = trim(p_business_name), currency = p_currency, timezone = trim(p_timezone), updated_at = now()
  where id = v_workspace;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.merivo_update_workspace_settings(p_full_name text, p_business_name text, p_currency text, p_timezone text)
 RETURNS void
 LANGUAGE sql
 SET search_path TO ''
AS $function$ select private.merivo_update_workspace_settings(p_full_name,p_business_name,p_currency,p_timezone); $function$
;

revoke all on function private.merivo_update_workspace_settings(text,text,text,text) from public, anon;
grant execute on function private.merivo_update_workspace_settings(text,text,text,text) to authenticated;
revoke all on function public.merivo_update_workspace_settings(text,text,text,text) from public, anon;
grant execute on function public.merivo_update_workspace_settings(text,text,text,text) to authenticated;
