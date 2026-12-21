import "server-only";

import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { cloudinaryEnabled, isDev, serverEnv } from "@/lib/env";

const LOCAL_UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

function configureCloudinary(): void {
  cloudinary.config({
    cloud_name: serverEnv.cloudinary.cloudName,
    api_key: serverEnv.cloudinary.apiKey,
    api_secret: serverEnv.cloudinary.apiSecret,
    secure: true,
  });
}

/**
 * Extract the Cloudinary `public_id` from a `res.cloudinary.com` delivery URL.
 * Example: https://res.cloudinary.com/<cloud>/image/upload/v123/diamond/products/abc.webp
 *       -> diamond/products/abc
 */
function extractCloudinaryPublicId(url: string): string | null {
  if (typeof url !== "string") return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== "res.cloudinary.com") return null;
    const match = parsed.pathname.match(/\/image\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-zA-Z0-9]+)?$/);
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

/**
 * Upload a WebP image buffer.
 * - When Cloudinary is configured (or in prod): uploads to Cloudinary and returns `secure_url`.
 * - In dev without Cloudinary: writes to local disk under `/public/uploads/<id>.webp`.
 */
export async function uploadImageBuffer(buffer: Buffer, folder = "products"): Promise<string> {
  const id = crypto.randomUUID();

  if (cloudinaryEnabled) {
    configureCloudinary();
    const targetFolder = `${serverEnv.cloudinary.folder}/${folder}`;
    return new Promise<string>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: targetFolder,
          public_id: id,
          resource_type: "image",
          format: "webp",
          overwrite: false,
        },
        (error, result) => {
          if (error || !result?.secure_url) {
            reject(error ?? new Error("Cloudinary upload failed"));
            return;
          }
          resolve(result.secure_url);
        },
      );
      stream.end(buffer);
    });
  }

  if (isDev) {
    await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
    const filename = `${id}.webp`;
    const targetPath = path.join(LOCAL_UPLOAD_DIR, filename);
    await fs.writeFile(targetPath, buffer);
    return `/uploads/${filename}`;
  }

  throw new Error("Cloudinary storage is not configured for production.");
}

/**
 * Best-effort deletion of stored images given their URLs.
 * Handles both local `/uploads/...` files in dev and Cloudinary URLs.
 */
export async function deleteStoredImages(urls: string[]): Promise<void> {
  if (!Array.isArray(urls) || urls.length === 0) return;

  if (cloudinaryEnabled) {
    configureCloudinary();
  }

  await Promise.allSettled(
    urls.map(async (url) => {
      if (typeof url !== "string") return;

      if (url.startsWith("/uploads/")) {
        const filename = path.basename(url);
        const filePath = path.join(LOCAL_UPLOAD_DIR, filename);
        try {
          await fs.unlink(filePath);
        } catch {
          // ignore missing local files
        }
        return;
      }

      if (cloudinaryEnabled) {
        const publicId = extractCloudinaryPublicId(url);
        if (!publicId) return;
        await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
      }
    }),
  );
}
