/**
 * Tebha — Appwrite schema-as-code.
 *
 * Idempotent setup script. Creates the database, every collection in
 * COLLECTIONS (with attributes, indexes and permissions matching @/types),
 * and both storage buckets in BUCKETS.
 *
 * Run with:  npm run setup   (i.e. `tsx scripts/setup-appwrite.ts`)
 *
 * Reads config straight from process.env (loaded via dotenv/config) because it
 * runs OUTSIDE Next.js and cannot use the server-only env guards.
 */
import "dotenv/config";
import {
  Client,
  Databases,
  Storage,
  Permission,
  Role,
  DatabasesIndexType as IndexType,
  OrderBy,
  Compression,
} from "node-appwrite";
import { COLLECTIONS, BUCKETS, MAX_IMAGE_BYTES } from "@/lib/constants";

// --- Config from env --------------------------------------------------------
const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT ?? "https://cloud.appwrite.io/v1";
const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID ?? "";
const apiKey = process.env.APPWRITE_API_KEY ?? "";
const DB_ID = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID ?? "tebha";

if (!projectId || !apiKey) {
  console.error(
    "\n✖ Missing Appwrite credentials.\n" +
      "  Set NEXT_PUBLIC_APPWRITE_PROJECT_ID and APPWRITE_API_KEY in your .env file.\n" +
      "  Copy .env.example to .env and fill in real values, then re-run `npm run setup`.\n",
  );
  process.exit(1);
}

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
const databases = new Databases(client);
const storage = new Storage(client);

// --- Idempotency helper -----------------------------------------------------
type Awaitable<T> = T | Promise<T>;

/** Run a create call, treating "already exists" (409) as success. */
async function ensure(label: string, fn: () => Awaitable<unknown>): Promise<void> {
  try {
    await fn();
    console.log(`  + ${label}`);
  } catch (err) {
    const code = (err as { code?: number }).code;
    const type = (err as { type?: string }).type ?? "";
    if (code === 409 || type.includes("already_exists") || type.includes("_already_exists")) {
      console.log(`  = ${label} (exists)`);
      return;
    }
    console.error(`  ✖ ${label}: ${(err as Error).message}`);
    throw err;
  }
}

/** Small delay so dependent attributes settle before indexes are created. */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// --- Permission presets -----------------------------------------------------
/** Public catalog data: anyone reads; only API-key/admin-label writes. */
const catalogPerms = [
  Permission.read(Role.any()),
  Permission.create(Role.label("admin")),
  Permission.update(Role.label("admin")),
  Permission.delete(Role.label("admin")),
];

/** Members-only base: any logged-in user may create; per-document security
 * (documentSecurity: true) then restricts read/update/delete to the owner. */
const memberCreatePerms = [Permission.create(Role.users())];

/** Fully admin-only collection (admin_users). */
const adminOnlyPerms = [
  Permission.read(Role.label("admin")),
  Permission.create(Role.label("admin")),
  Permission.update(Role.label("admin")),
  Permission.delete(Role.label("admin")),
];

// --- Attribute helpers ------------------------------------------------------
type Req = { required: boolean; xdefault?: string | number | boolean | null; array?: boolean };

async function str(col: string, key: string, size: number, o: Req): Promise<void> {
  await ensure(`${col}.${key} (string)`, () =>
    databases.createStringAttribute({
      databaseId: DB_ID,
      collectionId: col,
      key,
      size,
      required: o.required,
      xdefault: (o.xdefault as string | undefined) ?? undefined,
      array: o.array ?? false,
    }),
  );
}

async function int(
  col: string,
  key: string,
  o: Req & { min?: number; max?: number },
): Promise<void> {
  await ensure(`${col}.${key} (int)`, () =>
    databases.createIntegerAttribute({
      databaseId: DB_ID,
      collectionId: col,
      key,
      required: o.required,
      min: o.min,
      max: o.max,
      xdefault: (o.xdefault as number | undefined) ?? undefined,
      array: o.array ?? false,
    }),
  );
}

async function float(col: string, key: string, o: Req): Promise<void> {
  await ensure(`${col}.${key} (float)`, () =>
    databases.createFloatAttribute({
      databaseId: DB_ID,
      collectionId: col,
      key,
      required: o.required,
      xdefault: (o.xdefault as number | undefined) ?? undefined,
      array: o.array ?? false,
    }),
  );
}

async function bool(col: string, key: string, o: Req): Promise<void> {
  await ensure(`${col}.${key} (bool)`, () =>
    databases.createBooleanAttribute({
      databaseId: DB_ID,
      collectionId: col,
      key,
      required: o.required,
      xdefault: (o.xdefault as boolean | undefined) ?? undefined,
      array: o.array ?? false,
    }),
  );
}

async function enumAttr(
  col: string,
  key: string,
  elements: string[],
  o: Req,
): Promise<void> {
  await ensure(`${col}.${key} (enum)`, () =>
    databases.createEnumAttribute({
      databaseId: DB_ID,
      collectionId: col,
      key,
      elements,
      required: o.required,
      xdefault: (o.xdefault as string | undefined) ?? undefined,
      array: o.array ?? false,
    }),
  );
}

async function makeCollection(
  id: string,
  name: string,
  permissions: string[],
  documentSecurity: boolean,
): Promise<void> {
  await ensure(`collection: ${name}`, () =>
    databases.createCollection({
      databaseId: DB_ID,
      collectionId: id,
      name,
      permissions,
      documentSecurity,
    }),
  );
}

async function index(
  col: string,
  key: string,
  type: IndexType,
  attributes: string[],
  orders?: ("ASC" | "DESC")[],
): Promise<void> {
  await ensure(`${col} index: ${key}`, () =>
    databases.createIndex({
      databaseId: DB_ID,
      collectionId: col,
      key,
      type,
      attributes,
      orders: orders as unknown as OrderBy[] | undefined,
    }),
  );
}

// --- Schema -----------------------------------------------------------------
async function setup(): Promise<void> {
  console.log(`\nTebha — Appwrite setup`);
  console.log(`  endpoint : ${endpoint}`);
  console.log(`  project  : ${projectId}`);
  console.log(`  database : ${DB_ID}\n`);

  // Database ----------------------------------------------------------------
  console.log("Database");
  await ensure(`database: ${DB_ID}`, () =>
    databases.create({ databaseId: DB_ID, name: "Tebha", enabled: true }),
  );

  // categories --------------------------------------------------------------
  console.log("\nCollection: categories");
  await makeCollection(COLLECTIONS.categories, "Categories", catalogPerms, false);
  await str(COLLECTIONS.categories, "name", 128, { required: true });
  await str(COLLECTIONS.categories, "slug", 160, { required: true });
  await str(COLLECTIONS.categories, "image", 1024, { required: false });
  await int(COLLECTIONS.categories, "order", { required: false, xdefault: 0, min: 0 });
  await sleep(800);
  await index(COLLECTIONS.categories, "slug_unique", IndexType.Unique, ["slug"]);
  await index(COLLECTIONS.categories, "order_idx", IndexType.Key, ["order"], ["ASC"]);

  // products ----------------------------------------------------------------
  console.log("\nCollection: products");
  await makeCollection(COLLECTIONS.products, "Products", catalogPerms, false);
  await str(COLLECTIONS.products, "name", 256, { required: true });
  await str(COLLECTIONS.products, "slug", 256, { required: true });
  await str(COLLECTIONS.products, "description", 5000, { required: false });
  await int(COLLECTIONS.products, "price", { required: true, min: 0 });
  await int(COLLECTIONS.products, "discountPrice", { required: false, min: 0 });
  await str(COLLECTIONS.products, "images", 1024, { required: false, array: true });
  await str(COLLECTIONS.products, "categoryId", 64, { required: true });
  await str(COLLECTIONS.products, "categorySlug", 160, { required: false });
  await str(COLLECTIONS.products, "sku", 64, { required: true });
  await int(COLLECTIONS.products, "stock", { required: false, xdefault: 0, min: 0 });
  await str(COLLECTIONS.products, "sizes", 32, { required: false, array: true });
  await str(COLLECTIONS.products, "colors", 64, { required: false, array: true });
  await str(COLLECTIONS.products, "fabric", 128, { required: false });
  await bool(COLLECTIONS.products, "trending", { required: false, xdefault: false });
  await bool(COLLECTIONS.products, "bestSeller", { required: false, xdefault: false });
  await bool(COLLECTIONS.products, "featured", { required: false, xdefault: false });
  await float(COLLECTIONS.products, "ratingAvg", { required: false, xdefault: 0 });
  await int(COLLECTIONS.products, "ratingCount", { required: false, xdefault: 0, min: 0 });
  await enumAttr(COLLECTIONS.products, "status", ["active", "draft", "archived"], {
    required: false,
    xdefault: "active",
  });
  await sleep(1200);
  await index(COLLECTIONS.products, "slug_unique", IndexType.Unique, ["slug"]);
  await index(COLLECTIONS.products, "sku_unique", IndexType.Unique, ["sku"]);
  await index(COLLECTIONS.products, "search_ft", IndexType.Fulltext, ["name", "description"]);
  await index(COLLECTIONS.products, "categorySlug_idx", IndexType.Key, ["categorySlug"]);
  await index(COLLECTIONS.products, "trending_idx", IndexType.Key, ["trending"]);
  await index(COLLECTIONS.products, "bestSeller_idx", IndexType.Key, ["bestSeller"]);
  await index(COLLECTIONS.products, "featured_idx", IndexType.Key, ["featured"]);
  await index(COLLECTIONS.products, "price_idx", IndexType.Key, ["price"], ["ASC"]);
  await index(COLLECTIONS.products, "status_idx", IndexType.Key, ["status"]);

  // variants ----------------------------------------------------------------
  console.log("\nCollection: variants");
  await makeCollection(COLLECTIONS.variants, "Variants", catalogPerms, false);
  await str(COLLECTIONS.variants, "productId", 64, { required: true });
  await str(COLLECTIONS.variants, "size", 32, { required: false });
  await str(COLLECTIONS.variants, "color", 64, { required: false });
  await str(COLLECTIONS.variants, "sku", 64, { required: true });
  await int(COLLECTIONS.variants, "stock", { required: false, xdefault: 0, min: 0 });
  await int(COLLECTIONS.variants, "priceDelta", { required: false, xdefault: 0 });
  await sleep(800);
  await index(COLLECTIONS.variants, "productId_idx", IndexType.Key, ["productId"]);
  await index(COLLECTIONS.variants, "sku_unique", IndexType.Unique, ["sku"]);

  // categories done above; banners ------------------------------------------
  console.log("\nCollection: banners");
  await makeCollection(COLLECTIONS.banners, "Banners", catalogPerms, false);
  await str(COLLECTIONS.banners, "image", 1024, { required: true });
  await str(COLLECTIONS.banners, "title", 256, { required: true });
  await str(COLLECTIONS.banners, "subtitle", 256, { required: false });
  await str(COLLECTIONS.banners, "ctaLabel", 128, { required: false });
  await str(COLLECTIONS.banners, "ctaLink", 512, { required: false });
  await int(COLLECTIONS.banners, "order", { required: false, xdefault: 0, min: 0 });
  await bool(COLLECTIONS.banners, "active", { required: false, xdefault: true });
  await sleep(800);
  await index(COLLECTIONS.banners, "active_idx", IndexType.Key, ["active"]);
  await index(COLLECTIONS.banners, "order_idx", IndexType.Key, ["order"], ["ASC"]);

  // cms_pages ---------------------------------------------------------------
  console.log("\nCollection: cms_pages");
  await makeCollection(COLLECTIONS.cmsPages, "CMS Pages", catalogPerms, false);
  await str(COLLECTIONS.cmsPages, "key", 64, { required: true });
  await str(COLLECTIONS.cmsPages, "title", 256, { required: true });
  await str(COLLECTIONS.cmsPages, "content", 20000, { required: false });
  await sleep(800);
  await index(COLLECTIONS.cmsPages, "key_unique", IndexType.Unique, ["key"]);

  // users (profiles) --------------------------------------------------------
  console.log("\nCollection: users");
  await makeCollection(COLLECTIONS.users, "User Profiles", memberCreatePerms, true);
  await str(COLLECTIONS.users, "appwriteId", 64, { required: true });
  await str(COLLECTIONS.users, "email", 320, { required: true });
  await str(COLLECTIONS.users, "name", 256, { required: false });
  await enumAttr(COLLECTIONS.users, "role", ["customer"], {
    required: false,
    xdefault: "customer",
  });
  await sleep(800);
  await index(COLLECTIONS.users, "appwriteId_unique", IndexType.Unique, ["appwriteId"]);
  await index(COLLECTIONS.users, "email_idx", IndexType.Key, ["email"]);

  // addresses ---------------------------------------------------------------
  console.log("\nCollection: addresses");
  await makeCollection(COLLECTIONS.addresses, "Addresses", memberCreatePerms, true);
  await str(COLLECTIONS.addresses, "userId", 64, { required: true });
  await str(COLLECTIONS.addresses, "fullName", 256, { required: true });
  await str(COLLECTIONS.addresses, "mobile", 20, { required: true });
  await str(COLLECTIONS.addresses, "house", 256, { required: true });
  await str(COLLECTIONS.addresses, "area", 256, { required: true });
  await str(COLLECTIONS.addresses, "landmark", 256, { required: false });
  await str(COLLECTIONS.addresses, "pincode", 10, { required: true });
  await str(COLLECTIONS.addresses, "city", 128, { required: true });
  await str(COLLECTIONS.addresses, "state", 128, { required: true });
  await sleep(800);
  await index(COLLECTIONS.addresses, "userId_idx", IndexType.Key, ["userId"]);

  // orders ------------------------------------------------------------------
  console.log("\nCollection: orders");
  await makeCollection(COLLECTIONS.orders, "Orders", memberCreatePerms, true);
  await str(COLLECTIONS.orders, "userId", 64, { required: true });
  await str(COLLECTIONS.orders, "orderNo", 32, { required: true });
  // items + address stored as JSON strings (see APPWRITE STORAGE NOTE).
  await str(COLLECTIONS.orders, "items", 100000, { required: true });
  await str(COLLECTIONS.orders, "address", 8000, { required: true });
  await int(COLLECTIONS.orders, "subtotal", { required: true, min: 0 });
  await int(COLLECTIONS.orders, "shipping", { required: false, xdefault: 0, min: 0 });
  await int(COLLECTIONS.orders, "total", { required: true, min: 0 });
  await enumAttr(
    COLLECTIONS.orders,
    "status",
    ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled", "refunded"],
    { required: false, xdefault: "pending" },
  );
  await enumAttr(COLLECTIONS.orders, "paymentStatus", ["created", "paid", "failed", "refunded"], {
    required: false,
    xdefault: "created",
  });
  await str(COLLECTIONS.orders, "razorpayOrderId", 128, { required: false });
  await str(COLLECTIONS.orders, "razorpayPaymentId", 128, { required: false });
  await sleep(1000);
  await index(COLLECTIONS.orders, "userId_idx", IndexType.Key, ["userId"]);
  await index(COLLECTIONS.orders, "orderNo_unique", IndexType.Unique, ["orderNo"]);
  await index(COLLECTIONS.orders, "status_idx", IndexType.Key, ["status"]);
  await index(COLLECTIONS.orders, "razorpayOrderId_idx", IndexType.Key, ["razorpayOrderId"]);

  // order_items -------------------------------------------------------------
  console.log("\nCollection: order_items");
  await makeCollection(COLLECTIONS.orderItems, "Order Items", memberCreatePerms, true);
  await str(COLLECTIONS.orderItems, "orderId", 64, { required: true });
  await str(COLLECTIONS.orderItems, "productId", 64, { required: true });
  await str(COLLECTIONS.orderItems, "name", 256, { required: true });
  await str(COLLECTIONS.orderItems, "image", 1024, { required: false });
  await str(COLLECTIONS.orderItems, "slug", 256, { required: false });
  await str(COLLECTIONS.orderItems, "size", 32, { required: false });
  await str(COLLECTIONS.orderItems, "color", 64, { required: false });
  await int(COLLECTIONS.orderItems, "qty", { required: true, min: 1 });
  await int(COLLECTIONS.orderItems, "price", { required: true, min: 0 });
  await sleep(800);
  await index(COLLECTIONS.orderItems, "orderId_idx", IndexType.Key, ["orderId"]);

  // reviews -----------------------------------------------------------------
  console.log("\nCollection: reviews");
  await makeCollection(COLLECTIONS.reviews, "Reviews", memberCreatePerms, true);
  await str(COLLECTIONS.reviews, "productId", 64, { required: true });
  await str(COLLECTIONS.reviews, "userId", 64, { required: true });
  await str(COLLECTIONS.reviews, "userName", 256, { required: true });
  await int(COLLECTIONS.reviews, "rating", { required: true, min: 1, max: 5 });
  await str(COLLECTIONS.reviews, "title", 256, { required: false });
  await str(COLLECTIONS.reviews, "body", 5000, { required: true });
  await sleep(800);
  await index(COLLECTIONS.reviews, "productId_idx", IndexType.Key, ["productId"]);
  await index(COLLECTIONS.reviews, "userId_idx", IndexType.Key, ["userId"]);
  await index(COLLECTIONS.reviews, "product_user_idx", IndexType.Key, ["productId", "userId"]);

  // admin_users -------------------------------------------------------------
  console.log("\nCollection: admin_users");
  await makeCollection(COLLECTIONS.adminUsers, "Admin Users", adminOnlyPerms, false);
  await str(COLLECTIONS.adminUsers, "email", 320, { required: true });
  await str(COLLECTIONS.adminUsers, "passwordHash", 256, { required: true });
  await str(COLLECTIONS.adminUsers, "name", 256, { required: true });
  await enumAttr(COLLECTIONS.adminUsers, "role", ["admin", "manager"], {
    required: false,
    xdefault: "admin",
  });
  await sleep(800);
  await index(COLLECTIONS.adminUsers, "email_unique", IndexType.Unique, ["email"]);

  // Storage buckets ---------------------------------------------------------
  console.log("\nStorage buckets");
  const imageExts = ["jpg", "jpeg", "png", "webp", "gif", "avif"];
  await ensure(`bucket: ${BUCKETS.productImages}`, () =>
    storage.createBucket({
      bucketId: BUCKETS.productImages,
      name: "Product Images",
      permissions: [
        Permission.read(Role.any()),
        Permission.create(Role.label("admin")),
        Permission.update(Role.label("admin")),
        Permission.delete(Role.label("admin")),
      ],
      fileSecurity: false,
      enabled: true,
      maximumFileSize: MAX_IMAGE_BYTES,
      allowedFileExtensions: imageExts,
      compression: Compression.None,
      encryption: false,
      antivirus: true,
    }),
  );
  await ensure(`bucket: ${BUCKETS.bannerImages}`, () =>
    storage.createBucket({
      bucketId: BUCKETS.bannerImages,
      name: "Banner Images",
      permissions: [
        Permission.read(Role.any()),
        Permission.create(Role.label("admin")),
        Permission.update(Role.label("admin")),
        Permission.delete(Role.label("admin")),
      ],
      fileSecurity: false,
      enabled: true,
      maximumFileSize: MAX_IMAGE_BYTES,
      allowedFileExtensions: imageExts,
      compression: Compression.None,
      encryption: false,
      antivirus: true,
    }),
  );

  console.log("\n✔ Appwrite schema is ready.\n");
  console.log("  Next: run `npm run seed` to load demo data.\n");
}

setup().catch((err) => {
  console.error("\n✖ Setup failed:", (err as Error).message);
  process.exit(1);
});
