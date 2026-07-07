import "server-only";

import { Client, Storage, ID } from "node-appwrite";
import { appwriteStorageEnabled, publicEnv, serverEnv } from "@/lib/env";

/**
 * Appwrite is used ONLY for image Storage now (the database moved to MongoDB and
 * auth moved into Next.js). This is the privileged Storage client used by the
 * admin image-upload route.
 */
export function createStorageClient() {
  const client = new Client()
    .setEndpoint(publicEnv.appwriteEndpoint)
    .setProject(publicEnv.appwriteProjectId)
    .setKey(serverEnv.appwriteApiKey);

  return { storage: new Storage(client) };
}

/** Public view URL for a stored file. */
export function fileUrl(bucketId: string, fileId: string): string {
  return `${publicEnv.appwriteEndpoint}/storage/buckets/${bucketId}/files/${fileId}/view?project=${publicEnv.appwriteProjectId}`;
}

/**
 * Reverse of fileUrl: pull the bucket + file id out of a stored Appwrite view
 * URL. Returns null for anything that is not an Appwrite storage URL (local
 * placeholders like "/placeholder.svg" or unrelated external URLs) so callers
 * can safely skip those.
 */
export function parseStoredFile(url: string): { bucketId: string; fileId: string } | null {
  if (typeof url !== "string") return null;
  const match = url.match(/\/storage\/buckets\/([^/]+)\/files\/([^/]+)\//);
  if (!match) return null;
  const [, bucketId, fileId] = match;
  if (!bucketId || !fileId) return null;
  return { bucketId, fileId };
}

/**
 * Best-effort deletion of stored images given their view URLs. Resilient by
 * design: skips non-Appwrite URLs, and each delete is wrapped so a missing or
 * already-deleted file never throws to the caller. Storage must be configured;
 * otherwise this is a no-op.
 */
export async function deleteStoredImages(urls: string[]): Promise<void> {
  if (!appwriteStorageEnabled) return;

  const targets = urls
    .map(parseStoredFile)
    .filter((t): t is { bucketId: string; fileId: string } => t !== null);
  if (targets.length === 0) return;

  const { storage } = createStorageClient();
  await Promise.allSettled(
    targets.map(async ({ bucketId, fileId }) => {
      try {
        await storage.deleteFile(bucketId, fileId);
      } catch (err) {
        console.error("[admin/product-delete] could not delete image", bucketId, fileId, err);
      }
    }),
  );
}

export { ID };
