"use client";

import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { safeNextPath } from "@/lib/routes";

// 按下當下才讀網址，保留篩選、分頁與段落位置，僅交給站內登入回跳
export function CurrentPageLogin({ compact = false }: { compact?: boolean }) {
  return <GoogleLoginButton compact={compact} onBeforeLogin={() => {
    const { pathname, search, hash } = window.location;
    return safeNextPath(pathname + search + hash);
  }} />;
}
