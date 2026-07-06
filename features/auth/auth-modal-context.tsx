"use client";

import * as React from "react";
import { AuthModal } from "@/features/auth/auth-modal";
import { useSession } from "@/features/auth/session-context";

interface AuthModalContextValue {
  /** Open the login modal; runs `onSuccess` after a session is established. */
  requireLogin: (onSuccess?: () => void | Promise<void>) => void;
  /** If already logged in, run immediately; otherwise prompt for login first. */
  withAuth: (action: () => void | Promise<void>) => void;
  openLogin: () => void;
}

const AuthModalContext = React.createContext<AuthModalContextValue | undefined>(undefined);

export function AuthModalProvider({ children }: { children: React.ReactNode }) {
  const { user } = useSession();
  const [open, setOpen] = React.useState(false);
  const successRef = React.useRef<(() => void | Promise<void>) | undefined>(undefined);

  const requireLogin = React.useCallback((onSuccess?: () => void | Promise<void>) => {
    successRef.current = onSuccess;
    setOpen(true);
  }, []);

  const withAuth = React.useCallback(
    (action: () => void | Promise<void>) => {
      if (user) {
        void action();
      } else {
        requireLogin(action);
      }
    },
    [user, requireLogin],
  );

  const openLogin = React.useCallback(() => requireLogin(undefined), [requireLogin]);

  const handleSuccess = React.useCallback(async () => {
    const cb = successRef.current;
    successRef.current = undefined;
    // The Zustand cart persists in localStorage, so a guest cart is retained
    // across login automatically — nothing to merge or lose here.
    await cb?.();
  }, []);

  const value = React.useMemo(
    () => ({ requireLogin, withAuth, openLogin }),
    [requireLogin, withAuth, openLogin],
  );

  return (
    <AuthModalContext.Provider value={value}>
      {children}
      <AuthModal open={open} onOpenChange={setOpen} onSuccess={handleSuccess} />
    </AuthModalContext.Provider>
  );
}

export function useAuthModal(): AuthModalContextValue {
  const ctx = React.useContext(AuthModalContext);
  if (!ctx) throw new Error("useAuthModal must be used within an AuthModalProvider");
  return ctx;
}
