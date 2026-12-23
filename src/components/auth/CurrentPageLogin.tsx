"use client";

import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { currentSectionId } from "@/lib/reader-anchor";
import { currentPageNext } from "@/lib/routes";

// 按下當下才讀網址與目前看到的段落，保留篩選與分頁，僅交給站內登入回跳
export function CurrentPageLogin({ compact = false }: { compact?: boolean }) {
  return <GoogleLoginButton compact={compact} onBeforeLogin={() => {
    // /k/ 是疊在別頁上的面板，底下那頁的段落不屬於這個網址
    const section = window.location.pathname.startsWith("/k/") ? null : currentSectionId();
    return currentPageNext(window.location, section);
  }} />;
}
