import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/mongodb";
import { AddressModel, toDTO } from "@/models";
import { isDev, mongoEnabled } from "@/lib/env";
import { getDevAddress, upsertDevAddress } from "@/lib/dev-store";
import { getSessionUserId } from "@/lib/session";
import { addressSchema } from "@/lib/validations";
import type { Address } from "@/types";

export const runtime = "nodejs";

/** The caller's single saved delivery address, or null if none yet. */
export async function GET() {
  if (!mongoEnabled && !isDev) {
    return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  }

  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not authorized" }, { status: 401 });

  if (!mongoEnabled) {
    const address = await getDevAddress(userId);
    return NextResponse.json({ address });
  }

  await dbConnect();
  const address = toDTO<Address>(await AddressModel.findOne({ userId }).lean());
  return NextResponse.json({ address });
}

/** Upsert the caller's single delivery address. */
export async function PUT(req: Request) {
  if (!mongoEnabled && !isDev) {
    return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  }

  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not authorized" }, { status: 401 });

  let data;
  try {
    data = addressSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid address" }, { status: 400 });
  }

  if (!mongoEnabled) {
    const address = await upsertDevAddress(userId, data);
    return NextResponse.json({ address });
  }

  await dbConnect();
  const address = toDTO<Address>(
    await AddressModel.findOneAndUpdate(
      { userId },
      {
        $set: {
          fullName: data.fullName,
          house: data.house,
          area: data.area,
          landmark: data.landmark ?? "",
          pincode: data.pincode,
          city: data.city,
          state: data.state,
        },
        $setOnInsert: { userId },
      },
      { upsert: true, new: true },
    ).lean(),
  );

  return NextResponse.json({ address });
}
