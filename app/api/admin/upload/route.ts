import { NextResponse } from "next/server";
import sharp from "sharp";
import { InputFile } from "node-appwrite/file";

import { requireAdminApi } from "@/lib/admin/session";
import { createAdminClient, ID } from "@/lib/appwrite/server";
import { publicEnv } from "@/lib/env";
import { BUCKETS, MAX_IMAGE_BYTES } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"];

/** Build a public view URL for a stored file (mirrors client `fileUrl`). */
function fileViewUrl(bucketId: string, fileId: string): string {
  return `${publicEnv.appwriteEndpoint}/storage/buckets/${bucketId}/files/${fileId}/view?project=${publicEnv.appwriteProjectId}`;
}

/** Accept one image, convert to WebP, upload to product-images bucket. */
export async function POST(req: Request) {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
      { error: "Image must be 5 MB or smaller" },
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

    const { storage } = createAdminClient();
    const fileId = ID.unique();
    const created = await storage.createFile(
      BUCKETS.productImages,
      fileId,
      InputFile.fromBuffer(webp, `${fileId}.webp`),
    );

    return NextResponse.json({ url: fileViewUrl(BUCKETS.productImages, created.$id) }, { status: 201 });
  } catch (err) {
    console.error("[admin/upload] failed", err);
    return NextResponse.json({ error: "Could not upload image" }, { status: 500 });
  }
}
