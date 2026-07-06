/**
 * Tebha — database + storage setup.
 *
 * Idempotent setup script for the MongoDB-backed app:
 *   1. Connects to MongoDB (Mongoose).
 *   2. Ensures every collection's indexes match the Mongoose schemas via
 *      `Model.syncIndexes()` (creates missing, drops stale).
 *   3. Idempotently creates the two Appwrite Storage buckets used for images
 *      (Appwrite is kept ONLY for Storage now).
 *
 * Run with:  npm run setup   (i.e. `tsx scripts/setup-db.ts`)  — then `npm run seed`.
 *
 * `dotenv/config` is imported FIRST so process.env is populated before any module
 * (e.g. @/lib/env, @/lib/mongodb) reads it at load time.
 */
import "dotenv/config";
import { Storage, Permission, Role, Compression } from "node-appwrite";
import { dbConnect } from "@/lib/mongodb";
import {
  UserModel,
  AddressModel,
  CategoryModel,
  ProductModel,
  OrderModel,
  ReviewModel,
  CmsPageModel,
  BannerModel,
  AdminUserModel,
  type Mdl,
} from "@/models";
import { createStorageClient } from "@/lib/appwrite/server";
import { appwriteStorageEnabled } from "@/lib/env";
import { BUCKETS, MAX_IMAGE_BYTES } from "@/lib/constants";

if (!process.env.MONGODB_URI || process.env.MONGODB_URI.trim().length === 0) {
  console.error(
    "\n✖ Missing MONGODB_URI.\n" +
      "  Set MONGODB_URI in your .env file (your MongoDB Atlas connection string).\n" +
      "  Copy .env.example to .env and fill in real values, then re-run `npm run setup`.\n",
  );
  process.exit(1);
}

const models: [string, Mdl][] = [
  ["users", UserModel],
  ["addresses", AddressModel],
  ["categories", CategoryModel],
  ["products", ProductModel],
  ["orders", OrderModel],
  ["reviews", ReviewModel],
  ["cms_pages", CmsPageModel],
  ["banners", BannerModel],
  ["admin_users", AdminUserModel],
];

const imageExts = ["jpg", "jpeg", "png", "webp", "gif", "avif"];
const imagePerms = [
  Permission.read(Role.any()),
  Permission.create(Role.label("admin")),
  Permission.update(Role.label("admin")),
  Permission.delete(Role.label("admin")),
];

/**
 * Idempotently ensure a bucket exists. We check first and only create when
 * missing — Appwrite validates the plan's bucket quota BEFORE it detects a
 * duplicate id, so a blind createBucket on an existing bucket fails with a
 * "limit reached" error on capped plans. Checking first also lets several
 * logical buckets share one id (see BUCKETS) without a redundant create.
 */
async function ensureBucket(storage: Storage, bucketId: string, name: string): Promise<void> {
  try {
    await storage.getBucket({ bucketId });
    console.log(`  = bucket: ${bucketId} (exists)`);
    return;
  } catch (err) {
    const code = (err as { code?: number }).code;
    const type = (err as { type?: string }).type ?? "";
    const missing = code === 404 || type.includes("not_found");
    if (!missing) throw err;
  }

  await storage.createBucket({
    bucketId,
    name,
    permissions: imagePerms,
    fileSecurity: false,
    enabled: true,
    maximumFileSize: MAX_IMAGE_BYTES,
    allowedFileExtensions: imageExts,
    compression: Compression.None,
    encryption: false,
    antivirus: true,
  });
  console.log(`  + bucket: ${bucketId}`);
}

async function setup(): Promise<void> {
  console.log(`\nTebha — database setup`);

  // MongoDB indexes ---------------------------------------------------------
  console.log("\nMongoDB");
  await dbConnect();
  console.log("  = connected");
  console.log("\nSyncing indexes");
  for (const [collection, mdl] of models) {
    await mdl.syncIndexes();
    console.log(`  + ${collection}`);
  }

  // Appwrite Storage buckets ------------------------------------------------
  console.log("\nStorage buckets");
  if (appwriteStorageEnabled) {
    const { storage } = createStorageClient();
    await ensureBucket(storage, BUCKETS.productImages, "Product Images");
    await ensureBucket(storage, BUCKETS.bannerImages, "Banner Images");
  } else {
    console.log(
      "  ! skipped — Appwrite Storage not configured " +
        "(set NEXT_PUBLIC_APPWRITE_PROJECT_ID and APPWRITE_API_KEY to create buckets).",
    );
  }

  console.log("\n✔ Setup complete.");
  console.log("  Indexes synced for 9 collections.");
  console.log("  Next: run `npm run seed` to load demo data.\n");
  process.exit(0);
}

setup().catch((err) => {
  console.error("\n✖ Setup failed:", (err as Error).message);
  process.exit(1);
});
