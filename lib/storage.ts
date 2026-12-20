import "server-only";

import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { isDev, publicEnv, s3StorageEnabled, serverEnv } from "@/lib/env";

const LOCAL_UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

function getS3Client(): S3Client {
  return new S3Client({
    region: serverEnv.aws.region,
    ...(serverEnv.aws.accessKeyId && serverEnv.aws.secretAccessKey
      ? {
          credentials: {
            accessKeyId: serverEnv.aws.accessKeyId,
            secretAccessKey: serverEnv.aws.secretAccessKey,
          },
        }
      : {}),
  });
}

function s3PublicUrlForKey(key: string): string {
  if (publicEnv.s3PublicUrl) {
    return `${publicEnv.s3PublicUrl.replace(/\/$/, "")}/${key}`;
  }
  return `https://${serverEnv.aws.bucket}.s3.${serverEnv.aws.region}.amazonaws.com/${key}`;
}

function extractS3Key(url: string): string | null {
  if (typeof url !== "string") return null;
  if (publicEnv.s3PublicUrl && url.startsWith(publicEnv.s3PublicUrl)) {
    return url.slice(publicEnv.s3PublicUrl.replace(/\/$/, "").length + 1);
  }
  const s3Match = url.match(/^https?:\/\/[^/]+\.s3\.[^/]+\.amazonaws\.com\/(.+)$/);
  return s3Match ? s3Match[1] : null;
}

/**
 * Upload a WebP image buffer.
 * - dev (ENV_VAR=dev): writes to local disk under public/uploads/<id>.webp
 * - prod (ENV_VAR=prod): uploads to AWS S3 bucket configured for AWS Amplify
 */
export async function uploadImageBuffer(buffer: Buffer, folder = "products"): Promise<string> {
  const id = crypto.randomUUID();
  const filename = `${id}.webp`;

  if (isDev) {
    await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
    const targetPath = path.join(LOCAL_UPLOAD_DIR, filename);
    await fs.writeFile(targetPath, buffer);
    return `/uploads/${filename}`;
  }

  if (!s3StorageEnabled) {
    throw new Error("AWS S3 storage is not configured for production.");
  }

  const key = `${folder}/${filename}`;
  const client = getS3Client();
  await client.send(
    new PutObjectCommand({
      Bucket: serverEnv.aws.bucket,
      Key: key,
      Body: buffer,
      ContentType: "image/webp",
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );

  return s3PublicUrlForKey(key);
}

/**
 * Best-effort deletion of stored images given their URLs.
 * Handles both local `/uploads/...` files in dev and AWS S3 URLs in prod.
 */
export async function deleteStoredImages(urls: string[]): Promise<void> {
  if (!Array.isArray(urls) || urls.length === 0) return;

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

      if (s3StorageEnabled) {
        const key = extractS3Key(url);
        if (!key) return;
        try {
          const client = getS3Client();
          await client.send(
            new DeleteObjectCommand({
              Bucket: serverEnv.aws.bucket,
              Key: key,
            }),
          );
        } catch (err) {
          console.error("[storage] could not delete S3 object", key, err);
        }
      }
    }),
  );
}
