"use client";

import * as React from "react";
import { account } from "@/lib/appwrite/client";

type Stage = "email" | "otp";

/**
 * Email-OTP login hook. Requests a code (emailed via Resend, or dev-mock), then
 * exchanges the verified code for an Appwrite session via the auth bridge.
 */
export function useOtp(onAuthenticated: () => void | Promise<void>) {
  const [stage, setStage] = React.useState<Stage>("email");
  const [email, setEmail] = React.useState("");
  const [mock, setMock] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const reset = React.useCallback(() => {
    setStage("email");
    setEmail("");
    setMock(false);
    setError(null);
    setLoading(false);
  }, []);

  const sendOtp = React.useCallback(async (rawEmail: string) => {
    setError(null);
    setLoading(true);
    const target = rawEmail.trim().toLowerCase();
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: target }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; mock?: boolean };
      if (!res.ok) throw new Error(data.error ?? "Could not send the code. Try again.");
      setEmail(target);
      setMock(Boolean(data.mock));
      setStage("otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the code. Try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  const verifyOtp = React.useCallback(
    async (code: string) => {
      setError(null);
      setLoading(true);
      try {
        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, code }),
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
    [email, onAuthenticated],
  );

  return { stage, email, mock, loading, error, sendOtp, verifyOtp, reset, setError };
}
