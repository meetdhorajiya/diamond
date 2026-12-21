import { NextResponse } from "next/server";
import sharp from "sharp";

import { requireAdminApi } from "@/lib/admin/session";
import { uploadImageBuffer } from "@/lib/storage";
import { storageEnabled } from "@/lib/env";
import { MAX_IMAGE_BYTES } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"];

/** Accept one image, convert to WebP, and store locally (dev) or on Cloudinary (prod). */
export async function POST(req: Request) {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!storageEnabled) {
    return NextResponse.json(
      { error: "Image storage is not configured on the server." },
      { status: 503 },
    );
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No image provided" }, { status: 400 });
  }
  if (!ALLOWED_MIME.includes(file.type)) {
    return NextResponse.json(
      { error: "Only JPEG, PNG or WebP images are allowed" },
      { status: 400 },
    );
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      { error: "Image must be 4 MB or smaller" },
      { status: 400 },
    );
  }

  try {
    const input = Buffer.from(await file.arrayBuffer());
    const webp = await sharp(input)
      .rotate()
      .resize(1200, 1600, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();

    const url = await uploadImageBuffer(webp, "products");
    return NextResponse.json({ url }, { status: 201 });
  } catch (err) {
    console.error("[admin/upload] failed", err);
    return NextResponse.json({ error: "Could not upload image" }, { status: 500 });
  }
}
