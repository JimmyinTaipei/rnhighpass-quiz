import { safeNextPath } from "@/lib/routes";
import type { NoteType } from "@/lib/notes/sources";

const key = "note-login-return";
const ttl = 15 * 60_000;

export function noteLoginPath(type: NoteType, id: string) {
  const { pathname, search, hash } = window.location;
  if (type !== "kb" && type !== "question") return safeNextPath(pathname + search + hash);
  const path = type === "kb" && pathname.startsWith("/k/")
    ? "/learn/" + pathname.slice(3) : pathname;
  const anchor = type === "question"
    ? "q-" + id
    : pathname.startsWith("/chapters/")
      ? hash.slice(1)
      : id.split("#")[1];
  const target = new URL(path + (path === pathname ? search : ""), location.origin);
  target.hash = anchor ? encodeURIComponent(anchor) : hash;
  const next = safeNextPath(target.pathname + target.search + target.hash);
  try {
    sessionStorage.setItem(key, JSON.stringify({ type, id, path, hash: target.hash, at: Date.now() }));
  } catch { /* 無儲存空間時仍回原文 */ }
  return next;
}

// 呼叫者只接受目前本人可用、且已掛載的題卡或本篇目錄中的段落。
export function takeNoteReturn(type: "kb" | "question", accepts: (id: string) => boolean) {
  try {
    const entry = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (!entry) return;
    const age = Date.now() - entry.at;
    if (!Number.isFinite(age) || age < 0 || age > ttl) {
      sessionStorage.removeItem(key);
      return;
    }
    if (entry.type !== type || entry.path !== location.pathname || entry.hash !== location.hash ||
        typeof entry.id !== "string" || !accepts(entry.id)) return;
    sessionStorage.removeItem(key);
    return entry.id as string;
  } catch { /* 停用儲存時只定位原文 */ }
}
