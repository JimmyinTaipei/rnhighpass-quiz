import { searchMeta } from "@/lib/local-search/meta";
import {
  clampSearchQuery,
  parseKnowledgeFields,
  parseQuestionFields,
  parseTableFields,
  SEARCH_SCOPES,
  type SearchState,
} from "@/lib/search";
import { parseSittingFilter } from "@/lib/sitting-filter";

/** 搜尋頁網址參數 → 畫面條件；不認得的值當作沒填。同一個參數出現兩次也當作沒填 */
export function parseSearchState(
  params: Pick<URLSearchParams, "getAll">,
  categories: Record<string, string>,
): { state: SearchState; truncated: boolean } {
  const value = (key: string) => {
    const all = params.getAll(key);
    return all.length === 1 ? all[0] : "";
  };
  const subject = searchMeta.subjects.some(([id]) => id === value("subject")) ? value("subject") : "";
  const chapter = subject && searchMeta.chapters[value("chapter")]?.[0] === subject ? value("chapter") : "";
  const type = !subject && Object.hasOwn(categories, value("type")) ? value("type") : "";
  const sitting = parseSittingFilter({ from: value("from"), to: value("to") });
  let scope = SEARCH_SCOPES.find((s) => s.key === value("scope"))?.key ?? "all";
  if (subject && scope === "knowledge") scope = "all";
  const q = clampSearchQuery(value("q").trim());
  return {
    truncated: q.truncated,
    state: {
      q: q.value,
      scope,
      subject,
      chapter,
      type,
      from: sitting.from ?? "",
      to: sitting.to ?? "",
      qf: parseQuestionFields(value("qf")),
      kf: parseKnowledgeFields(value("kf")),
      tf: parseTableFields(value("tf")),
    },
  };
}
