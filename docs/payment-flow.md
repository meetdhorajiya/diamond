# Payment flow

> **Temporary.** Tebha currently has **no payment gateway**. Checkout uses a
> **dummy UPI/card flow**: the customer pays **out-of-band** to static UPI/card
> details shown on the page, and the order is confirmed **immediately** on the
> server - there is **no signature verification, no client SDK, and no real
> capture of funds**. This is a stopgap; see [Swapping in a real gateway](#swapping-in-a-real-gateway)
> below. There is still **no COD**.

The order lives in **MongoDB**. When the customer submits, the server creates a
pending order and, in the same request, marks it paid - decrementing stock at
that moment.

## Components

| Piece | File | Role |
| --- | --- | --- |
| Client checkout | `app/(store)/checkout/page.tsx` | Shows the static UPI + card details; posts the order |
| Create-order handler | `app/api/checkout/order/route.ts` | Create pending order, then confirm it (dummy payment) |
| Order service | `services/orders.ts` | `createPendingOrder`, `markOrderPaid`, `getOrderById`, `getUserOrders` |

The static payment details rendered on the checkout page come from the
`NEXT_PUBLIC_PAYMENT_*` env vars (see [`env-reference.md`](env-reference.md)):
`NEXT_PUBLIC_PAYMENT_UPI_ID`, `NEXT_PUBLIC_PAYMENT_UPI_NAME`,
`NEXT_PUBLIC_PAYMENT_CARD_NUMBER`, `NEXT_PUBLIC_PAYMENT_CARD_EXPIRY`,
`NEXT_PUBLIC_PAYMENT_CARD_CVV`, `NEXT_PUBLIC_PAYMENT_CARD_NAME`. They are
**display only** - nothing on the server reads or validates them.

The customer is identified by the **HttpOnly session cookie** (`getSessionUserId()`),
which is sent automatically on this same-origin `fetch()` call. There is **no
`Authorization: Bearer` header** and the browser never mints a JWT.

## Sequence

```
Client (checkout page)
  1. withAuth(...) - ensure the customer is logged in (session cookie present)
  2. Save / select delivery address
  3. Show the static UPI + card details (from NEXT_PUBLIC_PAYMENT_*) and ask the
     customer to pay out-of-band, then confirm they've paid.

  4. POST /api/checkout/order              (session cookie sent automatically)
     body { items: [{ productId, size, color, qty }], address }
        SERVER:
          - 503 if Mongo not configured (mongoEnabled === false)
          - userId = getSessionUserId() (from cookie); 401 if none
          - createPendingOrder(userId, input):
              * await dbConnect()
              * re-reads each product from MongoDB (AUTHORITATIVE price/stock)
              * rejects out-of-stock / non-active products
              * price = effectivePrice(price, discountPrice) - client prices
                are NEVER trusted
              * OrderModel.create: status "pending", paymentStatus "created",
                items (array of objects) + address (object) stored NATIVELY
          - markOrderPaid(orderId):
              * await dbConnect()
              * idempotent - returns early if already "paid"
              * set paymentStatus "paid", status "confirmed"
              * decrement product stock ($inc stock -qty, then clamp to >= 0)
        → { orderId, orderNo }

  5. Client: useCart.clear(); router.push("/checkout/success?order=" + orderNo)
```

## What this flow does and does not do

- The server **never trusts client prices**: `createPendingOrder` re-reads each
  product from MongoDB and computes the amount from the authoritative
  `effectivePrice(price, discountPrice)`. Out-of-stock or non-active products are
  rejected. This part is still real and important.
- Stock is decremented inside `markOrderPaid`, which is **idempotent** (returns
  early if the order is already `paid`), so a retry cannot double-decrement.
- **There is no proof of payment.** Because the "payment" happens out-of-band,
  the server confirms the order on trust the moment the request arrives - a client
  that reaches this endpoint gets a `confirmed` order regardless of whether any
  money moved. Reconcile received payments manually against orders until a real
  gateway is wired in.

## Amounts & currency

- Prices are integer **INR rupees** in the database. The order stores `subtotal`,
  `shipping`, and `total` in rupees.
- Shipping is currently free (`SHIPPING = 0`) - prepaid orders only.

## Storage note

Product/banner **images** are the only thing kept in **Appwrite Storage** - the
order document references product images as **URL strings** copied onto each line
item at order time. The order itself (items, address, totals, status, payment
state) lives entirely in **MongoDB**.

## Not-configured behaviour

If `/api/checkout/order` returns **503**, checkout isn't configured
(`mongoEnabled` is false - Mongo is unconfigured). The checkout UI shows a
friendly "payments not configured" message rather than failing silently. Note the
`NEXT_PUBLIC_PAYMENT_*` display vars do **not** gate checkout; only `mongoEnabled`
does.

## Swapping in a real gateway

When a real payment provider is added, the shape to restore is roughly:

1. In `createPendingOrder`, leave the order as `pending` / `created` and create a
   corresponding gateway order; return the gateway's order id + a public key to
   the client instead of immediately calling `markOrderPaid`.
2. Add a client step that opens the provider's checkout widget/SDK and, on
   success, posts the provider's callback fields to a **new server verify route**.
3. In that verify route, **verify the payment server-side** (e.g. an HMAC
   signature check with the provider's secret, using a constant-time compare),
   confirm the order belongs to the authenticated user, and only then call
   `markOrderPaid` to flip the order to `paid` / `confirmed` and decrement stock.
4. Gate checkout on a new derived flag (e.g. `paymentEnabled`) in `lib/env.ts` in
   addition to `mongoEnabled`, and drop the `NEXT_PUBLIC_PAYMENT_*` display vars.

Until then, keep treating this flow as **temporary and unauthenticated at the
payment layer**.
