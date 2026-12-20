/**
 * Demo - demo data seeder.
 *
 * Idempotent. Seeds categories, ~12 products, banners, all CMS pages and a demo
 * admin (admin@demo.in / admin123) into MongoDB. Reuses the same fixtures the
 * UI falls back to, so seeded data matches the offline experience exactly.
 *
 * Run with:  npm run seed   (i.e. `tsx scripts/seed.ts`)  - after `npm run setup`.
 *
 * `dotenv/config` is imported FIRST so process.env is populated before any module
 * (e.g. @/lib/env, @/lib/mongodb) reads it at load time.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/mongodb";
import {
  CategoryModel,
  ProductModel,
  BannerModel,
  CmsPageModel,
  AdminUserModel,
} from "@/models";
import {
  categoryFixtures,
  productFixtures,
  bannerFixtures,
} from "@/lib/data/fixtures";
import { cmsFixtures } from "@/lib/data/cms-fixtures";
import type { AppwriteDoc } from "@/types";

const ADMIN_EMAIL = "admin@demo.in";
const ADMIN_PASSWORD = "admin123";

if (!process.env.MONGODB_URI || process.env.MONGODB_URI.trim().length === 0) {
  console.error(
    "\n✖ Missing MONGODB_URI.\n" +
      "  Set MONGODB_URI in your .env file (your MongoDB Atlas connection string).\n" +
      "  Copy .env.example to .env and fill in real values, then re-run `npm run seed`.\n",
  );
  process.exit(1);
}

/** Strip the DTO/Appwrite system fields so we only write real attribute data. */
function stripSystem<T extends AppwriteDoc>(doc: T): Omit<T, keyof AppwriteDoc> {
  const rest = { ...doc } as Record<string, unknown>;
  delete rest.$id;
  delete rest.$createdAt;
  delete rest.$updatedAt;
  return rest as Omit<T, keyof AppwriteDoc>;
}

async function seed(): Promise<void> {
  console.log(`\nDemo - seeding diamond catalog data`);
  await dbConnect();

  console.log(`\nCategories (${categoryFixtures.length})`);
  for (const cat of categoryFixtures) {
    await CategoryModel.updateOne(
      { slug: cat.slug },
      { $set: stripSystem(cat) },
      { upsert: true },
    );
    console.log(`  = ${cat.name}`);
  }

  console.log(`\nProducts (${productFixtures.length})`);
  for (const product of productFixtures) {
    await ProductModel.updateOne(
      { slug: product.slug },
      { $set: stripSystem(product) },
      { upsert: true },
    );
    console.log(`  = ${product.name}`);
  }

  console.log(`\nBanners (${bannerFixtures.length})`);
  for (const banner of bannerFixtures) {
    await BannerModel.updateOne(
      { title: banner.title },
      { $set: stripSystem(banner) },
      { upsert: true },
    );
    console.log(`  = ${banner.title}`);
  }

  const cmsPages = Object.values(cmsFixtures);
  console.log(`\nCMS pages (${cmsPages.length})`);
  for (const page of cmsPages) {
    await CmsPageModel.updateOne(
      { key: page.key },
      { $set: stripSystem(page) },
      { upsert: true },
    );
    console.log(`  = ${page.title}`);
  }

  console.log(`\nAdmin user`);
  const existingAdmin = await AdminUserModel.findOne({ email: ADMIN_EMAIL }).lean();
  if (existingAdmin) {
    console.log(`  = ${ADMIN_EMAIL} (exists)`);
  } else {
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
    await AdminUserModel.create({
      email: ADMIN_EMAIL,
      passwordHash,
      name: "Demo Admin",
      role: "admin",
    });
    console.log(`  + ${ADMIN_EMAIL} (password: ${ADMIN_PASSWORD})`);
  }

  console.log("\n✔ Seed complete.\n");
  process.exit(0);
}

seed().catch((err) => {
  console.error("\n✖ Seed failed:", (err as Error).message);
  process.exit(1);
});
