/**
 * Eva - MongoDB + Cloudinary production seed script.
 *
 * Idempotently seeds:
 *   1. Admin account: admin@eva.com / admin@eva123 (password login only)
 *   2. 5 diamond cut categories (images uploaded to Cloudinary)
 *   3. 10 certified loose diamond products (images uploaded to Cloudinary)
 *   4. Default CMS info/policy pages
 *
 * Run with: npm run seed
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import sharp from "sharp";
import { dbConnect } from "@/lib/mongodb";
import {
  AdminUserModel,
  CategoryModel,
  CmsPageModel,
  ProductModel,
  UserModel,
  toDTO,
} from "@/models";
import { cmsFixtures } from "@/lib/data/cms-fixtures";
import { cloudinaryEnabled, mongoEnabled } from "@/lib/env";
import { uploadImageBuffer } from "@/lib/storage";
import type { Category, Product } from "@/types";

const ADMIN_EMAIL = "admin@eva.com";
const ADMIN_PASS = "admin@eva123";
const CLIENT_EMAIL = "client@eva.com";
const CLIENT_PASS = "client123";

const UNSPLASH_IMAGES = [
  "https://images.unsplash.com/photo-1615655406736-b37c4fabf923?w=1200&q=85",
  "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=1200&q=85",
  "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=1200&q=85",
  "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=1200&q=85",
  "https://images.unsplash.com/photo-1603561591411-07134e71a2a9?w=1200&q=85",
  "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=1200&q=85",
];

const CATEGORIES = [
  { name: "Round Brilliant", slug: "round-brilliant", order: 1, imageIdx: 0 },
  { name: "Oval Cut", slug: "oval-cut", order: 2, imageIdx: 1 },
  { name: "Emerald Cut", slug: "emerald-cut", order: 3, imageIdx: 2 },
  { name: "Princess Cut", slug: "princess-cut", order: 4, imageIdx: 3 },
  { name: "Cushion Cut", slug: "cushion-cut", order: 5, imageIdx: 4 },
];

const DESCRIPTION =
  "Ethically sourced, conflict-free loose natural diamond accompanied by an independent GIA or IGI laboratory dossier. Precision faceted for maximum fire, brilliance, and scintillation.\n\nIncludes laser-inscribed girdle verification, tamper-evident vault packaging, and complimentary insured delivery across India.";

const PRODUCTS = [
  {
    name: "1.02ct Round Brilliant GIA D VVS1",
    slug: "1-02ct-round-brilliant-gia-d-vvs1",
    categorySlug: "round-brilliant",
    sku: "EVA-RND-102",
    price: 485000,
    discountPrice: 449000,
    stock: 3,
    sizes: ["1.02 ct"],
    colors: ["D"],
    fabric: "GIA Certified · Excellent Cut",
    trending: true,
    bestSeller: true,
    featured: true,
    imageIdx: 0,
  },
  {
    name: "1.50ct Oval Cut IGI E VS1",
    slug: "1-50ct-oval-cut-igi-e-vs1",
    categorySlug: "oval-cut",
    sku: "EVA-OVL-150",
    price: 620000,
    discountPrice: null,
    stock: 4,
    sizes: ["1.50 ct"],
    colors: ["E"],
    fabric: "IGI Certified · Ideal Cut",
    trending: true,
    bestSeller: false,
    featured: true,
    imageIdx: 1,
  },
  {
    name: "2.01ct Emerald Cut GIA F IF",
    slug: "2-01ct-emerald-cut-gia-f-if",
    categorySlug: "emerald-cut",
    sku: "EVA-EMR-201",
    price: 1120000,
    discountPrice: 1050000,
    stock: 2,
    sizes: ["2.01 ct"],
    colors: ["F"],
    fabric: "GIA Certified · Step Cut",
    trending: false,
    bestSeller: true,
    featured: true,
    imageIdx: 2,
  },
  {
    name: "0.90ct Princess Cut GIA E VVS2",
    slug: "0-90ct-princess-cut-gia-e-vvs2",
    categorySlug: "princess-cut",
    sku: "EVA-PRN-090",
    price: 345000,
    discountPrice: null,
    stock: 6,
    sizes: ["0.90 ct"],
    colors: ["E"],
    fabric: "GIA Certified · Very Good Cut",
    trending: true,
    bestSeller: false,
    featured: false,
    imageIdx: 3,
  },
  {
    name: "1.25ct Cushion Cut IGI G VS2",
    slug: "1-25ct-cushion-cut-igi-g-vs2",
    categorySlug: "cushion-cut",
    sku: "EVA-CSH-125",
    price: 410000,
    discountPrice: 385000,
    stock: 5,
    sizes: ["1.25 ct"],
    colors: ["G"],
    fabric: "IGI Certified · Modified Brilliant",
    trending: false,
    bestSeller: true,
    featured: false,
    imageIdx: 4,
  },
  {
    name: "0.75ct Round Brilliant GIA D IF",
    slug: "0-75ct-round-brilliant-gia-d-if",
    categorySlug: "round-brilliant",
    sku: "EVA-RND-075",
    price: 315000,
    discountPrice: null,
    stock: 7,
    sizes: ["0.75 ct"],
    colors: ["D"],
    fabric: "GIA Certified · Triple Excellent",
    trending: false,
    bestSeller: false,
    featured: true,
    imageIdx: 5,
  },
  {
    name: "1.80ct Oval Cut GIA F VVS1",
    slug: "1-80ct-oval-cut-gia-f-vvs1",
    categorySlug: "oval-cut",
    sku: "EVA-OVL-180",
    price: 890000,
    discountPrice: 845000,
    stock: 2,
    sizes: ["1.80 ct"],
    colors: ["F"],
    fabric: "GIA Certified · Excellent Symmetry",
    trending: true,
    bestSeller: true,
    featured: false,
    imageIdx: 1,
  },
  {
    name: "1.35ct Emerald Cut IGI D VS1",
    slug: "1-35ct-emerald-cut-igi-d-vs1",
    categorySlug: "emerald-cut",
    sku: "EVA-EMR-135",
    price: 540000,
    discountPrice: 510000,
    stock: 4,
    sizes: ["1.35 ct"],
    colors: ["D"],
    fabric: "IGI Certified · Hall of Mirrors Cut",
    trending: false,
    bestSeller: false,
    featured: true,
    imageIdx: 2,
  },
  {
    name: "1.15ct Princess Cut GIA F VVS1",
    slug: "1-15ct-princess-cut-gia-f-vvs1",
    categorySlug: "princess-cut",
    sku: "EVA-PRN-115",
    price: 430000,
    discountPrice: null,
    stock: 5,
    sizes: ["1.15 ct"],
    colors: ["F"],
    fabric: "GIA Certified · Ideal Proportions",
    trending: true,
    bestSeller: false,
    featured: false,
    imageIdx: 3,
  },
  {
    name: "2.20ct Cushion Cut GIA E VVS2",
    slug: "2-20ct-cushion-cut-gia-e-vvs2",
    categorySlug: "cushion-cut",
    sku: "EVA-CSH-220",
    price: 1290000,
    discountPrice: 1225000,
    stock: 2,
    sizes: ["2.20 ct"],
    colors: ["E"],
    fabric: "GIA Certified · Crushed Ice Faceting",
    trending: false,
    bestSeller: true,
    featured: true,
    imageIdx: 4,
  },
];

const uploadedCache = new Map<number, string>();

async function uploadSeedImage(imageIdx: number, folder: string): Promise<string> {
  const cached = uploadedCache.get(imageIdx);
  if (cached) return cached;

  const sourceUrl = UNSPLASH_IMAGES[imageIdx % UNSPLASH_IMAGES.length]!;
  const res = await fetch(sourceUrl);
  if (!res.ok) {
    throw new Error(`Failed to fetch seed image ${sourceUrl}: ${res.status}`);
  }
  const input = Buffer.from(await res.arrayBuffer());
  const webp = await sharp(input)
    .rotate()
    .resize(1200, 1600, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();

  const url = await uploadImageBuffer(webp, folder);
  uploadedCache.set(imageIdx, url);
  return url;
}

async function seed(): Promise<void> {
  if (!mongoEnabled) {
    console.error("MONGODB_URI must be set in .env to run the seed script.");
    process.exit(1);
  }
  if (!cloudinaryEnabled) {
    console.error("CLOUDINARY_* credentials must be set in .env to upload seed images.");
    process.exit(1);
  }

  console.log("Connecting to MongoDB...");
  await dbConnect();

  // 1. Admin user
  console.log("\nAdmin");
  const passwordHash = await bcrypt.hash(ADMIN_PASS, 10);
  await AdminUserModel.findOneAndUpdate(
    { email: ADMIN_EMAIL },
    {
      $set: {
        email: ADMIN_EMAIL,
        name: "Eva Admin",
        role: "admin",
        passwordHash,
      },
    },
    { upsert: true, new: true },
  );
  console.log(`  + admin ready: ${ADMIN_EMAIL} (password: ${ADMIN_PASS})`);

  // 1b. Client user
  console.log("\nClient");
  const clientPasswordHash = await bcrypt.hash(CLIENT_PASS, 10);
  await UserModel.findOneAndUpdate(
    { email: CLIENT_EMAIL },
    {
      $set: {
        email: CLIENT_EMAIL,
        name: "Eva Client",
        role: "customer",
        passwordHash: clientPasswordHash,
        emailVerified: true,
      },
    },
    { upsert: true, new: true },
  );
  console.log(`  + client ready: ${CLIENT_EMAIL} (password: ${CLIENT_PASS})`);

  // 2. Categories + Cloudinary images
  console.log(`\nCategories (${CATEGORIES.length})`);
  const categoryBySlug = new Map<string, string>();
  for (const cat of CATEGORIES) {
    const existing = toDTO<Category>(
      await CategoryModel.findOne({ slug: cat.slug }).lean(),
    );
    if (existing?.image?.includes("res.cloudinary.com")) {
      categoryBySlug.set(cat.slug, existing.$id);
      console.log(`  = ${cat.name} (already in Cloudinary)`);
      continue;
    }

    const imageUrl = await uploadSeedImage(cat.imageIdx, "categories");
    const doc = toDTO<Category>(
      await CategoryModel.findOneAndUpdate(
        { slug: cat.slug },
        {
          $set: {
            name: cat.name,
            slug: cat.slug,
            order: cat.order,
            image: imageUrl,
          },
        },
        { upsert: true, new: true },
      ).lean(),
    );
    if (!doc) throw new Error(`Failed to upsert category ${cat.slug}`);
    categoryBySlug.set(cat.slug, doc.$id);
    console.log(`  + ${cat.name} -> ${imageUrl}`);
  }

  // 3. Products (10) + Cloudinary images
  console.log(`\nProducts (${PRODUCTS.length})`);
  for (const p of PRODUCTS) {
    const categoryId = categoryBySlug.get(p.categorySlug);
    if (!categoryId) throw new Error(`Missing categoryId for ${p.categorySlug}`);

    const existing = toDTO<Product>(
      await ProductModel.findOne({ slug: p.slug }).lean(),
    );
    const existingImg = existing?.images?.[0];
    const imageUrl =
      existingImg && existingImg.includes("res.cloudinary.com")
        ? existingImg
        : await uploadSeedImage(p.imageIdx, "products");

    await ProductModel.findOneAndUpdate(
      { slug: p.slug },
      {
        $set: {
          name: p.name,
          slug: p.slug,
          description: DESCRIPTION,
          price: p.price,
          discountPrice: p.discountPrice,
          images: [imageUrl],
          categoryId,
          categorySlug: p.categorySlug,
          sku: p.sku,
          stock: p.stock,
          sizes: p.sizes,
          colors: p.colors,
          fabric: p.fabric,
          trending: p.trending,
          bestSeller: p.bestSeller,
          featured: p.featured,
          status: "active",
        },
        $setOnInsert: {
          ratingAvg: 4.9,
          ratingCount: 5,
        },
      },
      { upsert: true, new: true },
    );
    console.log(`  + ${p.name} (${p.sku}) -> ${imageUrl}`);
  }

  // 4. CMS pages
  const cmsPages = Object.values(cmsFixtures);
  console.log(`\nCMS (${cmsPages.length} default policy/info pages)`);
  for (const page of cmsPages) {
    await CmsPageModel.findOneAndUpdate(
      { key: page.key },
      { $setOnInsert: { key: page.key, title: page.title, content: page.content } },
      { upsert: true, new: true },
    );
    console.log(`  + ${page.key}`);
  }

  console.log("\nSeed complete.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("\nSeed failed:", (err as Error).message);
  process.exit(1);
});
