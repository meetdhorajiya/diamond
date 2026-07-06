"use client";

import * as React from "react";
import { Loader2, Phone, ShieldCheck } from "lucide-react";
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
import { useMockOtp } from "@/lib/env";

interface AuthModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void | Promise<void>;
}

export function AuthModal({ open, onOpenChange, onSuccess }: AuthModalProps) {
  const { refresh } = useSession();
  const [phoneInput, setPhoneInput] = React.useState("");
  const [otpInput, setOtpInput] = React.useState("");

  const handleAuthenticated = React.useCallback(async () => {
    await refresh();
    await onSuccess?.();
    onOpenChange(false);
  }, [refresh, onSuccess, onOpenChange]);

  const { stage, phone, loading, error, sendOtp, verifyOtp, reset } = useOtp(handleAuthenticated);

  React.useEffect(() => {
    if (!open) {
      reset();
      setPhoneInput("");
      setOtpInput("");
    }
  }, [open, reset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="mx-auto mb-2 flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            {stage === "phone" ? <Phone className="size-7" /> : <ShieldCheck className="size-7" />}
          </div>
          <DialogTitle className="text-center text-2xl">
            {stage === "phone" ? "Login or Sign up" : "Verify your number"}
          </DialogTitle>
          <DialogDescription className="text-center">
            {stage === "phone"
              ? "We'll send a one-time code to your mobile number."
              : `Enter the 6-digit code sent to ${phone}.`}
          </DialogDescription>
        </DialogHeader>

        {stage === "phone" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendOtp(phoneInput);
            }}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="auth-phone">Mobile number</Label>
              <div className="flex items-center gap-2">
                <span className="flex h-12 items-center rounded-lg border border-input bg-muted px-3 text-base text-muted-foreground">
                  +91
                </span>
                <Input
                  id="auth-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  placeholder="10-digit number"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  maxLength={10}
                  required
                />
              </div>
            </div>
            {error && <p className="text-base text-destructive">{error}</p>}
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading && <Loader2 className="animate-spin" />} Send code
            </Button>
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
              {useMockOtp && (
                <p className="text-sm text-muted-foreground">
                  Dev mode: use code <span className="font-semibold">000000</span>.
                </p>
              )}
            </div>
            {error && <p className="text-base text-destructive">{error}</p>}
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading && <Loader2 className="animate-spin" />} Verify & continue
            </Button>
            <button
              type="button"
              onClick={() => void sendOtp(phone)}
              className="w-full text-center text-base text-primary underline-offset-4 hover:underline"
            >
              Resend code
            </button>
          </form>
        )}

        {/* Firebase invisible reCAPTCHA anchor */}
        <div id="recaptcha-container" />
      </DialogContent>
    </Dialog>
  );
}
