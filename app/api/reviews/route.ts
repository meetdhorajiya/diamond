import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createAdminClient,
  createJWTClient,
  DB_ID,
  ID,
  Query,
  Permission,
  Role,
} from "@/lib/appwrite/server";
import { appwriteServerEnabled } from "@/lib/env";
import { COLLECTIONS } from "@/lib/constants";
import { reviewSchema } from "@/lib/validations";
import type { OrderItem, Review } from "@/types";

export const runtime = "nodejs";

const bodySchema = reviewSchema.extend({ productId: z.string().min(1) });

/** Submit a review — only buyers of the product may review it. */
export async function POST(req: Request) {
  if (!appwriteServerEnabled) {
    return NextResponse.json({ error: "Reviews are not available right now." }, { status: 503 });
  }

  const auth = req.headers.get("authorization") ?? "";
  const jwt = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!jwt) return NextResponse.json({ error: "Please log in to review" }, { status: 401 });

  let me;
  try {
    me = await createJWTClient(jwt).account.get();
  } catch {
    return NextResponse.json({ error: "Please log in to review" }, { status: 401 });
  }

  let input;
  try {
    input = bodySchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid review" }, { status: 400 });
  }

  const { databases } = createAdminClient();

  // Purchase gate: the user must have a paid order containing this product.
  const purchased = await hasPurchased(databases, me.$id, input.productId);
  if (!purchased) {
    return NextResponse.json(
      { error: "You can review this product after purchasing it." },
      { status: 403 },
    );
  }

  const userName = me.name?.trim() || me.email?.split("@")[0] || "Customer";

  await databases.createDocument(
    DB_ID,
    COLLECTIONS.reviews,
    ID.unique(),
    {
      productId: input.productId,
      userId: me.$id,
      userName,
      rating: input.rating,
      title: input.title || "",
      body: input.body,
    },
    [
      Permission.read(Role.any()),
      Permission.update(Role.user(me.$id)),
      Permission.delete(Role.user(me.$id)),
    ],
  );

  await recomputeRating(databases, input.productId);

  return NextResponse.json({ ok: true });
}

async function hasPurchased(
  databases: ReturnType<typeof createAdminClient>["databases"],
  userId: string,
  productId: string,
): Promise<boolean> {
  const res = await databases.listDocuments(DB_ID, COLLECTIONS.orders, [
    Query.equal("userId", userId),
    Query.equal("paymentStatus", "paid"),
    Query.limit(100),
  ]);
  return res.documents.some((doc) => {
    const raw = (doc as Record<string, unknown>).items;
    const items: OrderItem[] = typeof raw === "string" ? safeParse(raw) : (raw as OrderItem[]);
    return items?.some((i) => i.productId === productId);
  });
}

async function recomputeRating(
  databases: ReturnType<typeof createAdminClient>["databases"],
  productId: string,
): Promise<void> {
  const res = await databases.listDocuments(DB_ID, COLLECTIONS.reviews, [
    Query.equal("productId", productId),
    Query.limit(500),
  ]);
  const reviews = res.documents as unknown as Review[];
  const count = reviews.length;
  const avg = count ? reviews.reduce((s, r) => s + r.rating, 0) / count : 0;
  await databases
    .updateDocument(DB_ID, COLLECTIONS.products, productId, {
      ratingCount: count,
      ratingAvg: Math.round(avg * 10) / 10,
    })
    .catch((e) => console.error("[reviews] rating recompute:", e));
}

function safeParse(value: string): OrderItem[] {
  try {
    return JSON.parse(value) as OrderItem[];
  } catch {
    return [];
  }
}
