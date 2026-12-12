import { cache } from "react";
import { getDevMode } from "../dev-mode";
import { getCurrentUser } from "../data";
import { isMockOnly } from "../site-mode";
import { NOTES_PUBLIC } from "./config";
import { notesDb } from "./db";

const currentUser = cache(getCurrentUser);
export async function canUseNotes(readUser = currentUser) {
  if (isMockOnly()) return false;
  return NOTES_PUBLIC ? !!(await readUser()) : getDevMode();
}

export async function withNotes<T>(run: (db: D1Database, user: string) => Promise<T>) {
  // Server Action 不一定在 RSC 的 cache 範圍內，同一次權限檢查與讀寫共用身分
  let request: ReturnType<typeof getCurrentUser> | undefined;
  const readUser = () => (request ??= currentUser());
  if (!(await canUseNotes(readUser))) return { ok: false, reason: "not_allowed" } as const;
  const user = await readUser();
  if (!user) return { ok: false, reason: "not_logged_in" } as const;
  return run(notesDb(), user.id);
}
