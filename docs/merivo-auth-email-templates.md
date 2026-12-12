# Merivo workspace invitation email templates

Configure these in Supabase Dashboard → Authentication → Email Templates. Supabase-hosted projects manage templates in the dashboard; these files are reference templates for the production project.

The workspace team Edge Function sets `merivo_workspace_name` in the invited user's metadata before sending the email. Supabase exposes user metadata to templates through `{{ .Data }}`.

## Invite User

**Subject**

`You are invited to join {{ .Data.merivo_workspace_name }} on Merivo`

**Body**

```html
<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:32px;color:#172033">
  <p style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#667085">MERIVO · WORKSPACE INVITATION</p>
  <h1 style="font-size:26px;line-height:1.25">You are invited to join {{ .Data.merivo_workspace_name }}</h1>
  <p>You have been invited to collaborate in <strong>{{ .Data.merivo_workspace_name }}</strong> on Merivo.</p>
  <p>Use the secure button below to confirm your email, set your password, and join this workspace.</p>
  <p style="margin:28px 0"><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#273a8a;color:#fff;text-decoration:none;padding:13px 22px;border-radius:8px;font-weight:600">Set password & accept invitation</a></p>
  <p style="font-size:13px;color:#667085">This invitation is intended for {{ .Email }}. If you were not expecting it, you can ignore this email.</p>
</div>
```

## Magic Link (existing confirmed accounts)

**Subject**

`Sign in to join {{ .Data.merivo_workspace_name }} on Merivo`

**Body**

```html
<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:32px;color:#172033">
  <p style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#667085">MERIVO · WORKSPACE INVITATION</p>
  <h1 style="font-size:26px;line-height:1.25">Join {{ .Data.merivo_workspace_name }}</h1>
  <p>You have been invited to join <strong>{{ .Data.merivo_workspace_name }}</strong>.</p>
  <p>Sign in securely using the button below. You will then be taken directly to the workspace invitation.</p>
  <p style="margin:28px 0"><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#273a8a;color:#fff;text-decoration:none;padding:13px 22px;border-radius:8px;font-weight:600">Sign in & view invitation</a></p>
  <p style="font-size:13px;color:#667085">This link is intended for {{ .Email }}. If you were not expecting it, you can ignore this email.</p>
</div>
```

## Confirm Signup (existing unconfirmed accounts)

Use the same subject as the Invite User template, and this body:

```html
<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:32px;color:#172033">
  <p style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#667085">MERIVO · WORKSPACE INVITATION</p>
  <h1 style="font-size:26px;line-height:1.25">Confirm your email to join {{ .Data.merivo_workspace_name }}</h1>
  <p>Confirm this email address to continue joining <strong>{{ .Data.merivo_workspace_name }}</strong>.</p>
  <p style="margin:28px 0"><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#273a8a;color:#fff;text-decoration:none;padding:13px 22px;border-radius:8px;font-weight:600">Confirm email & continue</a></p>
  <p style="font-size:13px;color:#667085">This link is intended for {{ .Email }}.</p>
</div>
```

Do not include the service-role key, Paddle secrets, or other credentials in email templates. Keep Supabase's confirmation URL intact so Auth can verify the one-time token and establish the session.
