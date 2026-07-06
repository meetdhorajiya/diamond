# Data model (MongoDB / Mongoose)

The application database is **MongoDB**, accessed with **Mongoose**. Schemas are
**code** — the single source of truth is the `models/` directory (one file per
entity, re-exported from `models/index.ts`, imported as `@/models`). Collection
ids match `lib/constants.ts` (`COLLECTIONS`).

- **Connection:** `dbConnect()` from `lib/mongodb.ts` (cached; see
  [`architecture.md`](architecture.md)). Every DB function calls
  `await dbConnect()` first.
- **Database name:** taken from the path segment of `MONGODB_URI` (e.g. `tebha`).
- **Provisioning:** `npm run setup` ensures indexes and creates the two Appwrite
  **Storage** buckets; `npm run seed` loads demo data. Run `setup` before `seed`.
- **Images:** product & banner images live in **Appwrite Storage** and are stored
  on documents as **URL strings** (`images: string[]` / `image: string`), never as
  binary in Mongo. See [Storage buckets](#storage-buckets).

## The DTO shape (`toDTO`)

Components expect the field names the app has always used (`$id`, `$createdAt`,
`$updatedAt`). Services **never** return raw Mongoose docs; they query with
`.lean()` and map through `toDTO` / `toDTOs` (`models/_serialize.ts`), which rewrites
each document:

| Mongo field | DTO field | Notes |
| --- | --- | --- |
| `_id` | `$id` | Stringified `ObjectId` |
| `createdAt` | `$createdAt` | ISO 8601 string (from `timestamps: true`) |
| `updatedAt` | `$updatedAt` | ISO 8601 string |
| `__v` | — | Dropped |
| *(all other fields)* | *(unchanged)* | Spread through as-is |

```ts
// Every schema uses { timestamps: true }, so createdAt/updatedAt exist.
const docs = await ProductModel.find({ status: "active" }).lean();
const products = toDTOs<Product>(docs); // -> [{ $id, $createdAt, $updatedAt, ...}]
```

The DTO types are declared in [`types/index.ts`](../types/index.ts) (they extend
`AppwriteDoc`, which is just the `$id`/`$createdAt`/`$updatedAt` triple — the name
is historical).

## Storage buckets

Images are the only thing kept in Appwrite. Both buckets are created by
`npm run setup`.

| Bucket id | Purpose |
| --- | --- |
| `product-images` | Product photos (up to 5 per product) |
| `banner-images` | Homepage hero banners |

Constraints: max file size **5 MB** (`MAX_IMAGE_BYTES`), extensions
`jpg, jpeg, png, webp, gif, avif`. The admin upload route stores files here and
saves the resulting **view URL** (`fileUrl(bucketId, fileId)`) onto the document.

## Collections

Legend: **R** required · **arr** array · **def** default. Every collection has
`_id`, `createdAt`, `updatedAt` (surfaced as `$id` / `$createdAt` / `$updatedAt`).

### `users`

| Field | Type | Notes |
| --- | --- | --- |
| `email` | string | R, unique, lowercased, trimmed |
| `name` | string | |
| `role` | string | def `customer` |
| `emailVerified` | boolean | def `true` |

Indexes: unique on `email`. The auth bridge (`/api/auth/session`) upserts a user
by email after OTP verification.

### `addresses`

| Field | Type | Notes |
| --- | --- | --- |
| `userId` | string | R, indexed |
| `fullName` | string | |
| `mobile` | string | |
| `house` | string | |
| `area` | string | |
| `landmark` | string | |
| `pincode` | string | |
| `city` | string | |
| `state` | string | |

Indexes: `userId`.

### `categories`

| Field | Type | Notes |
| --- | --- | --- |
| `name` | string | R |
| `slug` | string | R, unique |
| `image` | string | Appwrite Storage URL |
| `order` | number | def 0 |

Indexes: unique on `slug`.

### `products`

| Field | Type | Notes |
| --- | --- | --- |
| `name` | string | R |
| `slug` | string | R, unique |
| `description` | string | def `""` |
| `price` | number | R, min 0 (₹) |
| `discountPrice` | number \| null | def `null`, min 0 (₹) |
| `images` | string[] | arr, def `[]` — Appwrite Storage URLs (max 5) |
| `categoryId` | string | indexed |
| `categorySlug` | string | indexed |
| `sku` | string | R, unique |
| `stock` | number | def 0 |
| `sizes` | string[] | arr, def `[]` |
| `colors` | string[] | arr, def `[]` |
| `fabric` | string | def `""` |
| `trending` | boolean | def false, indexed |
| `bestSeller` | boolean | def false, indexed |
| `featured` | boolean | def false, indexed |
| `ratingAvg` | number | def 0 |
| `ratingCount` | number | def 0 |
| `status` | enum | `active` \| `draft` \| `archived`, def `active`, indexed |

Indexes: unique `slug`, unique `sku`, `categoryId`, `categorySlug`, `trending`,
`bestSeller`, `featured`, `status`, a compound **text** index on
`name` + `description` (instant search), and `price` (ascending, for sorting).

### `orders`

| Field | Type | Notes |
| --- | --- | --- |
| `userId` | string | R, indexed |
| `orderNo` | string | R, unique |
| `items` | OrderItem[] | **embedded array of objects** (native, not JSON) |
| `address` | object | **embedded snapshot object** (native, not JSON) |
| `subtotal` | number | R |
| `shipping` | number | def 0 |
| `total` | number | R |
| `status` | enum | `ORDER_STATUSES`, def `pending`, indexed |
| `paymentStatus` | enum | `PAYMENT_STATUSES`, def `created`, indexed |

Indexes: `userId`, unique `orderNo`, `status`, `paymentStatus`.

**Embedded `items[]`** (sub-schema, no own `_id`):

| Field | Type | Notes |
| --- | --- | --- |
| `productId` | string | R |
| `name` | string | R |
| `image` | string | Appwrite Storage URL |
| `slug` | string | R |
| `size` | string | |
| `color` | string | |
| `qty` | number | R, min 1 |
| `price` | number | R, min 0 — price paid per unit |

**Embedded `address`** (sub-schema, no own `_id`): `fullName`, `mobile`, `house`,
`area`, `landmark`, `pincode`, `city`, `state` — a snapshot captured at order time.

> **No JSON strings.** Unlike the previous Appwrite schema, `items` and `address`
> are stored **natively** as a document array and a sub-document. Services return
> them already typed — clients do **not** `JSON.parse` anything.

### `reviews`

| Field | Type | Notes |
| --- | --- | --- |
| `productId` | string | R, indexed |
| `userId` | string | R |
| `userName` | string | R |
| `rating` | number | R, min 1, max 5 |
| `title` | string | |
| `body` | string | R |

Indexes: `productId`. Only verified buyers may post; the review service enforces
this and recomputes the product's `ratingAvg` / `ratingCount`.

### `cms_pages`

| Field | Type | Notes |
| --- | --- | --- |
| `key` | string | R, unique (`about`, `contact`, `privacy`, `terms`, `refund`, `shipping`) |
| `title` | string | R |
| `content` | string | def `""` |

Indexes: unique `key`.

### `banners`

| Field | Type | Notes |
| --- | --- | --- |
| `image` | string | R — Appwrite Storage URL |
| `title` | string | R |
| `subtitle` | string | |
| `ctaLabel` | string | |
| `ctaLink` | string | |
| `order` | number | def 0 |
| `active` | boolean | def true, indexed |

Indexes: `active`.

### `admin_users`

| Field | Type | Notes |
| --- | --- | --- |
| `email` | string | R, unique, lowercased, trimmed |
| `passwordHash` | string | R — bcrypt hash |
| `name` | string | R |
| `role` | enum | `admin` \| `manager`, def `admin` |

Indexes: unique `email`. Passwords are stored as **bcrypt hashes** only; login
compares with `bcrypt.compare` (see `services/admin-auth.ts`). Seeded demo admin:
`admin@tebha.in` / `admin123`.

---

## Keeping the model in sync

- Collection ids are the single source of truth in `lib/constants.ts`
  (`COLLECTIONS`) — never hard-code ids elsewhere.
- Fields mirror the shapes in `types/index.ts`. If you add a field, update the
  Mongoose schema in `models/<entity>.ts`, the type in `types/index.ts`, and any Zod
  schema in `lib/validations.ts` together.
- Enum sources: order/payment enums come from `ORDER_STATUSES` / `PAYMENT_STATUSES`
  in `lib/constants.ts`, so the model and the UI labels never drift.
