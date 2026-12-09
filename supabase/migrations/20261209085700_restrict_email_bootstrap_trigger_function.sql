-- Trigger functions are invoked by the database trigger only; they are not client RPCs.
revoke all on function private.bootstrap_merivo_user() from public, anon, authenticated;
