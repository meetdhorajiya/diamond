# Appwrite schema

The database schema is **code**. `scripts/setup-appwrite.ts` (run via
`npm run setup`) creates the database, every collection, its attributes, indexes,
and the two storage buckets. It is **idempotent** — re-running it treats existing
resources as "already exists" and skips them.

- **Database id:** `NEXT_PUBLIC_APPWRITE_DATABASE_ID` (default `tebha`).
- **Collection ids:** defined in `lib/constants.ts` (`COLLECTIONS`).
- **Bucket ids:** `product-images`, `banner-images` (`BUCKETS`).

Run order: `npm run setup` (schema) → `npm run seed` (demo data).

## Permission model

| Preset | Applied to | Rules |
| --- | --- | --- |
| **catalogPerms** | `categories`, `products`, `variants`, `banners`, `cms_pages` | `read: any` · `create/update/delete: label("admin")`. Public reads; only the admin label (API key / admin) writes. `documentSecurity: false`. |
| **memberCreatePerms** | `users`, `addresses`, `orders`, `order_items`, `reviews` | `create: users` (any logged-in user). `documentSecurity: true` — per-document permissions then restrict read/update/delete to the **owner**. |
| **adminOnlyPerms** | `admin_users` | `read/create/update/delete: label("admin")` only. |
| **buckets** | `product-images`, `banner-images` | `read: any` · `create/update/delete: label("admin")`. |

Documents in member collections are created by the server with owner-scoped
permissions, e.g. orders get `Permission.read(Role.user(userId))`, and user
profiles get read+update for their owner. This is what makes the customer
"see only my orders / my addresses" model work under the Appwrite Web SDK.

## Storage buckets

Both buckets: max file size **5 MB** (`MAX_IMAGE_BYTES`), extensions
`jpg, jpeg, png, webp, gif, avif`, antivirus **on**, compression/encryption off,
`fileSecurity: false`.

| Bucket id | Purpose |
| --- | --- |
| `product-images` | Product photos (up to 5 per product) |
| `banner-images` | Homepage hero banners |

## Collections

Legend: **R** required · **arr** array · **def** default.

### `categories` — catalogPerms

| Attribute | Type | Notes |
| --- | --- | --- |
| `name` | string(128) | R |
| `slug` | string(160) | R |
| `image` | string(1024) | |
| `order` | int | def 0, min 0 |

Indexes: `slug_unique` (unique slug), `order_idx` (key, ASC).

### `products` — catalogPerms

| Attribute | Type | Notes |
| --- | --- | --- |
| `name` | string(256) | R |
| `slug` | string(256) | R |
| `description` | string(5000) | |
| `price` | int | R, min 0 (₹) |
| `discountPrice` | int | min 0 (₹) |
| `images` | string(1024)[] | arr |
| `categoryId` | string(64) | R |
| `categorySlug` | string(160) | |
| `sku` | string(64) | R |
| `stock` | int | def 0, min 0 |
| `sizes` | string(32)[] | arr |
| `colors` | string(64)[] | arr |
| `fabric` | string(128) | |
| `trending` | bool | def false |
| `bestSeller` | bool | def false |
| `featured` | bool | def false |
| `ratingAvg` | float | def 0 |
| `ratingCount` | int | def 0, min 0 |
| `status` | enum | `active`\|`draft`\|`archived`, def `active` |

Indexes: `slug_unique`, `sku_unique`, `search_ft` (fulltext on name+description),
`categorySlug_idx`, `trending_idx`, `bestSeller_idx`, `featured_idx`, `price_idx`
(ASC), `status_idx`.

### `variants` — catalogPerms

| Attribute | Type | Notes |
| --- | --- | --- |
| `productId` | string(64) | R |
| `size` | string(32) | |
| `color` | string(64) | |
| `sku` | string(64) | R |
| `stock` | int | def 0, min 0 |
| `priceDelta` | int | def 0 |

Indexes: `productId_idx`, `sku_unique`.

### `banners` — catalogPerms

| Attribute | Type | Notes |
| --- | --- | --- |
| `image` | string(1024) | R |
| `title` | string(256) | R |
| `subtitle` | string(256) | |
| `ctaLabel` | string(128) | |
| `ctaLink` | string(512) | |
| `order` | int | def 0, min 0 |
| `active` | bool | def true |

Indexes: `active_idx`, `order_idx` (ASC).

### `cms_pages` — catalogPerms

| Attribute | Type | Notes |
| --- | --- | --- |
| `key` | string(64) | R (about, contact, privacy, terms, refund, shipping) |
| `title` | string(256) | R |
| `content` | string(20000) | |

Indexes: `key_unique`.

### `users` (profiles) — memberCreatePerms, documentSecurity

| Attribute | Type | Notes |
| --- | --- | --- |
| `appwriteId` | string(64) | R |
| `email` | string(320) | R |
| `name` | string(256) | |
| `role` | enum | `customer`, def `customer` |

Indexes: `appwriteId_unique`, `email_idx`. Profile doc id = Appwrite user id;
created by the auth bridge with owner read+update permissions.

### `addresses` — memberCreatePerms, documentSecurity

| Attribute | Type | Notes |
| --- | --- | --- |
| `userId` | string(64) | R |
| `fullName` | string(256) | R |
| `mobile` | string(20) | R |
| `house` | string(256) | R |
| `area` | string(256) | R |
| `landmark` | string(256) | |
| `pincode` | string(10) | R |
| `city` | string(128) | R |
| `state` | string(128) | R |

Indexes: `userId_idx`.

### `orders` — memberCreatePerms, documentSecurity

| Attribute | Type | Notes |
| --- | --- | --- |
| `userId` | string(64) | R |
| `orderNo` | string(32) | R |
| `items` | string(100000) | R — **JSON string** of `OrderItem[]` |
| `address` | string(8000) | R — **JSON string** of the address |
| `subtotal` | int | R, min 0 |
| `shipping` | int | def 0, min 0 |
| `total` | int | R, min 0 |
| `status` | enum | pending·confirmed·packed·shipped·delivered·cancelled·refunded, def `pending` |
| `paymentStatus` | enum | created·paid·failed·refunded, def `created` |
| `razorpayOrderId` | string(128) | |
| `razorpayPaymentId` | string(128) | |

Indexes: `userId_idx`, `orderNo_unique`, `status_idx`, `razorpayOrderId_idx`.

> **JSON note:** `items` and `address` are stored as JSON **strings**. Server
> services (`getUserOrders`, `getOrderById`) hydrate them to objects. When
> reading an order directly on the **client**, `JSON.parse` them.

### `order_items` — memberCreatePerms, documentSecurity

Denormalised line items (optional companion to the embedded JSON in `orders`).

| Attribute | Type | Notes |
| --- | --- | --- |
| `orderId` | string(64) | R |
| `productId` | string(64) | R |
| `name` | string(256) | R |
| `image` | string(1024) | |
| `slug` | string(256) | |
| `size` | string(32) | |
| `color` | string(64) | |
| `qty` | int | R, min 1 |
| `price` | int | R, min 0 |

Indexes: `orderId_idx`.

### `reviews` — memberCreatePerms, documentSecurity

| Attribute | Type | Notes |
| --- | --- | --- |
| `productId` | string(64) | R |
| `userId` | string(64) | R |
| `userName` | string(256) | R |
| `rating` | int | R, min 1, max 5 |
| `title` | string(256) | |
| `body` | string(5000) | R |

Indexes: `productId_idx`, `userId_idx`, `product_user_idx` (composite).

### `admin_users` — adminOnlyPerms

| Attribute | Type | Notes |
| --- | --- | --- |
| `email` | string(320) | R |
| `passwordHash` | string(256) | R — bcrypt hash |
| `name` | string(256) | R |
| `role` | enum | `admin`\|`manager`, def `admin` |

Indexes: `email_unique`. Passwords are stored as **bcrypt hashes** only; login
compares with `bcrypt.compare` (see `services/admin-auth.ts`).

---

## Keeping schema in sync

- Collection/bucket ids are the single source of truth in `lib/constants.ts`
  (`COLLECTIONS`, `BUCKETS`) and are imported by the setup script — never
  hard-code ids elsewhere.
- Attributes mirror the shapes in `types/index.ts`. If you add a field, update
  the type, the setup script, and any Zod schema in `lib/validations.ts`
  together, then re-run `npm run setup`.
