"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Lock } from "lucide-react";

import { adminLoginSchema, type AdminLoginInput } from "@/lib/validations";
import { BRAND } from "@/lib/constants";
import { publicEnv } from "@/lib/env";
import { useOtp } from "@/features/auth/use-otp";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function AdminLoginPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [mode, setMode] = useState<"password" | "otp">(
    publicEnv.envVar === "dev" ? "otp" : "password",
  );
  const [otpEmail, setOtpEmail] = useState(
    publicEnv.envVar === "dev" ? "admin@demo.com" : "",
  );
  const [otpCode, setOtpCode] = useState("");

  const {
    stage,
    email: requestedEmail,
    mock,
    mockCode,
    loading: otpLoading,
    error: otpError,
    sendOtp,
    verifyOtp,
    reset: resetOtp,
  } = useOtp(
    async () => {
      toast.success("Welcome back!");
      router.push("/admin");
      router.refresh();
    },
    {
      requestUrl: "/api/admin/auth/otp/request",
      verifyUrl: "/api/admin/auth/otp/verify",
    },
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AdminLoginInput>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: AdminLoginInput) {
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(data.error ?? "Login failed. Please try again.");
        return;
      }
      toast.success("Welcome back!");
      router.push("/admin");
      router.refresh();
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Lock className="size-6" aria-hidden="true" />
          </div>
          <CardTitle className="text-2xl">{BRAND.name} Admin</CardTitle>
          <CardDescription className="text-base">
            Sign in to the management console
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {mode === "otp" ? (
            stage === "email" ? (
              <form
                key="otp-email-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendOtp(otpEmail);
                }}
                className="space-y-4"
              >
                <div className="space-y-2">
                  <Label htmlFor="admin-otp-email">Email</Label>
                  <Input
                    id="admin-otp-email"
                    type="email"
                    autoComplete="username"
                    placeholder="admin@demo.com"
                    value={otpEmail}
                    onChange={(e) => setOtpEmail(e.target.value)}
                    required
                  />
                </div>
                {otpError && <p className="text-sm text-destructive">{otpError}</p>}
                <Button type="submit" size="lg" className="w-full" disabled={otpLoading}>
                  {otpLoading && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
                  {otpLoading ? "Sending code…" : "Send OTP code"}
                </Button>
              </form>
            ) : (
              <form
                key="otp-code-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void verifyOtp(otpCode);
                }}
                className="space-y-4"
              >
                <div className="space-y-2">
                  <Label htmlFor="admin-otp-code">One-time code for {requestedEmail}</Label>
                  <Input
                    id="admin-otp-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="6-digit code"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    maxLength={6}
                    className="text-center text-2xl tracking-[0.5em]"
                    required
                  />
                  {mock && (
                    <p className="text-sm text-muted-foreground">
                      Dev mode: use code{" "}
                      <span className="font-semibold">{mockCode ?? "654321"}</span>.
                    </p>
                  )}
                </div>
                {otpError && <p className="text-sm text-destructive">{otpError}</p>}
                <Button type="submit" size="lg" className="w-full" disabled={otpLoading}>
                  {otpLoading && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
                  {otpLoading ? "Verifying…" : "Verify & sign in"}
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    resetOtp();
                    setOtpCode("");
                  }}
                  className="w-full text-center text-sm text-primary underline-offset-4 hover:underline"
                >
                  Change email
                </button>
              </form>
            )
          ) : (
            <form
              key="password-form"
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="space-y-5"
            >
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  autoFocus
                  placeholder="admin@demo.com"
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  {...register("email")}
                />
                {errors.email && (
                  <p id="email-error" className="text-sm text-destructive">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? "password-error" : undefined}
                  {...register("password")}
                />
                {errors.password && (
                  <p id="password-error" className="text-sm text-destructive">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
                {submitting ? "Signing in…" : "Sign in"}
              </Button>
            </form>
          )}

          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                resetOtp();
                setOtpCode("");
                setMode((prev) => (prev === "otp" ? "password" : "otp"));
              }}
              className="text-sm text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
            >
              {mode === "otp" ? "Sign in with password instead" : "Sign in with email OTP"}
            </button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
