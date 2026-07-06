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

export const DB_ID = publicEnv.appwriteDatabaseId;
export { ID, Query, Permission, Role };
