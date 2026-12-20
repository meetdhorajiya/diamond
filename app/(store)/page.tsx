import { Gem, Sparkles, RefreshCcw, ShieldCheck } from "lucide-react";
import { HeroSlider } from "@/features/catalog/hero-slider";
import { CategoryStrip } from "@/features/catalog/category-strip";
import { ProductGrid } from "@/components/product/product-grid";
import { Section, SectionHeading } from "@/components/layout/section";
import { Newsletter } from "@/components/newsletter";
import { StarRating } from "@/components/product/star-rating";
import { Card, CardContent } from "@/components/ui/card";
import {
  getBanners,
  getCategories,
  getProducts,
  getProductReviews,
} from "@/services/catalog";
import { reviewFixtures } from "@/lib/data/fixtures";

// ISR: serve a cached homepage and refresh it in the background every 5 minutes.
// Admin product/banner edits bust this immediately via revalidatePath.
export const revalidate = 300;

const USPS = [
  { icon: Gem, title: "GIA & IGI Certified", text: "Verified 4Cs dossiers" },
  { icon: ShieldCheck, title: "Insured Vault Delivery", text: "Tamper-evident courier" },
  { icon: Sparkles, title: "Conflict-Free Origin", text: "Ethically sourced stones" },
  { icon: RefreshCcw, title: "7-Day Inspection", text: "Hassle-free returns" },
];

export default async function HomePage() {
  const [banners, categories, trending, bestSellers, featured] = await Promise.all([
    getBanners(),
    getCategories(),
    getProducts({ trending: true, limit: 8 }),
    getProducts({ bestSeller: true, limit: 8 }),
    getProducts({ featured: true, limit: 4 }),
  ]);

  // A few recent reviews as social proof.
  const reviews = reviewFixtures.slice(0, 3);
  void getProductReviews; // reserved for live aggregation

  return (
    <>
      <HeroSlider banners={banners} />

      {/* USP strip */}
      <div className="border-y border-border bg-card">
        <div className="container-page grid grid-cols-2 gap-4 py-6 md:grid-cols-4">
          {USPS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-center gap-3">
              <Icon className="size-7 shrink-0 text-primary" />
              <div>
                <p className="text-base font-semibold leading-tight">{title}</p>
                <p className="text-sm text-muted-foreground">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Section>
        <SectionHeading title="Shop by Diamond Shape" subtitle="Explore GIA & IGI certified cuts" href="/categories" />
        <CategoryStrip categories={categories} />
      </Section>

      {trending.length > 0 && (
        <Section className="pt-0">
          <SectionHeading title="Trending Solitaires" subtitle="Most sought-after stones this week" href="/shop?trending=1" />
          <ProductGrid products={trending} priorityCount={4} />
        </Section>
      )}

      {featured.length > 0 && (
        <div className="bg-muted/40">
          <Section>
            <SectionHeading title="Curator's Vault" subtitle="Rare color and clarity selections" href="/shop" />
            <ProductGrid products={featured} />
          </Section>
        </div>
      )}

      {bestSellers.length > 0 && (
        <Section>
          <SectionHeading title="Signature Stones" subtitle="Collector favorites with verified dossiers" href="/shop?sort=popularity" />
          <ProductGrid products={bestSellers} />
        </Section>
      )}

      {/* Reviews */}
      <div className="bg-muted/40">
        <Section>
          <SectionHeading title="Collector Reviews" />
          <div className="grid gap-4 md:grid-cols-3">
            {reviews.map((r) => (
              <Card key={r.$id}>
                <CardContent className="space-y-3 pt-6">
                  <StarRating value={r.rating} />
                  {r.title && <p className="text-lg font-semibold">{r.title}</p>}
                  <p className="text-base text-muted-foreground">“{r.body}”</p>
                  <p className="text-sm font-medium">- {r.userName}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </Section>
      </div>

      <Section>
        <Newsletter />
      </Section>
    </>
  );
}
