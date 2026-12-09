-- Do not provision accounts from INSERT-time email_confirmed_at values.
-- Only the null -> non-null confirmation transition can create a workspace.
drop trigger if exists on_auth_user_created_merivo on auth.users;
