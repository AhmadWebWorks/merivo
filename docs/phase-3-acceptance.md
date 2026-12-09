# Phase 3 acceptance checklist

Use real inboxes controlled by the owner. Do not use invented email addresses or create accounts without permission. The project currently has no seeded users or business records.

## Authentication

1. Open `/get-started` and register with a real email, full name, business name and password of at least 8 characters.
2. Confirm the check-email page appears and no workspace session is created before verification.
3. Open the Supabase confirmation email and complete the link. It should return to `/workspace`.
4. Sign out, then sign in using the same email and password.
5. Try a wrong password and an unregistered email. Neither should enter the demo or workspace.
6. Open `/dashboard` in a separate tab while signed out. The sample demo should remain accessible without changing Auth state.
7. Use Forgot password and complete the recovery link and password update.
8. Sign out and visit `/workspace` directly. It should redirect to `/sign-in`.

## Real workspace operations

1. Create two products, including one with no SKU. Both should save.
2. Create two customers, including one with no email. Both should save.
3. Edit product details and customer details. Verify stock cannot be changed in the product editor.
4. Add stock from Inventory, then remove part of it. Check the movement ledger and resulting balance.
5. Attempt to remove more stock than available. The request should fail and the balance should remain unchanged.
6. Create an order using available stock. Confirm order total, order item snapshot and stock reduction.
7. Attempt an order that exceeds available stock. It must fail without leaving a partial order or partial stock deduction.
8. Move an order pending → processing → shipped → delivered.
9. Create another order and cancel it while pending or processing. Stock must be restored exactly once.
10. Confirm Analytics and customer lifetime order/spend values reflect the same records.
11. Update business name, currency and timezone in Settings. Prices and totals should format using the selected currency.
12. Test owner/admin-only delete and workspace settings permissions with a second account that is a member.

## Tenant isolation

Create a second account with a different real email address. Confirm:
- It receives a different workspace and owner membership.
- It cannot see, edit, delete or reference the first workspace's products, customers, orders or inventory.
- A crafted order/customer/product ID from the other workspace is rejected.

## Sign-off rule

Phase 3 is not complete until the live confirmation email, login, recovery, real operations, stock/order atomicity, and two-user tenant isolation have been exercised. A successful Vercel build or a clean security advisor alone is not a substitute for these checks.
