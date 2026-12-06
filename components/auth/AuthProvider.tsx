"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import AuthModal from "@/components/auth/AuthModal";

type AuthUiContextValue = {
  openAuth: (tab?: "signup" | "signin") => void;
  closeAuth: () => void;
};

const AuthUiContext = createContext<AuthUiContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"signup" | "signin">("signup");

  const openAuth = useCallback((next: "signup" | "signin" = "signup") => {
    setTab(next);
    setOpen(true);
  }, []);

  const closeAuth = useCallback(() => setOpen(false), []);

  const value = useMemo(
    () => ({ openAuth, closeAuth }),
    [openAuth, closeAuth]
  );

  return (
    <AuthUiContext.Provider value={value}>
      {children}
      <AuthModal open={open} initialTab={tab} onClose={closeAuth} />
    </AuthUiContext.Provider>
  );
}

export function useAuthUi() {
  const ctx = useContext(AuthUiContext);
  if (!ctx) {
    throw new Error("useAuthUi must be used within AuthProvider");
  }
  return ctx;
}
