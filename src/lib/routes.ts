// 路由權限相關的純函式。刻意不 import 任何 server-only 模組，
// 因為 src/proxy.ts (Edge runtime) 與 Server Component 兩邊都要用。

/** 整條路徑都需要登入：刷題、錯題管理、收藏本與統計。閱讀模式維持公開。 */
export function isProtectedPath(pathname: string): boolean {
  if (pathname === "/quiz" || pathname.startsWith("/quiz/")) return true;
  if (pathname === "/mistakes" || pathname.startsWith("/mistakes/")) return true;
  if (pathname === "/favorites" || pathname.startsWith("/favorites/")) return true;
  if (pathname === "/stats" || pathname.startsWith("/stats/")) return true;
  // 章節、疾病、知識測驗可臨時作答，各頁只攔需要帳號紀錄的題池。
  return false;
}

const LEGACY_MISTAKES_TAB_TO_FAVORITES: Record<string, string> = {
  favorites: "questions",
  knowledge: "knowledge",
  tables: "tables",
};

/**
 * 舊版「我的題本」分頁網址(/mistakes?tab=favorites|knowledge|tables)轉到「收藏本」(/favorites?tab=…)。
 * 收藏題目若帶 subject 參數一併保留；非舊收藏分頁回傳 null。
 */
export function legacyMistakesRedirect(
  pathname: string,
  searchParams: { get(key: string): string | null } | Record<string, string | string[] | undefined>,
): string | null {
  if (pathname !== "/mistakes") return null;
  const get = (key: string): string | undefined => {
    if (typeof (searchParams as { get?: unknown }).get === "function") {
      return (searchParams as { get(k: string): string | null }).get(key) ?? undefined;
    }
    const v = (searchParams as Record<string, string | string[] | undefined>)[key];
    return typeof v === "string" ? v : Array.isArray(v) ? v[0] : undefined;
  };
  const rawTab = get("tab");
  if (!rawTab) return null;
  const targetTab = LEGACY_MISTAKES_TAB_TO_FAVORITES[rawTab];
  if (!targetTab) return null;
  const subject = get("subject");
  if (targetTab === "questions" && subject) {
    return `/favorites?tab=${targetTab}&subject=${encodeURIComponent(subject)}`;
  }
  return `/favorites?tab=${targetTab}`;
}

/**
 * 把外部傳進來的回跳路徑收斂成「站內相對路徑」。
 *
 * 沒有這層的話 ?next=https://evil.example 會讓登入流程變成 open redirect
 * (原本 auth/callback 是直接 `${origin}${next}` 串接)。
 */
export function safeNextPath(raw: string | null | undefined): string {
  if (!raw) return "/";
  // 必須是單斜線開頭的相對路徑；'//host' 會被瀏覽器當成 protocol-relative URL
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/";
  // 反斜線在部分瀏覽器等同斜線，一併排除
  if (raw.includes("\\")) return "/";
  // URL parsers strip tabs/newlines; reject them before they can turn /<tab>/host into //host.
  if (/[\u0000-\u001f\u007f]/.test(raw)) return "/";
  return raw;
}

/**
 * 從目前頁面登入時的回跳路徑。
 * section：null = 這一頁沒有段落，照網址原樣；空字串 = 還在第一段之前，不帶段落；
 * 其他 = 目前看到的段落 id，取代網址上可能已經過時的 #
 */
export function currentPageNext(
  { pathname, search, hash }: Pick<Location, "pathname" | "search" | "hash">,
  section: string | null,
): string {
  // 首頁的參數是登入流程自己留的（next、error），回到真正要去的那一頁
  if (pathname === "/") return safeNextPath(new URLSearchParams(search).get("next"));
  const anchor = section === null ? hash : section && `#${encodeURIComponent(section)}`;
  return safeNextPath(pathname + search + anchor);
}

/** 未登入時要導向的位置(首頁 + 記住原本想去哪) */
export function loginRedirectPath(nextPath: string): string {
  const safe = safeNextPath(nextPath);
  return safe === "/" ? "/" : `/?next=${encodeURIComponent(safe)}`;
}

/** 安全解碼動態路由參數；遇到不合法百分號編碼（URIError）回傳 null，避免拋錯導致 500。 */
export function safeDecodeURIComponent(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}
