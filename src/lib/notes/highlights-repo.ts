import { knowledgeIndex } from "../knowledge";
import { normalizeText, type Anchor } from "./highlights-anchor";

export type HighlightColor = "cream" | "mint" | "mist" | "blush";
export type HighlightInput = Anchor & { color: HighlightColor };
export type ArticleHighlight = HighlightInput & {
  id: string; created_at: number; updated_at: number; body_bytes: number;
};
export type MarkRef = Pick<ArticleHighlight, "slug" | "id" | "updated_at">;
const invalid = { ok: false, reason: "bad_target" } as const;
const conflict = { ok: false, reason: "conflict" } as const;
const fields = "id,slug,section_id,color,quote,prefix,suffix,start_offset,end_offset,content_hash,body_bytes,created_at,updated_at";
const quota = `COALESCE((SELECT quota_bytes FROM note_quota_overrides WHERE user_id=?),
  CAST((SELECT value FROM note_settings WHERE key='quota_bytes') AS INTEGER))`;
const used = "COALESCE((SELECT bytes FROM note_usage WHERE user_id=?),0)";

function validSlug(slug: string) {
  return typeof slug === "string" && Object.hasOwn(knowledgeIndex.articles, slug) && knowledgeIndex.articles[slug].slug === slug;
}
function validRef(ref: MarkRef) {
  return validSlug(ref?.slug) && typeof ref.id === "string" && ref.id.length === 36 && Number.isSafeInteger(ref.updated_at);
}
function validColor(color: string) {
  return ["cream", "mint", "mist", "blush"].includes(color);
}
function validText(text: string, max: number) {
  return typeof text === "string" && text.length <= max * 2 && !/[\0\uD800-\uDFFF]/u.test(text) &&
    Array.from(text).length <= max;
}

function validInput(input: HighlightInput) {
  if (!validSlug(input?.slug)) return false;
  const { slug, section_id, color, quote, prefix, suffix, content_hash, start_offset, end_offset } = input;
  if (typeof section_id !== "string" || section_id.length > 256) return false;
  const section = knowledgeIndex.sections[slug + "#" + section_id];
  return (section_id === "_intro" || (section?.slug === slug && section.id === section_id)) &&
    validColor(color) && validText(quote, 400) && !!quote && quote === normalizeText(quote) &&
    validText(prefix, 32) && validText(suffix, 32) &&
    // 32 字切片的兩端可以剛好是單一空格，不能再 trim。
    !/ {2}|[^\S ]/u.test(prefix + quote + suffix) &&
    Number.isSafeInteger(start_offset) && start_offset >= prefix.length &&
    (start_offset === prefix.length || Array.from(prefix).length === 32) &&
    Number.isSafeInteger(end_offset) && end_offset === start_offset + quote.length &&
    typeof content_hash === "string" && /^[0-9a-f]{16}$/.test(content_hash);
}

export async function readHighlights(db: D1Database, user: string, slug: string) {
  if (!validSlug(slug)) return invalid;
  const { results } = await db.prepare("SELECT " + fields + " FROM highlights WHERE user_id=? AND slug=? ORDER BY created_at,id")
    .bind(user, slug).all<ArticleHighlight>();
  return { ok: true, owner: user, marks: results } as const;
}

export async function insertHighlight(db: D1Database, user: string, input: HighlightInput) {
  if (!validInput(input)) return invalid;
  const { slug, section_id, color, quote, prefix, suffix, start_offset, end_offset, content_hash } = input;
  const id = crypto.randomUUID(), now = Date.now();
  // 僅計入實存欄位的 UTF-8 結構（不含計數器本身），不可由客戶端指定大小。
  const bytes = new TextEncoder().encode(JSON.stringify({
    id, user_id: user, slug, section_id, color, quote, prefix, suffix, start_offset, end_offset,
    content_hash, created_at: now, updated_at: now,
  })).length;
  const mark = await db.prepare(`INSERT INTO highlights(user_id,${fields})
    SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE ${used} + ? <= ${quota} RETURNING ${fields}`)
    .bind(user, id, slug, section_id, color, quote, prefix, suffix, start_offset, end_offset, content_hash,
      bytes, now, now, user, bytes, user).first<ArticleHighlight>();
  return mark ? { ok: true, mark } as const : { ok: false, reason: "quota" } as const;
}

export async function recolorHighlight(db: D1Database, user: string, ref: MarkRef, color: HighlightColor) {
  if (!validRef(ref) || !validColor(color)) return invalid;
  // 色名都是 ASCII，長度差也計入共用額度。只動本人同篇、同版本的標記。
  const mark = await db.prepare(`UPDATE highlights SET color=?, body_bytes=body_bytes+?-length(color),
    updated_at=max(?, updated_at+1) WHERE user_id=? AND slug=? AND id=? AND updated_at=?
    AND (? <= length(color) OR ${used} + ? - length(color) <= ${quota}) RETURNING ${fields}`)
    .bind(color, color.length, Date.now(), user, ref.slug, ref.id, ref.updated_at,
      color.length, user, color.length, user).first<ArticleHighlight>();
  if (mark) return { ok: true, mark } as const;
  return { ok: false, reason: "quota_or_conflict" } as const;
}

export async function removeHighlight(db: D1Database, user: string, ref: MarkRef) {
  if (!validRef(ref)) return invalid;
  // 舊段落可能已不存在，刪除只認資料庫中的本人記錄。
  const mark = await db.prepare(`DELETE FROM highlights WHERE user_id=? AND slug=? AND id=? AND updated_at=? RETURNING ${fields}`)
    .bind(user, ref.slug, ref.id, ref.updated_at).first<ArticleHighlight>();
  return mark ? { ok: true, mark } as const : conflict;
}
