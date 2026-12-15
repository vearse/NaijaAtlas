"use client";

import { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import {
  firstNameFromFullName,
  isValidPreferredName,
  normalizePreferredName,
} from "@/lib/auth/names";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function passwordStrength(password: string): { label: string; tone: string } | null {
  if (!password) return null;
  if (password.length < 8) {
    return {
      label: "Too short — 8 characters minimum",
      tone: "text-rose-700",
    };
  }
  const mixed =
    /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password);
  if (password.length >= 12 && mixed) {
    return { label: "Strong", tone: "text-emerald-700" };
  }
  return { label: "Good — 8 characters is enough", tone: "text-amber-800" };
}

type Tab = "signup" | "signin";

type Props = {
  open: boolean;
  initialTab?: Tab;
  onClose: () => void;
};

export default function AuthModal({ open, initialTab = "signup", onClose }: Props) {
  const router = useRouter();
  const titleId = useId();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [fullName, setFullName] = useState("");
  const [preferredName, setPreferredName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, initialTab, onClose]);

  if (!open) return null;

  const preferredHint =
    preferredName.trim() ||
    firstNameFromFullName(fullName) ||
    "First name";

  const strength = passwordStrength(password);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const mail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(mail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Enter your password.");
      return;
    }
    setBusy(true);
    try {
      if (tab === "signup") {
        const name = fullName.trim();
        if (name.length < 2) {
          setError("Enter your full name.");
          return;
        }
        const preferred = normalizePreferredName(
          preferredName.trim() || firstNameFromFullName(name)
        );
        if (!isValidPreferredName(preferred)) {
          setError(
            "Preferred name can use letters, numbers, spaces, hyphens, and apostrophes."
          );
          return;
        }
        if (password.length < 8) {
          setError("Password must be at least 8 characters.");
          return;
        }
        const { error: signError } = await authClient.signUp.email({
          email: mail,
          password,
          name,
          preferredName: preferred,
        });
        if (signError) {
          setError(signError.message || "Could not create account.");
          return;
        }
      } else {
        const { error: signError } = await authClient.signIn.email({
          email: mail,
          password,
        });
        if (signError) {
          setError(signError.message || "Invalid email or password.");
          return;
        }
      }
      onClose();
      router.refresh();
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label="Close sign in"
        className="fixed inset-0 z-[130] bg-black/45 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="pointer-events-none fixed inset-0 z-[131] flex items-center justify-center p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="pointer-events-auto w-full max-w-md rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                id={titleId}
                className="font-landing-display text-headline-sm font-bold text-text-primary"
              >
                {tab === "signup" ? "Join NaijaAtlas free" : "Welcome back"}
              </h2>
              <p className="mt-1 text-sm text-text-secondary">
                Save places, shorten map links, and climb the Learn leaderboard.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-8 w-8 items-center justify-center rounded-full text-xl text-text-muted hover:bg-primary-tint-soft"
            >
              ×
            </button>
          </div>

          <div
            className="mt-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1"
            role="tablist"
            aria-label="Account"
          >
            {(["signup", "signin"] as const).map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                className={`rounded-lg py-2 text-sm font-semibold transition-colors ${
                  tab === id
                    ? "bg-white text-primary shadow-sm"
                    : "text-text-secondary hover:text-text-primary"
                }`}
                onClick={() => {
                  setTab(id);
                  setError(null);
                }}
              >
                {id === "signup" ? "Sign up" : "Sign in"}
              </button>
            ))}
          </div>

          <form className="mt-5 space-y-3.5" onSubmit={onSubmit}>
            {tab === "signup" && (
              <>
                <label className="block">
                  <span className="text-xs font-semibold text-text-secondary">
                    Full name
                  </span>
                  <input
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-text-primary outline-none focus:border-primary-container"
                    placeholder="Adaobi Okonkwo"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-text-secondary">
                    Preferred name{" "}
                    <span className="font-normal text-text-muted">
                      (public on leaderboard)
                    </span>
                  </span>
                  <input
                    autoComplete="nickname"
                    value={preferredName}
                    onChange={(e) => setPreferredName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-text-primary outline-none focus:border-primary-container"
                    placeholder={preferredHint}
                  />
                </label>
              </>
            )}

            <label className="block">
              <span className="text-xs font-semibold text-text-secondary">
                Email
              </span>
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-text-primary outline-none focus:border-primary-container"
                placeholder="you@email.com"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-text-secondary">
                Password
              </span>
              <span className="relative mt-1 block">
                <input
                  required
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    tab === "signup" ? "new-password" : "current-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={tab === "signup" ? 8 : 1}
                  className="w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 pr-16 text-sm text-text-primary outline-none focus:border-primary-container"
                  placeholder={
                    tab === "signup" ? "At least 8 characters" : "Your password"
                  }
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-text-secondary hover:text-primary"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </span>
              {tab === "signup" && strength && (
                <span className={`mt-1 block text-xs font-semibold ${strength.tone}`}>
                  Password strength: {strength.label}
                </span>
              )}
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-primary-container py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#006d40] disabled:opacity-60"
            >
              {busy
                ? "Please wait…"
                : tab === "signup"
                  ? "Create free account"
                  : "Sign in"}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
