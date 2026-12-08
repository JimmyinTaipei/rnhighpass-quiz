/** 搜尋頁的網址規則(各處的搜尋框、放大鏡連結、結果頁返回都用這一套) */
export const SEARCH_QUERY_MAX_CHARS = 100;
export const SEARCH_QUERY_TOO_LONG_COPY = `搜尋最多 ${SEARCH_QUERY_MAX_CHARS} 字`;

/** 依 Unicode 字元（碼點）截斷搜尋關鍵字，並回報是否發生截斷（18c #15） */
export function clampSearchQuery(
  raw: string,
  max = SEARCH_QUERY_MAX_CHARS,
): { value: string; truncated: boolean } {
  const chars = [...raw];
  if (chars.length <= max) return { value: raw, truncated: false };
  return { value: chars.slice(0, max).join(""), truncated: true };
}

export const SEARCH_SCOPES = [
  { key: "all", label: "全部" },
  { key: "knowledge", label: "知識庫" },
  { key: "questions", label: "考古題" },
  { key: "tables", label: "表格" },
] as const;
export type SearchScope = typeof SEARCH_SCOPES[number]["key"];

export const QUESTION_SEARCH_FIELDS = ["stem", "options", "explain"] as const;
export type QuestionFieldKey = typeof QUESTION_SEARCH_FIELDS[number];

export const KNOWLEDGE_SEARCH_FIELDS = ["title", "alias", "body"] as const;
export type KnowledgeFieldKey = typeof KNOWLEDGE_SEARCH_FIELDS[number];

export const TABLE_SEARCH_FIELDS = ["title", "content"] as const;
export type TableFieldKey = typeof TABLE_SEARCH_FIELDS[number];

export function parseTableFields(raw: string | null | undefined): TableFieldKey[] {
  if (!raw) return [...TABLE_SEARCH_FIELDS];
  const valid = raw
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is TableFieldKey => (TABLE_SEARCH_FIELDS as readonly string[]).includes(s));
  const unique = TABLE_SEARCH_FIELDS.filter((k) => valid.includes(k));
  return unique.length > 0 ? unique : [...TABLE_SEARCH_FIELDS];
}

export function isAllTableFields(fields?: readonly TableFieldKey[]): boolean {
  return !fields || TABLE_SEARCH_FIELDS.every((k) => fields.includes(k));
}

export function parseQuestionFields(raw: string | null | undefined): QuestionFieldKey[] {
  if (!raw) return [...QUESTION_SEARCH_FIELDS];
  const valid = raw
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is QuestionFieldKey => (QUESTION_SEARCH_FIELDS as readonly string[]).includes(s));
  const unique = QUESTION_SEARCH_FIELDS.filter((k) => valid.includes(k));
  return unique.length > 0 ? unique : [...QUESTION_SEARCH_FIELDS];
}

export function parseKnowledgeFields(raw: string | null | undefined): KnowledgeFieldKey[] {
  if (!raw) return [...KNOWLEDGE_SEARCH_FIELDS];
  const valid = raw
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is KnowledgeFieldKey => (KNOWLEDGE_SEARCH_FIELDS as readonly string[]).includes(s));
  const unique = KNOWLEDGE_SEARCH_FIELDS.filter((k) => valid.includes(k));
  return unique.length > 0 ? unique : [...KNOWLEDGE_SEARCH_FIELDS];
}

export function isAllQuestionFields(fields?: readonly QuestionFieldKey[]): boolean {
  return !fields || QUESTION_SEARCH_FIELDS.every((k) => fields.includes(k));
}

export function isAllKnowledgeFields(fields?: readonly KnowledgeFieldKey[]): boolean {
  return !fields || KNOWLEDGE_SEARCH_FIELDS.every((k) => fields.includes(k));
}

export interface SearchState {
  q: string;
  scope: SearchScope;
  subject?: string;
  chapter?: string;
  /** 知識庫類型(disease、drug…) */
  type?: string;
  from?: string;
  to?: string;
  /** 考古題搜尋欄位（省略或全選時不寫進網址） */
  qf?: QuestionFieldKey[];
  /** 知識庫搜尋欄位（省略或全選時不寫進網址；選了科目時不寫進網址） */
  kf?: KnowledgeFieldKey[];
  /** 表格搜尋欄位（省略或全選時不寫進網址） */
  tf?: TableFieldKey[];
}

export function searchParameters(state: SearchState): URLSearchParams {
  const params = new URLSearchParams();
  const clampedQ = clampSearchQuery(state.q).value;
  if (clampedQ) params.set("q", clampedQ);
  if (state.scope !== "all") params.set("scope", state.scope);
  if (state.subject) params.set("subject", state.subject);
  if (state.subject && state.chapter) params.set("chapter", state.chapter);
  if (state.from) params.set("from", state.from);
  if (state.to) params.set("to", state.to);
  if (state.type && !state.subject) params.set("type", state.type);
  if (state.qf && state.qf.length > 0 && !isAllQuestionFields(state.qf)) {
    params.set("qf", QUESTION_SEARCH_FIELDS.filter((k) => state.qf!.includes(k)).join(","));
  }
  if (!state.subject && state.kf && state.kf.length > 0 && !isAllKnowledgeFields(state.kf)) {
    params.set("kf", KNOWLEDGE_SEARCH_FIELDS.filter((k) => state.kf!.includes(k)).join(","));
  }
  if (state.tf && state.tf.length > 0 && !isAllTableFields(state.tf)) {
    params.set("tf", TABLE_SEARCH_FIELDS.filter((k) => state.tf!.includes(k)).join(","));
  }
  return params;
}

export function searchHref(state: SearchState): string {
  const params = searchParameters(state);
  return `/search${params.size ? `?${params}` : ""}`;
}

/** Only local search URLs can be used as a result's return destination. */
export function searchReturnHref(raw: string | null | undefined): string {
  return raw && /^\/search(?:\?|$)/.test(raw) && !/[\r\n\\]/.test(raw) ? raw : "/search";
}

/** 表格頁有「返回搜尋結果」，帶上目前的搜尋網址 */
export function withSearchReturn(href: string, returnTo: string): string {
  if (!href.startsWith("/tables/")) return href;
  return `${href}${href.includes("?") ? "&" : "?"}returnTo=${encodeURIComponent(searchReturnHref(returnTo))}`;
}
