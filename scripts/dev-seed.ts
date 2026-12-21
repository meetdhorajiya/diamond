/**
 * Local disk dev-seed script.
 *
 * Stores 2 predefined users (admin and client) plus 7 diamond products and
 * their categories locally on disk in `.local-data/dev-store.json`.
 *
 * Run with: npm run dev:seed
 */
import { readDevStore, writeDevStore, type DevUserRecord } from "@/lib/dev-store";
import type { Category, Product } from "@/types";

const now = new Date().toISOString();
const base = { $createdAt: now, $updatedAt: now };

const IMG = (id: string) => `https://images.unsplash.com/${id}?w=1000&q=80`;

const DEV_USERS: DevUserRecord[] = [
  {
    id: "dev-admin",
    email: "admin@demo.com",
    name: "Demo Admin",
    role: "admin",
    createdAt: now,
  },
  {
    id: "dev-user",
    email: "user@demo.com",
    name: "Demo Customer",
    role: "customer",
    createdAt: now,
  },
];

const DEV_CATEGORIES: Category[] = [
  {
    $id: "cat-round",
    ...base,
    name: "Round Brilliant",
    slug: "round-brilliant",
    order: 1,
    image: IMG("photo-1615655406736-b37c4fabf923"),
  },
  {
    $id: "cat-oval",
    ...base,
    name: "Oval Cut",
    slug: "oval-cut",
    order: 2,
    image: IMG("photo-1605100804763-247f67b3557e"),
  },
  {
    $id: "cat-emerald",
    ...base,
    name: "Emerald Cut",
    slug: "emerald-cut",
    order: 3,
    image: IMG("photo-1573408301185-9146fe634ad0"),
  },
  {
    $id: "cat-princess",
    ...base,
    name: "Princess Cut",
    slug: "princess-cut",
    order: 4,
    image: IMG("photo-1599643478518-a784e5dc4c8f"),
  },
  {
    $id: "cat-cushion",
    ...base,
    name: "Cushion Cut",
    slug: "cushion-cut",
    order: 5,
    image: IMG("photo-1603561591411-07134e71a2a9"),
  },
];

const DESCRIPTION =
  "Ethically sourced, conflict-free loose natural diamond accompanied by an independent GIA or IGI laboratory dossier. Precision faceted for maximum fire, brilliance, and scintillation.";

const DEV_PRODUCTS: Product[] = [
  {
    $id: "dev-prod-1",
    ...base,
    name: "1.02ct Round Brilliant GIA D VVS1",
    slug: "1-02ct-round-brilliant-gia-d-vvs1",
    description: DESCRIPTION,
    price: 485000,
    discountPrice: 449000,
    images: [IMG("photo-1615655406736-b37c4fabf923")],
    categoryId: "cat-round",
    categorySlug: "round-brilliant",
    sku: "DM-RND-102",
    stock: 3,
    sizes: ["1.02 ct"],
    colors: ["D"],
    fabric: "GIA Certified · Excellent Cut",
    trending: true,
    bestSeller: true,
    featured: true,
    ratingAvg: 4.9,
    ratingCount: 12,
    status: "active",
  },
  {
    $id: "dev-prod-2",
    ...base,
    name: "1.50ct Oval Cut IGI E VS1",
    slug: "1-50ct-oval-cut-igi-e-vs1",
    description: DESCRIPTION,
    price: 620000,
    discountPrice: null,
    images: [IMG("photo-1605100804763-247f67b3557e")],
    categoryId: "cat-oval",
    categorySlug: "oval-cut",
    sku: "DM-OVL-150",
    stock: 4,
    sizes: ["1.50 ct"],
    colors: ["E"],
    fabric: "IGI Certified · Ideal Cut",
    trending: true,
    bestSeller: false,
    featured: true,
    ratingAvg: 4.8,
    ratingCount: 8,
    status: "active",
  },
  {
    $id: "dev-prod-3",
    ...base,
    name: "2.01ct Emerald Cut GIA F IF",
    slug: "2-01ct-emerald-cut-gia-f-if",
    description: DESCRIPTION,
    price: 1120000,
    discountPrice: 1050000,
    images: [IMG("photo-1573408301185-9146fe634ad0")],
    categoryId: "cat-emerald",
    categorySlug: "emerald-cut",
    sku: "DM-EMR-201",
    stock: 2,
    sizes: ["2.01 ct"],
    colors: ["F"],
    fabric: "GIA Certified · Step Cut",
    trending: false,
    bestSeller: true,
    featured: true,
    ratingAvg: 5.0,
    ratingCount: 5,
    status: "active",
  },
  {
    $id: "dev-prod-4",
    ...base,
    name: "0.90ct Princess Cut GIA E VVS2",
    slug: "0-90ct-princess-cut-gia-e-vvs2",
    description: DESCRIPTION,
    price: 345000,
    discountPrice: null,
    images: [IMG("photo-1599643478518-a784e5dc4c8f")],
    categoryId: "cat-princess",
    categorySlug: "princess-cut",
    sku: "DM-PRN-090",
    stock: 6,
    sizes: ["0.90 ct"],
    colors: ["E"],
    fabric: "GIA Certified · Very Good Cut",
    trending: true,
    bestSeller: false,
    featured: false,
    ratingAvg: 4.7,
    ratingCount: 9,
    status: "active",
  },
  {
    $id: "dev-prod-5",
    ...base,
    name: "1.25ct Cushion Cut IGI G VS2",
    slug: "1-25ct-cushion-cut-igi-g-vs2",
    description: DESCRIPTION,
    price: 410000,
    discountPrice: 385000,
    images: [IMG("photo-1603561591411-07134e71a2a9")],
    categoryId: "cat-cushion",
    categorySlug: "cushion-cut",
    sku: "DM-CSH-125",
    stock: 5,
    sizes: ["1.25 ct"],
    colors: ["G"],
    fabric: "IGI Certified · Modified Brilliant",
    trending: false,
    bestSeller: true,
    featured: false,
    ratingAvg: 4.8,
    ratingCount: 6,
    status: "active",
  },
  {
    $id: "dev-prod-6",
    ...base,
    name: "0.75ct Round Brilliant GIA D IF",
    slug: "0-75ct-round-brilliant-gia-d-if",
    description: DESCRIPTION,
    price: 315000,
    discountPrice: null,
    images: [IMG("photo-1615655406736-b37c4fabf923")],
    categoryId: "cat-round",
    categorySlug: "round-brilliant",
    sku: "DM-RND-075",
    stock: 7,
    sizes: ["0.75 ct"],
    colors: ["D"],
    fabric: "GIA Certified · Triple Excellent",
    trending: false,
    bestSeller: false,
    featured: true,
    ratingAvg: 4.9,
    ratingCount: 11,
    status: "active",
  },
  {
    $id: "dev-prod-7",
    ...base,
    name: "1.80ct Oval Cut GIA F VVS1",
    slug: "1-80ct-oval-cut-gia-f-vvs1",
    description: DESCRIPTION,
    price: 890000,
    discountPrice: 845000,
    images: [IMG("photo-1605100804763-247f67b3557e")],
    categoryId: "cat-oval",
    categorySlug: "oval-cut",
    sku: "DM-OVL-180",
    stock: 2,
    sizes: ["1.80 ct"],
    colors: ["F"],
    fabric: "GIA Certified · Excellent Symmetry",
    trending: true,
    bestSeller: true,
    featured: false,
    ratingAvg: 4.9,
    ratingCount: 4,
    status: "active",
  },
];

async function main() {
  const existing = await readDevStore();
  await writeDevStore({
    ...existing,
    users: DEV_USERS,
    categories: DEV_CATEGORIES,
    products: DEV_PRODUCTS,
  });

  console.log("Dev seed complete (.local-data/dev-store.json):");
  console.log(`  Users: ${DEV_USERS.map((u) => `${u.email} (${u.role})`).join(", ")}`);
  console.log(`  Categories: ${DEV_CATEGORIES.length}`);
  console.log(`  Products: ${DEV_PRODUCTS.length}`);
}

main().catch((err) => {
  console.error("Dev seed failed:", err);
  process.exit(1);
});
