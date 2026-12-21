/**
 * Demo - database + storage setup.
 *
 * Idempotent setup script:
 *   1. Connects to MongoDB (Mongoose) when MONGODB_URI is set and syncs indexes.
 *   2. Ensures local upload directory exists in dev mode.
 *
 * Run with: npm run setup
 */
import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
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
import { cloudinaryEnabled, isDev, mongoEnabled, serverEnv } from "@/lib/env";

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

async function setup(): Promise<void> {
  console.log(`\nDemo - setup (ENV_VAR=${serverEnv.envVar})`);

  if (mongoEnabled) {
    console.log("\nMongoDB");
    await dbConnect();
    console.log("  = connected");
    console.log("\nSyncing indexes");
    for (const [collection, mdl] of models) {
      await mdl.syncIndexes();
      console.log(`  + ${collection}`);
    }
  } else {
    console.log("\nMongoDB: skipped (MONGODB_URI not set; using local disk store in dev)");
  }

  console.log("\nStorage");
  if (cloudinaryEnabled) {
    console.log(`  = Cloudinary configured: ${serverEnv.cloudinary.cloudName} (folder: ${serverEnv.cloudinary.folder})`);
  } else if (isDev) {
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });
    console.log(`  + local upload dir ready: ${uploadDir}`);
  } else {
    console.log("  ! skipped - CLOUDINARY_* not configured for prod");
  }

  console.log("\nSetup complete.");
  process.exit(0);
}

setup().catch((err) => {
  console.error("\nSetup failed:", (err as Error).message);
  process.exit(1);
});
