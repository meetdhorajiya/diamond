/**
 * Demo - MongoDB bootstrap script.
 *
 * Ensures the initial admin account (admin@demo.com / admin123) exists in
 * MongoDB without feeding demo catalog data.
 *
 * Run with: npm run seed
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/mongodb";
import { AdminUserModel, CmsPageModel } from "@/models";
import { cmsFixtures } from "@/lib/data/cms-fixtures";
import { mongoEnabled } from "@/lib/env";

const ADMIN_EMAIL = "admin@demo.com";
const ADMIN_PASS = "admin123";

async function seed(): Promise<void> {
  if (!mongoEnabled) {
    console.error("MONGODB_URI must be set in .env to run the seed script.");
    process.exit(1);
  }

  console.log("Connecting to MongoDB...");
  await dbConnect();

  console.log("\nAdmin");
  const existingAdmin = await AdminUserModel.findOne({ email: ADMIN_EMAIL });
  if (existingAdmin) {
    console.log(`  = admin exists: ${ADMIN_EMAIL}`);
  } else {
    const passwordHash = await bcrypt.hash(ADMIN_PASS, 10);
    await AdminUserModel.create({
      email: ADMIN_EMAIL,
      name: "Demo Admin",
      role: "admin",
      passwordHash,
    });
    console.log(`  + admin created: ${ADMIN_EMAIL} (password: ${ADMIN_PASS})`);
  }

  const cmsPages = Object.values(cmsFixtures);
  console.log(`\nCMS (${cmsPages.length} default policy/info pages)`);
  for (const page of cmsPages) {
    const exists = await CmsPageModel.findOne({ key: page.key }).lean();
    if (!exists) {
      await CmsPageModel.create({
        key: page.key,
        title: page.title,
        content: page.content,
      });
      console.log(`  + ${page.key}`);
    } else {
      console.log(`  = ${page.key}`);
    }
  }

  console.log("\nBootstrap complete.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("\nSeed failed:", (err as Error).message);
  process.exit(1);
});
