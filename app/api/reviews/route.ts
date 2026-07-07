import { NextResponse } from "next/server";
import { z } from "zod";
import { dbConnect } from "@/lib/mongodb";
import { OrderModel, ReviewModel } from "@/models";
import { mongoEnabled } from "@/lib/env";
import { getSessionUser } from "@/lib/session";
import { reviewSchema } from "@/lib/validations";
import { recomputeProductRating } from "@/services/catalog";

export const runtime = "nodejs";

const bodySchema = reviewSchema.extend({ productId: z.string().min(1) });

/** Submit a review - only buyers of the product may review it. */
export async function POST(req: Request) {
  if (!mongoEnabled) {
    return NextResponse.json({ error: "Reviews are not available right now." }, { status: 503 });
  }

  const me = await getSessionUser();
  if (!me) return NextResponse.json({ error: "Please log in to review" }, { status: 401 });

  let input;
  try {
    input = bodySchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid review" }, { status: 400 });
  }

  await dbConnect();

  // Purchase gate: the user must have a paid order containing this product.
  const purchased = await hasPurchased(me.id, input.productId);
  if (!purchased) {
    return NextResponse.json(
      { error: "You can review this product after purchasing it." },
      { status: 403 },
    );
  }

  const userName = me.name?.trim() || me.email?.split("@")[0] || "Customer";

  await ReviewModel.create({
    productId: input.productId,
    userId: me.id,
    userName,
    rating: input.rating,
    title: input.title || "",
    body: input.body,
  });

  await recomputeProductRating(input.productId);

  return NextResponse.json({ ok: true });
}

/** True when the user has a paid order that includes the given product. */
async function hasPurchased(userId: string, productId: string): Promise<boolean> {
  // Let MongoDB do the matching and return at most one _id, instead of pulling
  // up to 100 full orders (with their nested items) into memory to scan them.
  const match = await OrderModel.findOne(
    { userId, paymentStatus: "paid", "items.productId": productId },
    { _id: 1 },
  ).lean();
  return match !== null;
}
