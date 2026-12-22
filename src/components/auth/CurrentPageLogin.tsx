"use client";

import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { safeNextPath } from "@/lib/routes";

// 按下當下才讀網址，保留篩選、分頁與段落位置，僅交給站內登入回跳
export function CurrentPageLogin({ compact = false }: { compact?: boolean }) {
  return <GoogleLoginButton compact={compact} onBeforeLogin={() => {
    const { pathname, search, hash } = window.location;
    // 首頁的參數是登入流程自己留的（next、error），回到真正要去的那一頁
    if (pathname === "/") return safeNextPath(new URLSearchParams(search).get("next"));
    return safeNextPath(pathname + search + hash);
  }} />;
}
