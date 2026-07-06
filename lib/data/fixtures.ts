/**
 * Development seed fixtures. Used both by the Appwrite seed script and as a
 * graceful-degradation fallback for the UI when Appwrite is not configured.
 * Images use Unsplash (allowed in next.config remotePatterns).
 */
import type { Banner, Category, Product, Review } from "@/types";

const now = "2024-01-01T00:00:00.000Z";
const base = { $createdAt: now, $updatedAt: now };

export const categoryFixtures: Category[] = [
  { $id: "cat-kurtas", ...base, name: "Kurtas", slug: "kurtas", order: 1, image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800" },
  { $id: "cat-dresses", ...base, name: "Dresses", slug: "dresses", order: 2, image: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800" },
  { $id: "cat-sarees", ...base, name: "Sarees", slug: "sarees", order: 3, image: "https://images.unsplash.com/photo-1610189844039-3d4b3e2f6e5a?w=800" },
  { $id: "cat-cosets", ...base, name: "Co-ord Sets", slug: "co-ord-sets", order: 4, image: "https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?w=800" },
  { $id: "cat-tops", ...base, name: "Tops & Tunics", slug: "tops-tunics", order: 5, image: "https://images.unsplash.com/photo-1564584217132-2271feaeb3c5?w=800" },
  { $id: "cat-bottoms", ...base, name: "Bottoms", slug: "bottoms", order: 6, image: "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=800" },
];

const IMG = (id: string) => `https://images.unsplash.com/${id}?w=1000&q=80`;

function makeProduct(p: Partial<Product> & Pick<Product, "$id" | "name" | "slug" | "price" | "categoryId" | "sku">): Product {
  return {
    ...base,
    description:
      "Crafted from breathable natural cotton-linen, this piece drapes softly and stays cool all day. Thoughtfully finished with a relaxed, timeless silhouette — everyday elegance, made in India.",
    discountPrice: null,
    images: [IMG("photo-1610030469983-98e550d6193c")],
    categorySlug: "kurtas",
    stock: 25,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Natural", "Terracotta", "Sage"],
    fabric: "Cotton-Linen Blend",
    trending: false,
    bestSeller: false,
    featured: false,
    ratingAvg: 4.5,
    ratingCount: 24,
    status: "active",
    ...p,
  } as Product;
}

export const productFixtures: Product[] = [
  makeProduct({ $id: "p1", name: "Ivory Linen Straight Kurta", slug: "ivory-linen-straight-kurta", price: 2199, discountPrice: 1649, categoryId: "cat-kurtas", categorySlug: "kurtas", sku: "TBH-KUR-001", images: [IMG("photo-1610030469983-98e550d6193c"), IMG("photo-1583391733956-6c78276477e2")], trending: true, bestSeller: true, ratingAvg: 4.7, ratingCount: 68 }),
  makeProduct({ $id: "p2", name: "Terracotta Cotton A-Line Dress", slug: "terracotta-cotton-a-line-dress", price: 2899, discountPrice: 2299, categoryId: "cat-dresses", categorySlug: "dresses", sku: "TBH-DRS-002", images: [IMG("photo-1595777457583-95e059d581b8")], trending: true, featured: true, ratingAvg: 4.6, ratingCount: 41 }),
  makeProduct({ $id: "p3", name: "Sage Handloom Saree", slug: "sage-handloom-saree", price: 4499, categoryId: "cat-sarees", categorySlug: "sarees", sku: "TBH-SAR-003", images: [IMG("photo-1610189844039-3d4b3e2f6e5a")], bestSeller: true, featured: true, ratingAvg: 4.8, ratingCount: 92 }),
  makeProduct({ $id: "p4", name: "Ochre Linen Co-ord Set", slug: "ochre-linen-co-ord-set", price: 3299, discountPrice: 2799, categoryId: "cat-cosets", categorySlug: "co-ord-sets", sku: "TBH-COO-004", images: [IMG("photo-1583496661160-fb5886a0aaaa")], trending: true, ratingAvg: 4.5, ratingCount: 33 }),
  makeProduct({ $id: "p5", name: "Natural Cotton Tunic Top", slug: "natural-cotton-tunic-top", price: 1499, discountPrice: 1199, categoryId: "cat-tops", categorySlug: "tops-tunics", sku: "TBH-TOP-005", images: [IMG("photo-1564584217132-2271feaeb3c5")], bestSeller: true, ratingAvg: 4.4, ratingCount: 57 }),
  makeProduct({ $id: "p6", name: "Clay Wide-Leg Linen Pants", slug: "clay-wide-leg-linen-pants", price: 1899, categoryId: "cat-bottoms", categorySlug: "bottoms", sku: "TBH-BOT-006", images: [IMG("photo-1594633312681-425c7b97ccd1")], featured: true, ratingAvg: 4.6, ratingCount: 29 }),
  makeProduct({ $id: "p7", name: "Olive Embroidered Kurta", slug: "olive-embroidered-kurta", price: 2499, discountPrice: 1999, categoryId: "cat-kurtas", categorySlug: "kurtas", sku: "TBH-KUR-007", images: [IMG("photo-1583391733956-6c78276477e2")], trending: true, ratingAvg: 4.7, ratingCount: 45 }),
  makeProduct({ $id: "p8", name: "Blush Midi Cotton Dress", slug: "blush-midi-cotton-dress", price: 2699, categoryId: "cat-dresses", categorySlug: "dresses", sku: "TBH-DRS-008", images: [IMG("photo-1595777457583-95e059d581b8")], bestSeller: true, ratingAvg: 4.5, ratingCount: 38 }),
  makeProduct({ $id: "p9", name: "Handwoven Beige Saree", slug: "handwoven-beige-saree", price: 3999, discountPrice: 3299, categoryId: "cat-sarees", categorySlug: "sarees", sku: "TBH-SAR-009", images: [IMG("photo-1610189844039-3d4b3e2f6e5a")], featured: true, ratingAvg: 4.9, ratingCount: 76 }),
  makeProduct({ $id: "p10", name: "Mustard Linen Two-Piece", slug: "mustard-linen-two-piece", price: 3499, categoryId: "cat-cosets", categorySlug: "co-ord-sets", sku: "TBH-COO-010", images: [IMG("photo-1583496661160-fb5886a0aaaa")], trending: true, bestSeller: true, ratingAvg: 4.6, ratingCount: 52 }),
  makeProduct({ $id: "p11", name: "Sand Cotton Peplum Top", slug: "sand-cotton-peplum-top", price: 1299, discountPrice: 999, categoryId: "cat-tops", categorySlug: "tops-tunics", sku: "TBH-TOP-011", images: [IMG("photo-1564584217132-2271feaeb3c5")], stock: 6, ratingAvg: 4.3, ratingCount: 21 }),
  makeProduct({ $id: "p12", name: "Umber Tapered Trousers", slug: "umber-tapered-trousers", price: 1799, categoryId: "cat-bottoms", categorySlug: "bottoms", sku: "TBH-BOT-012", images: [IMG("photo-1594633312681-425c7b97ccd1")], featured: true, ratingAvg: 4.5, ratingCount: 34 }),
];

export const bannerFixtures: Banner[] = [
  { $id: "b1", ...base, image: IMG("photo-1490481651871-ab68de25d43d"), title: "The Linen Story", subtitle: "Breathable natural fibres for every day", ctaLabel: "Shop New In", ctaLink: "/shop", order: 1, active: true },
  { $id: "b2", ...base, image: IMG("photo-1445205170230-053b83016050"), title: "Earthy Everyday Edit", subtitle: "Soft tones, timeless silhouettes", ctaLabel: "Explore Collection", ctaLink: "/shop?trending=1", order: 2, active: true },
  { $id: "b3", ...base, image: IMG("photo-1483985988355-763728e1935b"), title: "Best Sellers", subtitle: "Loved by our community since 2023", ctaLabel: "Shop Best Sellers", ctaLink: "/shop?sort=popularity", order: 3, active: true },
];

export const reviewFixtures: Review[] = [
  { $id: "r1", ...base, productId: "p1", userId: "u1", userName: "Priya S.", rating: 5, title: "Beautiful fabric", body: "The linen is so soft and breathable. Perfect for Indian summers. My mother loves hers too!" },
  { $id: "r2", ...base, productId: "p1", userId: "u2", userName: "Anjali M.", rating: 4, title: "Great fit", body: "Runs true to size and the colour is exactly as shown. Will order again." },
  { $id: "r3", ...base, productId: "p3", userId: "u3", userName: "Meera K.", rating: 5, title: "Elegant saree", body: "Wore it to a family function and got so many compliments. Lovely handloom quality." },
];
