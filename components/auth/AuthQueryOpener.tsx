"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useAuthUi } from "@/components/auth/AuthProvider";

/** Opens the auth modal when `?auth=signup` or `?auth=signin` is present. */
export default function AuthQueryOpener() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { openAuth } = useAuthUi();

  useEffect(() => {
    const auth = params.get("auth");
    if (auth !== "signup" && auth !== "signin") return;
    openAuth(auth);
    const next = new URLSearchParams(params.toString());
    next.delete("auth");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }, [params, openAuth, pathname, router]);

  return null;
}
