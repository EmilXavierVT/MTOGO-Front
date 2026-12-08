# Ordering without logging in

Frontend issue [#25](https://github.com/EmilXavierVT/MTOGO-Front/issues/25).
The home page's **Bestil uden login / Order without logging in** link opens
`/customer`. Guests can browse restaurants and menus, build a cart, select a
verified delivery address, and check out without an account.

Guest requests omit `Authorization`. Restaurant/menu reads, address search and
checkout use the existing public backend routes. Checkout sends name, email,
phone, the selected `addressId`, products, accepted total and payment simulation
result. Email is required for guests, and phone numbers must contain 7–15 digits
with an optional leading `+`; spaces, parentheses and hyphens are accepted. The
backend remains authoritative for contact details, addresses, prices,
availability and payment results. No real payment is made.

After a successful `201`, the page clears the cart and displays the returned
order snapshot, reference and status directly. Guest confirmation does not call
the private order endpoint, write personal details to browser storage, or link
to account history. It is held only in the open page's memory. The confirmation
tells guests to save their order reference: reloading this page discards the
visible receipt and returns to restaurant browsing.
Returning to restaurants from the receipt also leaves the cart empty. Guest
status is the checkout snapshot; it is not polled for delivery updates.

Signed-in customers keep bearer authentication, account order confirmations,
history and capability-gated feedback. Invalid checkout tokens are not retried
anonymously. An expired session detected on the public customer page is cleared
before guest browsing starts. Signed-in owner, courier and admin accounts still
redirect to their own pages. Private pages, including
`/customer/orders/{orderId}`, continue to require their existing roles.

The guest entry, validation and confirmation are available in Danish and English;
changing language preserves entered checkout details and the receipt.

## Verification

`./scripts/check.sh quick` covers the new guest journey and access boundaries
alongside the authenticated checkout, address, language, feedback and role tests.
`gh deliver` also runs the production build and the Takt delivery gate.

The backend contract is documented in
[MTOGO's checkout API](https://github.com/EmilXavierVT/MTOGO/blob/main/docs/customer-checkout-api.md).
