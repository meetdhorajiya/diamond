"use client";

import * as React from "react";
import { toast } from "sonner";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { newsletterSchema } from "@/lib/validations";
import { BRAND } from "@/lib/constants";

export function Newsletter() {
  const [email, setEmail] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = newsletterSchema.safeParse({ email });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Enter a valid email");
      return;
    }
    setSubmitting(true);
    // Newsletter storage is a later integration; acknowledge the subscription now.
    setTimeout(() => {
      toast.success("Thank you for subscribing to Demo!");
      setEmail("");
      setSubmitting(false);
    }, 400);
  };

  return (
    <div className="rounded-2xl border border-border/70 bg-card px-6 py-10 text-center shadow-sm md:px-12">
      <Mail className="mx-auto mb-3 size-8 text-gold" />
      <h2 className="text-2xl font-semibold md:text-3xl">Join the {BRAND.name} Vault</h2>
      <p className="mx-auto mt-2 max-w-md text-base text-muted-foreground">
        Receive early access to newly certified GIA and IGI loose diamonds and private acquisitions.
      </p>
      <form
        onSubmit={onSubmit}
        className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row"
      >
        <Input
          type="email"
          placeholder="Your email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-label="Email address"
          required
        />
        <Button type="submit" size="lg" disabled={submitting}>
          Subscribe
        </Button>
      </form>
    </div>
  );
}
