-- Reserve Free-plan seats atomically so simultaneous invitations cannot overbook the workspace.
create or replace function public.merivo_create_workspace_invitation(
  p_workspace_id uuid,
  p_email text,
  p_invited_by uuid
)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_plan text;
  v_subscription_status text;
  v_member_count integer;
  v_pending_count integer;
  v_invitation_id uuid;
begin
  if p_email is null or p_email <> lower(trim(p_email)) or p_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or char_length(p_email) > 254 then
    raise exception 'Invalid invitation email' using errcode = '22023';
  end if;

  perform 1 from public.workspaces w where w.id = p_workspace_id for update;
  if not found then raise exception 'Workspace not found' using errcode = '23503'; end if;

  if not exists (
    select 1 from public.workspace_memberships wm
    where wm.workspace_id = p_workspace_id and wm.user_id = p_invited_by and wm.role = 'owner'
  ) then
    raise exception 'Only the workspace owner can invite members' using errcode = '42501';
  end if;

  update public.workspace_invitations
  set status = 'expired'
  where workspace_id = p_workspace_id and status = 'pending' and expires_at <= now();

  if exists (
    select 1 from public.workspace_invitations wi
    where wi.workspace_id = p_workspace_id and wi.email = p_email
      and wi.status = 'pending' and wi.expires_at > now()
  ) then
    raise exception 'An invitation is already pending for this email' using errcode = '23505';
  end if;

  select s.plan_key, s.status into v_plan, v_subscription_status
  from public.workspace_subscriptions s where s.workspace_id = p_workspace_id;

  select count(*) into v_member_count
  from public.workspace_memberships wm where wm.workspace_id = p_workspace_id;

  select count(*) into v_pending_count
  from public.workspace_invitations wi
  where wi.workspace_id = p_workspace_id and wi.status = 'pending' and wi.expires_at > now();

  if not (v_plan = 'premium' and v_subscription_status in ('active','trialing'))
     and v_member_count + v_pending_count >= 2 then
    raise exception 'Free plan allows 2 workspace users, including the owner. Pending invitations reserve an available place.'
      using errcode = '23514';
  end if;

  insert into public.workspace_invitations (workspace_id, email, invited_by, role)
  values (p_workspace_id, p_email, p_invited_by, 'member')
  returning id into v_invitation_id;

  return v_invitation_id;
end;
$function$;

revoke all on function public.merivo_create_workspace_invitation(uuid,text,uuid) from public, anon, authenticated;
grant execute on function public.merivo_create_workspace_invitation(uuid,text,uuid) to service_role;
comment on function public.merivo_create_workspace_invitation(uuid,text,uuid) is 'Atomically reserves a workspace seat and creates a pending email invitation. Service-role only; caller must authenticate and authorize owner first.';
