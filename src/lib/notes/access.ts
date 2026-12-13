import { cache } from "react";
import { getDevMode } from "../dev-mode";
import { getCurrentUser } from "../data";
import { isMockOnly } from "../site-mode";
import type { NoteScope } from "./config";
import { permissions } from "./permissions";
import { notesDb } from "./db";

const currentUser = cache(getCurrentUser);

// 使用伺服器認證的身分。getDevMode 本身會驗證管理員，不能只靠 cookie。
const access = cache(async () => {
  if (isMockOnly()) return null;
  const dev = await getDevMode();
  if (!dev && !permissions().anyNotesPublic) return null;
  const user = await currentUser();
  if (!user) return null;
  return { user, rights: permissions({ userId: user.id, admin: dev, devMode: dev }) };
});

export async function canUseNotesScope(scope: NoteScope) {
  return (await access())?.rights.canUseNotesScope(scope) ?? false;
}

export async function canUseAnyNotes() {
  return (await access())?.rights.canUseAnyNotes ?? false;
}

export async function withNotes<T>(
  scope: NoteScope | "any",
  run: (db: D1Database, user: string) => Promise<T>,
  requireAi = false,
) {
  const session = await access();
  if (
    !session ||
    !(scope === "any" ? session.rights.canUseAnyNotes : session.rights.canUseNotesScope(scope)) ||
    (requireAi && (scope !== "question" || !session.rights.canUseAiScope(scope)))
  ) return { ok: false, reason: "not_allowed" } as const;
  return run(notesDb(), session.user.id);
}
