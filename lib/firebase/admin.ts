import "server-only";

import { initializeApp, getApps, getApp, cert, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { serverEnv, firebaseAdminEnabled } from "@/lib/env";

let adminApp: App | null = null;

function getAdminApp(): App | null {
  if (!firebaseAdminEnabled) return null;
  if (adminApp) return adminApp;
  adminApp = getApps().length
    ? getApp()
    : initializeApp({
        credential: cert({
          projectId: serverEnv.firebaseAdmin.projectId,
          clientEmail: serverEnv.firebaseAdmin.clientEmail,
          privateKey: serverEnv.firebaseAdmin.privateKey,
        }),
      });
  return adminApp;
}

/**
 * Verify a Firebase ID token and return the phone number it proves ownership of.
 * Returns null when Firebase Admin is not configured (caller falls back to mock).
 */
export async function verifyFirebaseIdToken(
  idToken: string,
): Promise<{ uid: string; phone: string } | null> {
  const app = getAdminApp();
  if (!app) return null;
  const decoded = await getAuth(app).verifyIdToken(idToken);
  if (!decoded.phone_number) {
    throw new Error("Firebase token has no phone number");
  }
  return { uid: decoded.uid, phone: decoded.phone_number };
}
