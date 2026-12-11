// 本機搜尋的比對規則(純函式；Web Worker 與畫面共用，也給 scripts/lib/search.test.mjs 測)。
// 2026-12-04 搜尋整合(docs/archive/specs-2026-12/search-comparison.md)：
//   正規化  NFKC＋小寫：全半形、大小寫視為相同(第 4 項)
//   多關鍵字 空白分開＝同時含有(AND)(第 3 項)
//   題目排序 題號 → 題幹 → 選項 → 詳解，同一級新梯次在前(第 5 項)

export const norm = (s: string) => s.normalize("NFKC").toLowerCase();

/** 關鍵字：正規化後依空白切開，去掉重複 */
export function queryTerms(q: string): string[] {
  return [...new Set(norm(q).trim().split(/\s+/).filter(Boolean))];
}

/** Markdown 圖片、HTML 標籤、強調符號拿掉，只留文字 */
export function plainText(md: string): string {
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/[*_`#>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * 正規化後的位置換回原文位置。NFKC 幾乎都是一對一(全形→半形)，長度相同時直接對應；
 * 少數會變長或變短的字(㎎ → mg)才逐字對照。
 */
function normWithMap(raw: string): { text: string; map: number[] | null } {
  const text = norm(raw);
  if (text.length === raw.length) return { text, map: null };
  let out = "";
  const map: number[] = [];
  for (let i = 0; i < raw.length; ) {
    const cp = raw.codePointAt(i)!;
    const ch = String.fromCodePoint(cp);
    const n = norm(ch);
    for (let j = 0; j < n.length; j++) map.push(i);
    out += n;
    i += ch.length;
  }
  map.push(raw.length);
  return { text: out, map };
}

/** 原文裡每個關鍵字出現的區間(合併重疊)，給反白用 */
export function matchRanges(raw: string, terms: string[]): [number, number][] {
  if (!terms.length || !raw) return [];
  const { text, map } = normWithMap(raw);
  const toRaw = (i: number) => (map ? map[i] : i);
  const ranges: [number, number][] = [];
  for (const term of terms) {
    for (let at = text.indexOf(term); at >= 0; at = text.indexOf(term, at + term.length)) {
      ranges.push([toRaw(at), toRaw(at + term.length)]);
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([...r]);
  }
  return merged;
}

/** 依區間切成一般字／反白字 */
export function highlightSegments(text: string, terms: string[]): { text: string; match: boolean }[] {
  const parts: { text: string; match: boolean }[] = [];
  let cursor = 0;
  for (const [a, b] of matchRanges(text, terms)) {
    if (a > cursor) parts.push({ text: text.slice(cursor, a), match: false });
    parts.push({ text: text.slice(a, b), match: true });
    cursor = b;
  }
  if (cursor < text.length || !parts.length) parts.push({ text: text.slice(cursor), match: false });
  return parts;
}

/** 從第一個命中的關鍵字前後各取一段；都沒命中就取開頭 */
export function snippetAround(raw: string, terms: string[], before = 30, after = 60): string {
  const first = matchRanges(raw, terms)[0];
  if (!first) return raw.length > before + after ? `${raw.slice(0, before + after)}…` : raw;
  const from = Math.max(0, first[0] - before);
  const to = Math.min(raw.length, first[1] + after);
  return `${from > 0 ? "…" : ""}${raw.slice(from, to)}${to < raw.length ? "…" : ""}`;
}

export const containsAll = (text: string, terms: string[]) => terms.every((t) => text.includes(t));

// ── 題目 ─────────────────────────────────────────────

/** 匯出的一列(database/scripts/export_search_index.py) */
export type QuestionRow = [
  id: string, source: string, chapterId: number, sitting: number,
  stem: string, a: string, b: string, c: string, d: string, answer: string,
  keyPoint: string, correct: string, wrong: string, extra: string, explanation: string,
];

export type QuestionWhere = "題號" | "題幹" | "選項" | "詳解";
export const QUESTION_RANK: Record<QuestionWhere, number> = { 題號: 0, 題幹: 1, 選項: 2, 詳解: 3 };

/** 考古題可細選的搜尋欄位 */
export type QuestionSearchField = "stem" | "options" | "explain";
export const ALL_QUESTION_FIELDS: readonly QuestionSearchField[] = ["stem", "options", "explain"];

export interface QuestionDoc {
  row: QuestionRow;
  head: string;
  stem: string;
  options: string;
  explain: string;
  /** 純文字(顯示片段用) */
  raw: { stem: string; options: string[]; explain: string };
}

export function questionDoc(row: QuestionRow): QuestionDoc {
  const stem = plainText(row[4]);
  const options = [row[5], row[6], row[7], row[8]].map(plainText);
  const explain = plainText(row[14] || [row[10], row[11], row[12], row[13]].filter(Boolean).join(" "));
  return {
    row,
    head: norm(`${row[0]} ${row[1]}`),
    stem: norm(stem),
    options: norm(options.join("\n")),
    explain: norm(explain),
    raw: { stem, options, explain },
  };
}

export interface QuestionMatch {
  where: QuestionWhere;
  /** 選項命中時是哪一個(A–D) */
  option?: string;
  snippet: string;
}

/**
 * 題號完全符合或含所有關鍵字 → 題號；否則只在勾選的欄位（fields，預設全選）裡
 * 依序比對：題幹 → 選項 → 詳解。片段取「這一層才出現」的關鍵字所在處。
 */
export function matchQuestion(
  doc: QuestionDoc,
  terms: string[],
  refId?: string | null,
  refPrefix?: string | null,
  fields?: readonly QuestionSearchField[],
): QuestionMatch | null {
  const id = doc.row[0];
  // 題號寫法(113-1-基醫-4、113-1-基醫)只找那一題或那一卷，不做文字比對(-4 不會帶出 -40)
  if (refId || refPrefix) {
    return (refId && id === refId) || (refPrefix && doc.row[1].startsWith(refPrefix)) ? { where: "題號", snippet: snippetAround(doc.raw.stem, []) } : null;
  }
  const active = fields ?? ALL_QUESTION_FIELDS;
  if (active.length === 0) return null;

  if (containsAll(doc.head, terms)) {
    return { where: "題號", snippet: snippetAround(doc.raw.stem, []) };
  }

  const useStem = active.includes("stem");
  const useOptions = active.includes("options");
  const useExplain = active.includes("explain");

  const parts: string[] = [];
  if (useStem) {
    if (containsAll(doc.stem, terms)) return { where: "題幹", snippet: snippetAround(doc.raw.stem, terms) };
    parts.push(doc.head, doc.stem);
  }
  if (useOptions) {
    parts.push(doc.options);
    const pool = parts.join("\n");
    if (containsAll(pool, terms)) {
      const missing = useStem
        ? terms.filter((t) => !doc.stem.includes(t) && !doc.head.includes(t))
        : terms;
      const index = doc.raw.options.findIndex((o) => missing.some((t) => norm(o).includes(t)));
      const option = index >= 0 ? "ABCD"[index] : undefined;
      return { where: "選項", option, snippet: index >= 0 ? `（${option}）${snippetAround(doc.raw.options[index], terms)}` : snippetAround(doc.raw.stem, terms) };
    }
  }
  if (useExplain) {
    parts.push(doc.explain);
    if (containsAll(parts.join("\n"), terms)) {
      return { where: "詳解", snippet: snippetAround(doc.raw.explain, terms.filter((t) => doc.explain.includes(t))) };
    }
  }
  return null;
}

/** 同一級：新梯次在前，同梯次依題號 */
export function compareQuestionHits(a: { rank: number; sitting: number; id: string }, b: { rank: number; sitting: number; id: string }): number {
  return a.rank - b.rank || b.sitting - a.sitting || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

// ── 知識庫 ───────────────────────────────────────────

/** public/knowledge-data/search.json 的一筆 */
export interface KnowledgeEntry {
  tableId?: string;
  k: string;
  t: string;
  s: string;
  c: string;
  d: string;
  n?: string;
  b: string;
}

export interface KnowledgeDoc {
  entry: KnowledgeEntry;
  isArticle: boolean;
  /** 不含文章名前綴的標題(知識庫表格的標題前面接了文章名) */
  ownTitle: string;
  title: string;
  /** 文章：副標與別名；段落：麵包屑 */
  sub: string;
  body: string;
  rawBody: string;
}

export function knowledgeDoc(entry: KnowledgeEntry): KnowledgeDoc {
  const ownTitle = entry.tableId && entry.t.startsWith(`${entry.s}｜`) ? entry.t.slice(entry.s.length + 1) : entry.t;
  return {
    entry,
    isArticle: !entry.k.includes("#"),
    ownTitle,
    title: norm(ownTitle),
    sub: norm(entry.s),
    body: norm(entry.b),
    rawBody: entry.b,
  };
}

export type KnowledgeWhere = "篇名" | "標題" | "別名" | "內文";

/** 知識庫可細選的搜尋欄位 */
export type KnowledgeSearchField = "title" | "alias" | "body";
export const ALL_KNOWLEDGE_FIELDS: readonly KnowledgeSearchField[] = ["title", "alias", "body"];

/**
 * 排序：篇名完全符合 → 篇名含所有關鍵字 → 別名 → 段落標題 → 內文。
 * 段落的麵包屑(上層標題)只是位置，不算命中。
 * fields 省略時預設全部欄位；指定時僅在勾選的欄位內比對。
 */
export function matchKnowledge(
  doc: KnowledgeDoc,
  terms: string[],
  fields?: readonly KnowledgeSearchField[],
): { rank: number; where: KnowledgeWhere; snippet: string | null } | null {
  const active = fields ?? ALL_KNOWLEDGE_FIELDS;
  if (active.length === 0) return null;

  const useTitle = active.includes("title");
  const useAlias = active.includes("alias");
  const useBody = active.includes("body");
  const phrase = terms.join(" ");

  if (doc.isArticle) {
    if (useTitle) {
      if (doc.title === phrase) return { rank: 0, where: "篇名", snippet: null };
      if (containsAll(doc.title, terms)) return { rank: 1, where: "篇名", snippet: null };
    }
    if (useAlias) {
      const aliasPool = useTitle ? `${doc.title} ${doc.sub}` : doc.sub;
      if (containsAll(aliasPool, terms)) return { rank: 2, where: "別名", snippet: snippetAround(doc.entry.s, terms) };
    }
  } else if (useTitle) {
    if (doc.title === phrase) return { rank: 3, where: "標題", snippet: null };
    if (containsAll(doc.title, terms)) return { rank: 4, where: "標題", snippet: doc.body ? snippetAround(doc.rawBody, terms) : null };
  }
  if (useBody) {
    const bodyPool = useTitle ? `${doc.title}\n${doc.body}` : doc.body;
    if (containsAll(bodyPool, terms)) {
      return { rank: 5, where: "內文", snippet: snippetAround(doc.rawBody, terms.filter((t) => doc.body.includes(t))) };
    }
  }
  return null;
}

// ── 比較表 ─────────────────────────────────

export type TableRow = [id: string, title: string, subjectId: string, chapterIds: number[], reason: string, headers: string, cells: string];

/** 表格可細選的搜尋欄位（標題、內容） */
export type TableSearchField = "title" | "content";
export const ALL_TABLE_FIELDS: readonly TableSearchField[] = ["title", "content"];

/** 表格欄位 → 知識庫表格（k 帶 # 的段落型文件）用的知識庫欄位；兩項都勾＝不限制 */
export function knowledgeFieldsForTable(fields?: readonly TableSearchField[]): KnowledgeSearchField[] | undefined {
  if (!fields || ALL_TABLE_FIELDS.every((f) => fields.includes(f))) return undefined;
  return fields.map((f) => (f === "title" ? "title" : "body"));
}

/**
 * 標題含所有關鍵字排前面，其次是內容。
 * fields 省略＝標題＋內容；只勾標題＝只比對標題；只勾內容＝只比對內容（標題不算）
 */
export function matchTitled(title: string, body: string, rawBody: string, terms: string[], fields?: readonly TableSearchField[]): { rank: number; where: "標題" | "內容"; snippet: string | null } | null {
  const active = fields ?? ALL_TABLE_FIELDS;
  const useTitle = active.includes("title");
  const useContent = active.includes("content");
  if (useTitle && containsAll(title, terms)) return { rank: 0, where: "標題", snippet: useContent && body && terms.some((t) => body.includes(t)) ? snippetAround(rawBody, terms) : null };
  if (useContent && containsAll(useTitle ? `${title}\n${body}` : body, terms)) return { rank: 1, where: "內容", snippet: snippetAround(rawBody, terms.filter((t) => body.includes(t))) };
  return null;
}
