"use client";

import * as React from "react";

type Stage = "email" | "otp";

interface UseOtpOptions {
  requestUrl?: string;
  verifyUrl?: string;
}

/**
 * Email-OTP login hook. Requests a code (emailed via Resend, or dev-mock), then
 * exchanges the verified code for a session cookie via the auth route.
 */
export function useOtp(
  onAuthenticated: () => void | Promise<void>,
  options?: UseOtpOptions,
) {
  const requestUrl = options?.requestUrl ?? "/api/auth/otp/request";
  const verifyUrl = options?.verifyUrl ?? "/api/auth/session";
  const [stage, setStage] = React.useState<Stage>("email");
  const [email, setEmail] = React.useState("");
  const [mock, setMock] = React.useState(false);
  const [mockCode, setMockCode] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const reset = React.useCallback(() => {
    setStage("email");
    setEmail("");
    setMock(false);
    setMockCode(null);
    setError(null);
    setLoading(false);
  }, []);

  const sendOtp = React.useCallback(async (rawEmail: string) => {
    setError(null);
    setLoading(true);
    const target = rawEmail.trim().toLowerCase();
    try {
      const res = await fetch(requestUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: target }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        mock?: boolean;
        mockCode?: string;
      };
      if (!res.ok) throw new Error(data.error ?? "Could not send the code. Try again.");
      setEmail(target);
      setMock(Boolean(data.mock));
      setMockCode(data.mockCode ?? null);
      setStage("otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the code. Try again.");
    } finally {
      setLoading(false);
    }
  }, [requestUrl]);

  const verifyOtp = React.useCallback(
    async (code: string) => {
      setError(null);
      setLoading(true);
      try {
        const res = await fetch(verifyUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, code }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error ?? "Verification failed");
        }
        // The server set the session cookie on a successful response; just refresh.
        await onAuthenticated();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Verification failed");
      } finally {
        setLoading(false);
      }
    },
    [email, onAuthenticated, verifyUrl],
  );

  return {
    stage,
    email,
    mock,
    mockCode,
    loading,
    error,
    sendOtp,
    verifyOtp,
    reset,
    setError,
  };
}
