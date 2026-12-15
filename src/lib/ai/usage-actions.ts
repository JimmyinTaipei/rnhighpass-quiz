"use server";

import { withNotesAccount } from "../notes/access";
import { DEFAULT_BUDGET } from "./config";
import { MAX_MICRO, month, validBudget, type Change, type Usage } from "./usage";

const validMode = (mode: string) => mode === "fast" || mode === "careful";
const validCount = (n: number) => Number.isSafeInteger(n) && n >= 0;

function valid(change: Change) {
  if (change?.kind === "budget") return validBudget(change.budget);
  if (change?.kind === "mode") return validMode(change.mode);
  if (!change || typeof change.id !== "string" || !/^[a-f0-9-]{36}$/.test(change.id)) return false;
  if (change.kind === "add")
    return validMode(change.mode) && validCount(change.micro) && change.micro <= MAX_MICRO;
  if (change.kind !== "import") return false;
  const d = change.data;
  return d && typeof d.month === "string" && /^\d{4}-\d{2}$/.test(d.month) &&
    validMode(d.mode) && validBudget(d.budget) &&
    validCount(d.fast) && validCount(d.careful) && d.fast + d.careful <= 100_000 &&
    validCount(d.micro) && d.micro <= MAX_MICRO * (d.fast + d.careful) &&
    [0, 80, 100].includes(d.notified);
}

function read(db: D1Database, user: string, current: string) {
  return db.prepare(`
    SELECT ? AS month, COALESCE(p.mode, 'fast') AS mode, COALESCE(p.budget, ?) AS budget,
      COALESCE(u.fast, 0) AS fast, COALESCE(u.careful, 0) AS careful,
      COALESCE(u.micro, 0) AS micro, COALESCE(u.notified, 0) AS notified
    FROM (SELECT ? AS uid) a LEFT JOIN ai_prefs p ON p.user_id = a.uid
    LEFT JOIN ai_usage u ON u.user_id = a.uid AND u.month = ?
  `).bind(current, DEFAULT_BUDGET, user, current);
}

function increment(db: D1Database, user: string, current: string, now: number,
  id: string, fast: number, careful: number, micro: number, notified: number) {
  // 每筆 UUID 加分隔符共 37 字元。只留最近 128 筆，避免回應遺失或分頁重送時重複累計。
  return db.prepare(`
    INSERT INTO ai_usage(user_id, month, fast, careful, micro, notified, receipts, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, month) DO UPDATE SET
      fast = fast + excluded.fast, careful = careful + excluded.careful,
      micro = micro + excluded.micro, notified = max(notified, excluded.notified),
      receipts = substr(receipts || excluded.receipts, -37 * 128), updated_at = excluded.updated_at
    WHERE instr(receipts, excluded.receipts) = 0
    RETURNING month, fast, careful, micro, notified,
      COALESCE((SELECT mode FROM ai_prefs WHERE user_id = ?), 'fast') AS mode,
      COALESCE((SELECT budget FROM ai_prefs WHERE user_id = ?), ?) AS budget
  `).bind(user, current, fast, careful, micro, notified, id + ",", now, user, user, DEFAULT_BUDGET);
}

async function apply(db: D1Database, user: string, change?: Change) {
  const now = Date.now();
  const current = month(now);
  const query = read(db, user, current);
  if (!change) return query.first<Usage>();
  if (change.kind === "add") {
    // 已在上個月成功、回應卻遺失的增量，跨月補送時也不能再加一次。
    if (change.retry && await db.prepare(`
      SELECT 1 FROM ai_usage WHERE user_id = ? AND month < ? AND instr(receipts, ?) > 0 LIMIT 1
    `).bind(user, current, change.id + ",").first()) return query.first<Usage>();
    const row = await increment(db, user, current, now, change.id,
      Number(change.mode === "fast"), Number(change.mode === "careful"), change.micro, 0).first<Usage>();
    return row ?? query.first<Usage>(); // 已成功的重送
  }

  // 只更新使用者改動的欄位。搬移與設定同一交易，其他裝置已有設定時不覆蓋。
  const legacy = change.kind === "import" ? change.data : null;
  const mode = change.kind === "mode" ? change.mode : legacy?.mode ?? "fast";
  const budget = change.kind === "budget" ? change.budget : legacy?.budget ?? DEFAULT_BUDGET;
  const conflict = {
    import: "NOTHING",
    mode: "UPDATE SET mode = excluded.mode, updated_at = excluded.updated_at",
    budget: "UPDATE SET budget = excluded.budget, updated_at = excluded.updated_at",
  }[change.kind];
  const batch = [db.prepare(`
    INSERT INTO ai_prefs(user_id, mode, budget, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id) DO ${conflict}
  `).bind(user, mode, budget, now)];
  if (change.kind === "import" && legacy?.month === current && legacy.fast + legacy.careful > 0)
    batch.push(increment(db, user, current, now, change.id, legacy.fast, legacy.careful, legacy.micro, legacy.notified));
  const results = await db.batch<Usage>([...batch, query]);
  if (results.some(r => !r.success)) throw Error("ai_usage");
  return results.at(-1)?.results[0];
}

export async function syncAiUsage(expectedUserId: string, change?: Change) {
  const invalid = { ok: false, reason: "invalid" } as const;
  if (change !== undefined && !valid(change)) return invalid;
  try {
    return await withNotesAccount(async (db, user, rights) => {
      if (!rights.canUseAnyAi) return { ok: false, reason: "not_allowed" } as const;
      const data = await apply(db, user, change);
      if (!data) throw Error("ai_usage");
      const warnings: number[] = [];
      for (const p of [80, 100]) {
        if (data.notified >= p || data.micro < data.budget * 10000 * p) continue;
        const claimed = await db.prepare(`
          UPDATE ai_usage SET notified = ? WHERE user_id = ? AND month = ? AND notified < ?
          AND micro >= COALESCE((SELECT budget FROM ai_prefs WHERE user_id = ?), ?) * 10000 * ?
          RETURNING notified
        `).bind(p, user, data.month, p, user, DEFAULT_BUDGET, p).first();
        if (claimed) {
          warnings.push(p);
          data.notified = p;
        }
      }
      return { ok: true, data, warnings } as const;
    }, expectedUserId ?? null);
  } catch {
    return { ok: false, reason: "unavailable" } as const;
  }
}
