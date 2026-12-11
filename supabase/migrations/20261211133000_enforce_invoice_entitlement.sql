-- Enforce Premium entitlement for invoice fields at the database boundary.
create or replace function private.merivo_enforce_invoice_entitlement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_changed boolean := false;
  v_premium boolean := false;
begin
  if tg_op = 'INSERT' then
    v_changed := new.invoice_status is distinct from 'not_issued'
      or new.invoice_number is not null
      or new.invoice_issued_at is not null
      or new.invoice_due_at is not null
      or new.invoice_paid_at is not null;
  else
    v_changed := new.invoice_status is distinct from old.invoice_status
      or new.invoice_number is distinct from old.invoice_number
      or new.invoice_issued_at is distinct from old.invoice_issued_at
      or new.invoice_due_at is distinct from old.invoice_due_at
      or new.invoice_paid_at is distinct from old.invoice_paid_at;
  end if;

  if not v_changed then return new; end if;

  select (s.plan_key = 'premium' and s.status in ('active','trialing'))
    into v_premium
  from public.workspace_subscriptions s
  where s.workspace_id = new.workspace_id;

  if not coalesce(v_premium, false) then
    raise exception 'Invoice tracking is a Premium feature.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function private.merivo_enforce_invoice_entitlement() from public, anon, authenticated;
drop trigger if exists merivo_enforce_invoice_entitlement on public.orders;
create trigger merivo_enforce_invoice_entitlement
before insert or update of invoice_status, invoice_number, invoice_issued_at, invoice_due_at, invoice_paid_at
on public.orders
for each row execute function private.merivo_enforce_invoice_entitlement();
