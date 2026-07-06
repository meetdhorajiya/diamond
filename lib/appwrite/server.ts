import "server-only";

import {
  Client,
  Account,
  Databases,
  Storage,
  Users,
  ID,
  Query,
  Permission,
  Role,
} from "node-appwrite";
import { publicEnv, serverEnv } from "@/lib/env";

/**
 * Privileged server client (API key). Used by Route Handlers for the auth
 * bridge, order creation, and admin writes. NEVER import into client code.
 */
export function createAdminClient() {
  const client = new Client()
    .setEndpoint(publicEnv.appwriteEndpoint)
    .setProject(publicEnv.appwriteProjectId)
    .setKey(serverEnv.appwriteApiKey);

  return {
    get databases() {
      return new Databases(client);
    },
    get storage() {
      return new Storage(client);
    },
    get users() {
      return new Users(client);
    },
    get account() {
      return new Account(client);
    },
  };
}

/**
 * Session-scoped server client — acts as a specific logged-in user for
 * server-side reads that must respect document permissions.
 */
export function createSessionClient(sessionSecret: string) {
  const client = new Client()
    .setEndpoint(publicEnv.appwriteEndpoint)
    .setProject(publicEnv.appwriteProjectId)
    .setSession(sessionSecret);

  return {
    get account() {
      return new Account(client);
    },
    get databases() {
      return new Databases(client);
    },
  };
}

/**
 * JWT-scoped client — identifies the current customer server-side from a
 * short-lived Appwrite JWT the browser mints via `account.createJWT()`.
 */
export function createJWTClient(jwt: string) {
  const client = new Client()
    .setEndpoint(publicEnv.appwriteEndpoint)
    .setProject(publicEnv.appwriteProjectId)
    .setJWT(jwt);

  return {
    get account() {
      return new Account(client);
    },
    get databases() {
      return new Databases(client);
    },
  };
}

/** Resolve the current customer's id from a Bearer JWT header, or null. */
export async function getUserIdFromRequest(req: Request): Promise<string | null> {
  const auth = req.headers.get("authorization") ?? "";
  const jwt = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!jwt) return null;
  try {
    const me = await createJWTClient(jwt).account.get();
    return me.$id;
  } catch {
    return null;
  }
}

export const DB_ID = publicEnv.appwriteDatabaseId;
export { ID, Query, Permission, Role };
