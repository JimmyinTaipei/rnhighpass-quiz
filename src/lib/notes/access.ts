import { cache } from "react";
import { getDevMode } from "../dev-mode";
import { getCurrentUser } from "../data";
import { isMockOnly } from "../site-mode";
import { NOTES_PUBLIC } from "./config";
import { notesDb } from "./db";

const currentUser = cache(getCurrentUser);
export async function canUseNotes() {
  if (isMockOnly()) return false;
  return NOTES_PUBLIC ? !!(await currentUser()) : getDevMode();
}

export async function withNotes<T>(run: (db: D1Database, user: string) => Promise<T>) {
  if (!await canUseNotes()) return { ok:false, reason:"not_allowed" } as const;
  const user = await currentUser();
  if (!user) return { ok:false, reason:"not_logged_in" } as const;
  return run(notesDb(),user.id);
}
