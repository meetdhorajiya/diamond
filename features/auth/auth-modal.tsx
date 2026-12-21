"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2, Mail, ShieldCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useOtp } from "@/features/auth/use-otp";
import { useSession } from "@/features/auth/session-context";
import { publicEnv } from "@/lib/env";

interface AuthModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void | Promise<void>;
}

export function AuthModal({ open, onOpenChange, onSuccess }: AuthModalProps) {
  const { refresh } = useSession();
  const [emailInput, setEmailInput] = React.useState("");
  const [otpInput, setOtpInput] = React.useState("");

  const handleAuthenticated = React.useCallback(async () => {
    await refresh();
    await onSuccess?.();
    onOpenChange(false);
  }, [refresh, onSuccess, onOpenChange]);

  const { stage, email, mock, mockCode, loading, error, sendOtp, verifyOtp, reset } =
    useOtp(handleAuthenticated);

  React.useEffect(() => {
    if (!open) {
      reset();
      setEmailInput("");
      setOtpInput("");
    }
  }, [open, reset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="mx-auto mb-2 flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            {stage === "email" ? <Mail className="size-7" /> : <ShieldCheck className="size-7" />}
          </div>
          <DialogTitle className="text-center text-2xl">
            {stage === "email" ? "Login or Sign up" : "Verify your email"}
          </DialogTitle>
          <DialogDescription className="text-center">
            {stage === "email"
              ? "We'll email you a one-time code to sign in."
              : `Enter the 6-digit code sent to ${email}.`}
          </DialogDescription>
        </DialogHeader>

        {stage === "email" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendOtp(emailInput);
            }}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="auth-email">Email address</Label>
              <Input
                id="auth-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                required
              />
            </div>
            {error && <p className="text-base text-destructive">{error}</p>}
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading && <Loader2 className="animate-spin" />} Send code
            </Button>
            {publicEnv.envVar === "dev" && (
              <div className="rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                <p className="mb-1.5 font-medium text-foreground">Dev demo account</p>
                <button
                  type="button"
                  onClick={() => setEmailInput("user@demo.com")}
                  className="rounded border border-border bg-background px-2 py-1 hover:border-primary hover:text-foreground"
                >
                  user@demo.com (OTP: 123456)
                </button>
              </div>
            )}
            <p className="text-center text-sm text-muted-foreground">
              By continuing, you agree to our{" "}
              <Link
                href="/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline-offset-4 hover:underline"
              >
                Terms
              </Link>
              ,{" "}
              <Link
                href="/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline-offset-4 hover:underline"
              >
                Privacy Policy
              </Link>
              ,{" "}
              <Link
                href="/refund-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline-offset-4 hover:underline"
              >
                Refund Policy
              </Link>
              , and{" "}
              <Link
                href="/shipping-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline-offset-4 hover:underline"
              >
                Shipping Policy
              </Link>
              .
            </p>
          </form>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void verifyOtp(otpInput);
            }}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="auth-otp">One-time code</Label>
              <Input
                id="auth-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="6-digit code"
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
                maxLength={6}
                className="text-center text-2xl tracking-[0.5em]"
                required
              />
              {mock && (
                <p className="text-sm text-muted-foreground">
                  Dev mode: use code{" "}
                  <span className="font-semibold">{mockCode ?? "000000"}</span>.
                </p>
              )}
            </div>
            {error && <p className="text-base text-destructive">{error}</p>}
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading && <Loader2 className="animate-spin" />} Verify & continue
            </Button>
            <button
              type="button"
              onClick={() => void sendOtp(email)}
              className="w-full text-center text-base text-primary underline-offset-4 hover:underline"
            >
              Resend code
            </button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
