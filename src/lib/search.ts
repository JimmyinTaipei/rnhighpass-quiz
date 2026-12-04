/** 搜尋頁的網址規則(各處的搜尋框、放大鏡連結、結果頁返回都用這一套) */
export const SEARCH_SCOPES = [
  { key: "all", label: "全部" },
  { key: "knowledge", label: "知識庫" },
  { key: "questions", label: "考古題" },
  { key: "notes", label: "章節筆記" },
  { key: "tables", label: "表格" },
] as const;
export type SearchScope = typeof SEARCH_SCOPES[number]["key"];

export interface SearchState {
  q: string;
  scope: SearchScope;
  subject?: string;
  chapter?: string;
  /** 知識庫類型(disease、drug…) */
  type?: string;
  from?: string;
  to?: string;
}

export function searchParameters(state: SearchState): URLSearchParams {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.scope !== "all") params.set("scope", state.scope);
  if (state.subject) params.set("subject", state.subject);
  if (state.subject && state.chapter) params.set("chapter", state.chapter);
  if (state.from) params.set("from", state.from);
  if (state.to) params.set("to", state.to);
  if (state.type && !state.subject) params.set("type", state.type);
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
