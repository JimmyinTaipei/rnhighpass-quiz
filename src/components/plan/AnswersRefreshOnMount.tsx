"use client";

import { useLayoutEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { watchAnswerReturn, type AnswerListPath } from "@/lib/answer-return";
import { SkeletonCard } from "@/components/ui/Skeleton";
import {
  ANSWERS_SAVED_EVENT,
  markAnswersSeen,
  pendingAnswersAt,
  subscribeCrossTabAnswersDirty,
} from "@/lib/answer-refresh";

/** 只在離開後有本分頁確認的新作答時更新，不訂閱一般標記或跨分頁事件。 */
export function AnswerReturnRefresh({ path, owner, children }: {
  path: AnswerListPath;
  owner: string;
  children?: ReactNode;
}) {
  const router = useRouter();
  const [waiting, setWaiting] = useState(false);
  const [pending, startTransition] = useTransition();
  const [refreshed, setRefreshed] = useState(0);
  const maskProgress = Boolean(children);

  useLayoutEffect(() => watchAnswerReturn(path, owner, claim => {
    // history.back() 恢復舊樹時先遮住快取數字，不在路由掛載的 layout effect 中搶跑刷新。
    queueMicrotask(() => {
      if (!claim()) return;
      const at = pendingAnswersAt(path);
      startTransition(() => {
        router.refresh();
        setRefreshed(at);
      });
    });
  }, maskProgress ? setWaiting : undefined), [path, owner, router, maskProgress]);

  useLayoutEffect(() => {
    if (!pending && refreshed) markAnswersSeen(path, refreshed);
  }, [pending, path, refreshed]);

  if (!children) return null;
  return waiting || pending ? <SkeletonCard /> : children;
}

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
