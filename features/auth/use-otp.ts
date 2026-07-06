"use client";

import * as React from "react";
import type { ConfirmationResult } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/client";
import { account } from "@/lib/appwrite/client";
import { firebaseEnabled, MOCK_OTP_CODE } from "@/lib/env";
import { toE164India } from "@/lib/utils";

type Stage = "phone" | "otp";

/**
 * Phone-OTP login hook. Uses Firebase phone auth when configured, otherwise a
 * dev-mock flow (code "000000"). On success it exchanges proof-of-phone for an
 * Appwrite session via the /api/auth/session bridge.
 */
export function useOtp(onAuthenticated: () => void | Promise<void>) {
  const [stage, setStage] = React.useState<Stage>("phone");
  const [phone, setPhone] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const confirmationRef = React.useRef<ConfirmationResult | null>(null);
  const recaptchaRef = React.useRef<{ clear: () => void } | null>(null);

  const reset = React.useCallback(() => {
    setStage("phone");
    setPhone("");
    setError(null);
    setLoading(false);
    confirmationRef.current = null;
  }, []);

  const sendOtp = React.useCallback(async (rawPhone: string) => {
    setError(null);
    setLoading(true);
    const e164 = toE164India(rawPhone);
    try {
      if (firebaseEnabled) {
        const auth = getFirebaseAuth();
        if (!auth) throw new Error("Auth unavailable");
        const { RecaptchaVerifier, signInWithPhoneNumber } = await import("firebase/auth");
        // Invisible reCAPTCHA anchored to a container rendered by the modal.
        const verifier = new RecaptchaVerifier(auth, "recaptcha-container", {
          size: "invisible",
        });
        recaptchaRef.current = verifier;
        confirmationRef.current = await signInWithPhoneNumber(auth, e164, verifier);
      }
      // In mock mode we simply advance; the code is validated server-side.
      setPhone(e164);
      setStage("otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the code. Try again.");
      recaptchaRef.current?.clear();
    } finally {
      setLoading(false);
    }
  }, []);

  const verifyOtp = React.useCallback(
    async (code: string) => {
      setError(null);
      setLoading(true);
      try {
        let body: Record<string, unknown>;
        if (firebaseEnabled) {
          if (!confirmationRef.current) throw new Error("Please request a new code");
          const cred = await confirmationRef.current.confirm(code);
          const idToken = await cred.user.getIdToken();
          body = { idToken };
        } else {
          // Dev-mock: server trusts phone only when Firebase Admin is disabled.
          if (code !== MOCK_OTP_CODE) throw new Error("Incorrect code");
          body = { phone, code };
        }

        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error ?? "Verification failed");
        }
        const { userId, secret } = (await res.json()) as { userId: string; secret: string };
        await account.createSession(userId, secret);
        await onAuthenticated();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Verification failed");
      } finally {
        setLoading(false);
      }
    },
    [phone, onAuthenticated],
  );

  return { stage, phone, loading, error, sendOtp, verifyOtp, reset, setError };
}
