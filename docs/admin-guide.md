# Admin guide

This is a plain-language guide for staff using the Tebha admin CRM. No coding
knowledge is required.

## Signing in

1. Go to **`/admin`** on the site (e.g. `https://tebha.in/admin`). This area is
   **hidden** — it is not linked anywhere on the shop.
2. Enter your **email and password**.
   - **Development:** email `admin@tebha.in`, password `admin123`.
   - **Production:** use the credentials created for you. Ask your developer to
     change the default password before going live.
3. You stay signed in for **12 hours**, then you'll be asked to log in again.
4. To sign out, use the **Logout** button in the sidebar/header.

The left sidebar (or the menu button on mobile) links to every section:

| Section | What it's for |
| --- | --- |
| **Dashboard** | At-a-glance sales and activity charts |
| **Products** | Add, edit, and manage what's for sale |
| **Orders** | See orders and update their status |
| **Customers** | Look up who has registered / ordered |
| **Reviews** | Approve or remove customer reviews |
| **CMS** | Edit info pages (About, Contact, Privacy, …) |
| **Banners** | Manage the homepage hero images |

---

## Dashboard

The landing screen shows charts summarising recent sales and order activity. Use
it for a quick health check. Numbers come straight from live order data.

## Products

The **Products** table lists everything in the catalogue (newest first).

**Add a product** — click **New / Add product** and fill in:

- **Name** — the web address (slug) is generated from this automatically.
- **Description**, **Fabric**.
- **Price** and optional **Discount price** (both in ₹). If a discount price is
  set, the shop shows the sale price and a discount badge.
- **SKU** — a unique code for the item.
- **Stock** — how many units are available. When paid orders come in, stock is
  reduced automatically. Items at or below the low-stock threshold (**10**) are
  highlighted.
- **Category** — pick from the list; this keeps shop filters working.
- **Sizes** and **Colours** — the options a customer can choose.
- **Images** — up to **5** photos (max **5 MB** each), uploaded to image storage
  (Appwrite). The shop shows the first photo as the main image.
- **Flags** — *Trending*, *Best seller*, *Featured* control which homepage rails
  the product appears in.
- **Status** — *Active* (visible/purchasable), *Draft* (hidden), or *Archived*.

**Edit a product** — open a product to change any field, replace images, adjust
stock, or change status.

> Only **Active** products can be purchased. A product with 0 stock cannot be
> ordered even if Active.

## Orders & status

The **Orders** section lists all orders with their order number, customer,
total, and current status.

Open an order to see the items, delivery address, payment status, and to
**update the fulfilment status**. The customer sees this status on their own
order page, so keep it current.

**Status meanings:**

| Status | Meaning |
| --- | --- |
| **Pending** | Order created, payment not yet completed |
| **Confirmed** | Payment received — start preparing |
| **Packed** | Items packed, ready to hand to courier |
| **Shipped** | Handed to the courier / on its way |
| **Delivered** | Received by the customer |
| **Cancelled** | Order cancelled |
| **Refunded** | Money returned to the customer |

The customer's order tracker shows the normal journey:
**Pending → Confirmed → Packed → Shipped → Delivered.**

> Payment status (*created / paid / failed / refunded*) is separate and is set
> automatically by the payment system. An order becomes **Confirmed** and stock
> is reduced only after payment is verified — you don't need to do this by hand.

## Customers

The **Customers** section lets you look up registered customers (name, email)
and review their activity. This is read-oriented — for support and lookups.

## Reviews moderation

Customers who have **purchased** a product can leave a star rating and review.
In **Reviews** you can read submitted reviews and **remove** any that are
inappropriate or spam. Removing a review updates the product's rating.

> Only verified buyers can post reviews — the system blocks reviews from people
> who haven't bought the item, so you should see far less spam than usual.

## CMS (info pages)

The **CMS** section manages the site's information pages:

`about`, `contact`, `privacy`, `terms`, `refund`, `shipping`.

Open a page to edit its **title** and **content**. Saving updates the live page
immediately. Keep legal pages (privacy, terms, refund, shipping) accurate.

## Banners

The homepage hero is driven by **Banners**. Each banner has an image, a title,
an optional subtitle, a call-to-action label + link, a display **order**, and an
**active** toggle. Only active banners show; order controls the sequence in the
slider. Upload high-quality wide images for best results.

---

## Good habits

- Change the default admin password before launch.
- Keep order statuses up to date — customers watch them.
- Set products to **Draft** while preparing them; flip to **Active** to sell.
- Double-check price/discount and stock before making a product Active.
- Never share your admin login. Sessions expire after 12 hours for safety.
