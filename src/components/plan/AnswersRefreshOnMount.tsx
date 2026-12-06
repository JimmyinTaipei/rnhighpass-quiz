"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ANSWERS_SAVED_EVENT, checkAnswersDirty } from "@/lib/answer-refresh";

/**
 * 作答送出成功後會在 sessionStorage 寫入 answers:dirty-at 並派發 answers:saved 事件。
 * 首頁與 /plan 各自記錄 answers:seen:<pathname>，載入或收到事件時若 dirty-at > seen
 * 就呼叫 router.refresh() 一次，互不互相清掉旗標。
 */
export function AnswersRefreshOnMount() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const check = () => {
      if (checkAnswersDirty(pathname)) {
        router.refresh();
      }
    };

    check();
    window.addEventListener(ANSWERS_SAVED_EVENT, check);
    return () => window.removeEventListener(ANSWERS_SAVED_EVENT, check);
  }, [pathname, router]);

  return null;
}
