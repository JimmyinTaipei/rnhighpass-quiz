"use client";

import { useLayoutEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { SkeletonCard } from "@/components/ui/Skeleton";
import {
  ANSWERS_SAVED_EVENT,
  markAnswersSeen,
  pendingAnswersAt,
  subscribeCrossTabAnswersDirty,
} from "@/lib/answer-refresh";

/** 刷新前遮住路由快取中的舊數字，完成後才消耗這次通知。 */
export function AnswersRefreshOnMount({
  children,
  fallback,
}: {
  children?: ReactNode;
  fallback?: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const requested = useRef(0);
  const [refreshed, setRefreshed] = useState(0);

  useLayoutEffect(() => {
    if (!pending && refreshed) markAnswersSeen(pathname, refreshed);
  }, [pending, pathname, refreshed]);

  useLayoutEffect(() => {
    const check = () => {
      if (document.visibilityState === "hidden") return;
      const at = pendingAnswersAt(pathname);
      if (at <= requested.current) return;
      requested.current = at;
      startTransition(() => {
        router.refresh();
        setRefreshed(at);
      });
    };
    check();
    const unsubscribe = subscribeCrossTabAnswersDirty(check);
    window.addEventListener(ANSWERS_SAVED_EVENT, check);
    window.addEventListener("pageshow", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      unsubscribe();
      window.removeEventListener(ANSWERS_SAVED_EVENT, check);
      window.removeEventListener("pageshow", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [pathname, router]);

  if (pending && children) return fallback ?? <SkeletonCard />;
  return children ?? null;
}
