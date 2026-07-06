"use client";

import * as React from "react";
import { SessionProvider } from "@/features/auth/session-context";
import { AuthModalProvider } from "@/features/auth/auth-modal-context";
import { Toaster } from "@/components/ui/sonner";

/** Client provider tree wrapping the whole app. */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AuthModalProvider>
        {children}
        <Toaster />
      </AuthModalProvider>
    </SessionProvider>
  );
}
