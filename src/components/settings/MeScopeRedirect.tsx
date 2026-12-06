"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** 舊連結相容：/me#scope 轉到 /settings#scope */
export function MeScopeRedirect() {
  const router = useRouter();

  useEffect(() => {
    const check = () => {
      if (window.location.hash === "#scope") {
        router.replace("/settings#scope");
      }
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, [router]);

  return null;
}
