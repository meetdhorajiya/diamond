# Payment flow

Tebha uses **Razorpay** for prepaid payments only — **there is no COD**. The
order lives in **MongoDB** and is only ever "generated" (confirmed) **after** the
payment signature is verified **server-side**, and stock is decremented at that
moment.

## Components

| Piece | File | Role |
| --- | --- | --- |
| Create-order handler | `app/api/checkout/order/route.ts` | Create pending order + Razorpay order |
| Verify handler | `app/api/checkout/verify/route.ts` | Verify signature, confirm, decrement stock |
| Order service | `services/orders.ts` | `createPendingOrder`, `attachRazorpayOrder`, `getOrderById`, `markOrderPaid` |
| Razorpay helper | `lib/razorpay.ts` | `getRazorpay()` SDK instance + `verifyRazorpaySignature` |
| Client checkout | `features/checkout/use-razorpay.ts` | Loads the SDK, opens checkout, calls verify |

The customer is identified by the **HttpOnly session cookie** (`getSessionUserId()`),
which is sent automatically on these same-origin `fetch()` calls. There is **no
`Authorization: Bearer` header** and the browser never mints a JWT.

## Sequence

```
Client (checkout page)
  1. withAuth(...) — ensure the customer is logged in (session cookie present)
  2. Save / select delivery address

  3. POST /api/checkout/order              (session cookie sent automatically)
     body { items: [{ productId, size, color, qty }], address }
        SERVER:
          - 503 if Mongo or Razorpay not configured
          - userId = getSessionUserId() (from cookie); 401 if none
          - createPendingOrder(userId, input):
              * await dbConnect()
              * re-reads each product from MongoDB (AUTHORITATIVE price/stock)
              * rejects out-of-stock / non-active products
              * price = effectivePrice(price, discountPrice) — client prices
                are NEVER trusted
              * OrderModel.create: status "pending", paymentStatus "created",
                items (array of objects) + address (object) stored NATIVELY
          - razorpay.orders.create({ amount: amountPaise, currency: "INR",
              receipt: orderNo, notes: { orderId, userId } })
          - attachRazorpayOrder(orderId, rzpOrder.id)
        → { appwriteOrderId, razorpayOrderId, amount, currency, keyId, orderNo }
          (the `appwriteOrderId` key is kept for wire-compat; its value is the
           MongoDB order _id)

  4. Load https://checkout.razorpay.com/v1/checkout.js and open Razorpay with
     { key: keyId, order_id: razorpayOrderId, amount, name: "Tebha", prefill,
       handler }.  Customer pays inside Razorpay's widget.

  5. In the handler:
     POST /api/checkout/verify             (session cookie sent automatically)
     body { razorpay_order_id, razorpay_payment_id, razorpay_signature,
            appwriteOrderId }
        SERVER:
          - 503 if not configured; 401 if no session user
          (1) verifyRazorpaySignature(order_id, payment_id, signature)
                HMAC-SHA256(secret, "order_id|payment_id"), constant-time compare
                → 400 "Payment verification failed" if invalid
          (2) integrity: getOrderById(appwriteOrderId); the order must belong to
                this user AND its razorpayOrderId must match → 400 on mismatch
          (3) markOrderPaid(appwriteOrderId, payment_id):
                * await dbConnect()
                * idempotent — returns early if already "paid"
                * set paymentStatus "paid", status "confirmed", store payment id
                * decrement product stock ($inc stock -qty, then clamp to >= 0)
        → { ok: true, orderId, orderNo }

  6. Client: useCart.clear(); router.push("/checkout/success?order=" + orderNo)
```

## Why verification is server-side

The values Razorpay returns to the browser after checkout (`razorpay_order_id`,
`razorpay_payment_id`, `razorpay_signature`) can be **forged by a malicious
client**. The only proof a real payment occurred is the **signature**, which is
an `HMAC-SHA256` of `order_id|payment_id` keyed with your **Razorpay key
secret** — a value that must never reach the browser.

Therefore:

- The signature is verified **only on the server**, in `verifyRazorpaySignature`
  (`lib/razorpay.ts`), using a constant-time comparison to avoid timing attacks.
- Additional **integrity checks** ensure the order belongs to the authenticated
  user (session cookie) and matches the Razorpay order it was created for — a
  client cannot "confirm" someone else's order.
- Confirmation and **stock decrement** happen **inside the verified path only**.
  A failed or forged verification leaves the order as `pending` / `created` and
  never touches stock.
- `markOrderPaid` is **idempotent** (returns early if already paid), so a retry
  or duplicate callback cannot double-decrement stock.

## Amounts & currency

- Prices are integer **INR rupees** in the database; Razorpay is charged in
  **paise** (`Math.round(total * 100)`), currency `INR`.
- Shipping is currently free (`SHIPPING = 0`) — prepaid orders only.

## Storage note

Product/banner **images** are the only thing kept in **Appwrite Storage** — the
order document references product images as **URL strings** copied onto each line
item at order time. The order itself (items, address, totals, status, payment
ids) lives entirely in **MongoDB**.

## Not-configured behaviour

If `/api/checkout/order` returns **503**, payments aren't configured
(`mongoEnabled` and/or `razorpayEnabled` is false). The checkout UI shows a
friendly "payments not configured" message rather than failing silently.
