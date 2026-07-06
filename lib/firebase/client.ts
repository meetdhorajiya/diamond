"use client";

import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { publicEnv, firebaseEnabled } from "@/lib/env";

let app: FirebaseApp | null = null;

/** Lazily initialise the Firebase client app (only when configured). */
export function getFirebaseApp(): FirebaseApp | null {
  if (!firebaseEnabled) return null;
  if (app) return app;
  app = getApps().length
    ? getApp()
    : initializeApp({
        apiKey: publicEnv.firebase.apiKey,
        authDomain: publicEnv.firebase.authDomain,
        projectId: publicEnv.firebase.projectId,
        appId: publicEnv.firebase.appId,
        messagingSenderId: publicEnv.firebase.messagingSenderId,
        storageBucket: publicEnv.firebase.storageBucket,
      });
  return app;
}

export function getFirebaseAuth(): Auth | null {
  const a = getFirebaseApp();
  return a ? getAuth(a) : null;
}
