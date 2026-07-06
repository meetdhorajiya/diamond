"use client";

import { Client, Account, Databases, Storage } from "appwrite";
import { publicEnv } from "@/lib/env";

/**
 * Browser Appwrite client. Uses the user's session (cookie) for
 * permission-scoped reads/writes. Never carries an API key.
 */
const client = new Client()
  .setEndpoint(publicEnv.appwriteEndpoint)
  .setProject(publicEnv.appwriteProjectId);

export const account = new Account(client);
export const databases = new Databases(client);
export const storage = new Storage(client);
export const DB_ID = publicEnv.appwriteDatabaseId;

/** Build a public preview/view URL for a stored file. */
export function fileUrl(bucketId: string, fileId: string): string {
  return `${publicEnv.appwriteEndpoint}/storage/buckets/${bucketId}/files/${fileId}/view?project=${publicEnv.appwriteProjectId}`;
}

export { client };
