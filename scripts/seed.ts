/**
 * Tebha — demo data seeder.
 *
 * Idempotent. Seeds categories, ~12 products, banners, all CMS pages and a demo
 * admin (admin@tebha.in / admin123) into Appwrite. Reuses the same fixtures the
 * UI falls back to, so seeded data matches the offline experience exactly.
 *
 * Run with:  npm run seed   (i.e. `tsx scripts/seed.ts`)  — after `npm run setup`.
 *
 * Reads config straight from process.env (loaded via dotenv/config) because it
 * runs OUTSIDE Next.js and cannot use the server-only env guards.
 */
import "dotenv/config";
import { Client, Databases, ID } from "node-appwrite";
import bcrypt from "bcryptjs";
import { COLLECTIONS } from "@/lib/constants";
import {
  categoryFixtures,
  productFixtures,
  bannerFixtures,
} from "@/lib/data/fixtures";
import { cmsFixtures } from "@/lib/data/cms-fixtures";
import type { AppwriteDoc } from "@/types";

// --- Config from env --------------------------------------------------------
const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT ?? "https://cloud.appwrite.io/v1";
const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID ?? "";
const apiKey = process.env.APPWRITE_API_KEY ?? "";
const DB_ID = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID ?? "tebha";

const ADMIN_EMAIL = "admin@tebha.in";
const ADMIN_PASSWORD = "admin123";

if (!projectId || !apiKey) {
  console.error(
    "\n✖ Missing Appwrite credentials.\n" +
      "  Set NEXT_PUBLIC_APPWRITE_PROJECT_ID and APPWRITE_API_KEY in your .env file.\n" +
      "  Copy .env.example to .env and fill in real values, then re-run `npm run seed`.\n",
  );
  process.exit(1);
}

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
const databases = new Databases(client);

// --- Helpers ----------------------------------------------------------------
/** Strip Appwrite system fields so we only send real attribute data. */
function stripSystem<T extends AppwriteDoc>(doc: T): Omit<T, keyof AppwriteDoc> {
  const rest = { ...doc } as Record<string, unknown>;
  delete rest.$id;
  delete rest.$createdAt;
  delete rest.$updatedAt;
  delete rest.$permissions;
  delete rest.$databaseId;
  delete rest.$collectionId;
  return rest as Omit<T, keyof AppwriteDoc>;
}

/** Create a document with a fixed id; treat "already exists" (409) as success. */
async function upsert(
  collectionId: string,
  documentId: string,
  data: Record<string, unknown>,
  label: string,
): Promise<void> {
  try {
    await databases.createDocument({
      databaseId: DB_ID,
      collectionId,
      documentId,
      data,
    });
    console.log(`  + ${label}`);
  } catch (err) {
    const code = (err as { code?: number }).code;
    const type = (err as { type?: string }).type ?? "";
    if (code === 409 || type.includes("already_exists")) {
      console.log(`  = ${label} (exists)`);
      return;
    }
    throw err;
  }
}

// --- Seed -------------------------------------------------------------------
async function seed(): Promise<void> {
  console.log(`\nTebha — seeding demo data`);
  console.log(`  endpoint : ${endpoint}`);
  console.log(`  database : ${DB_ID}\n`);

  console.log(`Categories (${categoryFixtures.length})`);
  for (const cat of categoryFixtures) {
    await upsert(COLLECTIONS.categories, cat.$id, stripSystem(cat), cat.name);
  }

  console.log(`\nProducts (${productFixtures.length})`);
  for (const product of productFixtures) {
    await upsert(COLLECTIONS.products, product.$id, stripSystem(product), product.name);
  }

  console.log(`\nBanners (${bannerFixtures.length})`);
  for (const banner of bannerFixtures) {
    await upsert(COLLECTIONS.banners, banner.$id, stripSystem(banner), banner.title);
  }

  const cmsPages = Object.values(cmsFixtures);
  console.log(`\nCMS pages (${cmsPages.length})`);
  for (const page of cmsPages) {
    await upsert(COLLECTIONS.cmsPages, page.$id, stripSystem(page), page.title);
  }

  console.log(`\nAdmin user`);
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  await upsert(
    COLLECTIONS.adminUsers,
    ID.unique(),
    { email: ADMIN_EMAIL, passwordHash, name: "Tebha Admin", role: "admin" },
    `${ADMIN_EMAIL} (password: ${ADMIN_PASSWORD})`,
  );

  console.log("\n✔ Seed complete.\n");
}

seed().catch((err) => {
  console.error("\n✖ Seed failed:", (err as Error).message);
  process.exit(1);
});
