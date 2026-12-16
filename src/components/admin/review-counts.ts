"use client";

import { useEffect, useRef, useState } from "react";
import { getReviewCounts } from "@/lib/comments/counts";

const changed = "admin:review-changed";

export function refreshReviewCounts() {
  window.dispatchEvent(new Event(changed));
}

export function useReviewCounts(owner: string | null, pathname: string) {
  const [counts, setCounts] = useState<Record<string, number | null> | null>(null);
  const last = useRef(0);
  const request = useRef(0);
  useEffect(() => {
    last.current = 0;
    request.current++;
  }, [owner]);

  useEffect(() => {
    if (!owner) return;
    async function reload() {
      last.current = Date.now();
      const seq = ++request.current;
      const result = await getReviewCounts().catch(() => null);
      if (seq === request.current) setCounts(result);
    }
    const timer = setTimeout(() => {
      if (Date.now() - last.current >= 60_000) void reload();
    }, 0);
    window.addEventListener(changed, reload);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(changed, reload);
    };
  }, [owner, pathname]);
  return owner ? counts : null;
}
