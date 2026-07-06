import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";

export const runtime = "nodejs";

/** Current logged-in customer (or null). Used by the client session context. */
export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json({ user });
}
