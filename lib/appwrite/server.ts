import "server-only";

import { Client, Storage, ID } from "node-appwrite";
import { publicEnv, serverEnv } from "@/lib/env";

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

export { ID };
