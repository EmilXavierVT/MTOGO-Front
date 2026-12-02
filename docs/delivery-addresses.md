# Delivery address selection in checkout

[Frontend #22](https://github.com/EmilXavierVT/MTOGO-Front/issues/22) uses the
[backend #116 contract](https://github.com/EmilXavierVT/MTOGO/blob/main/docs/delivery-addresses.md).
Address requests use the same authenticated `/api` proxy as orders.

The customer enters a street, house number and postcode, then chooses a complete
address. Search starts after three characters and a 250 ms pause. Street and house
number suggestions refine the query; only a complete address enables Pay. Changing
the text clears the selected ID immediately. Old requests are aborted and their
results cannot replace a newer search or selection. Suggestions are ordinary
buttons reachable with Tab and Enter; lookup progress and selection are announced
through a live status message.

Search text is limited to 73 characters, while a selected canonical label may use
up to 255. If editing or backend rejection leaves a longer unselected label, the
form explains the limit in both languages and asks the customer to shorten it.
It does not send an oversized search or offer a retry that would repeat it.

`GET /api/customer/addresses?q=...` returns `{ id, label, selectable }` suggestions.
Checkout sends `addressId` in `POST /api/customer/orders`. The backend verifies it
again and saves the registry's canonical address. Confirmation and history display
the saved `deliveryAddress`, including any floor and door, rather than the search
text or a fresh registry lookup.

No results, lookup outages and `ADDRESS_INVALID` / `ADDRESS_LOOKUP_UNAVAILABLE`
checkout errors have Danish and English messages. A rejected address requires
another selection. An outage retains the selected address for an explicit retry.
Both outcomes preserve the cart, customer name and phone. Search errors have their
own retry button. Language changes retain the selection and input without repeating
the lookup.

## Verification

`tests/checkout.test.jsx` covers selection, street-only/empty/invented text,
editing after selection, refinements, stale responses, lookup retry and both
languages' backend error messages. Existing price-change, stock, payment and
confirmation tests use the same selection flow. `tests/language.test.jsx` verifies
that switching language preserves the selection and delivery details.

Run the normal checks with Node 24:

```sh
./scripts/check.sh quick
```

`tests/checkout.integration.test.jsx` runs the rendered checkout and confirmation
against the real Java backend, authentication and isolated H2 persistence. Only
the external KDS registry is replaced with an HTTP fixture. Direct requests with
empty, street-only and invented addresses create no orders; editing a selection
blocks payment; a valid selection creates one order whose canonical snapshot
survives confirmation reloads. No production data is used.

Start the disposable server from a backend checkout containing #116, with Java 17:

```sh
./mvnw -DskipTests test-compile dependency:build-classpath \
  -DincludeScope=test -Dmdep.outputFile=target/test-classpath.txt
java -cp "target/test-classes:target/classes:$(cat target/test-classpath.txt)" \
  app.support.CheckoutTestServer /tmp/mtogo-checkout-fixture.json
```

While that server runs, execute from this frontend checkout:

```sh
MTOGO_CHECKOUT_FIXTURE=/tmp/mtogo-checkout-fixture.json \
  npm test -- tests/checkout.integration.test.jsx
```

Stop the server with Ctrl-C after the test. The integration test is skipped by
ordinary frontend checks without `MTOGO_CHECKOUT_FIXTURE`; those checks do not
require a sibling backend checkout. Use a fresh server for each integration run
so its order list starts empty.
