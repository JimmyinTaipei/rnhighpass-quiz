import { SearchApp } from "@/components/search/SearchApp";
import { taxonomy } from "@/lib/knowledge";
import { CATEGORY_LABELS } from "@/lib/knowledge/types";
import { searchMeta } from "@/lib/local-search/meta";
import { parseSittingFilter } from "@/lib/sitting-filter";
import {
  clampSearchQuery,
  parseKnowledgeFields,
  parseQuestionFields,
  parseTableFields,
  SEARCH_SCOPES,
  type SearchState,
} from "@/lib/search";

export const metadata = {
  title: "搜尋",
  description: "一次搜尋護理師國考歷屆考古題、知識庫重點與比較表，支援科目、梯次與章節篩選",
};

// 搜尋在瀏覽器裡跑(本機索引＋Web Worker，src/lib/local-search/)；這裡只把網址上的條件交給畫面
export default async function SearchPage(props: PageProps<"/search">) {
  const sp = await props.searchParams;
  const value = (key: string) => (typeof sp[key] === "string" ? (sp[key] as string) : "");
  const subject = searchMeta.subjects.some(([id]) => id === value("subject")) ? value("subject") : "";
  const chapter = subject && searchMeta.chapters[value("chapter")]?.[0] === subject ? value("chapter") : "";
  const type = !subject && Object.hasOwn(CATEGORY_LABELS, value("type")) ? value("type") : "";
  const sitting = parseSittingFilter(sp);
  let scope = SEARCH_SCOPES.find((s) => s.key === value("scope"))?.key ?? "all";
  if (subject && scope === "knowledge") scope = "all";
  const parsedQ = clampSearchQuery(value("q").trim());
  const initial: SearchState = {
    q: parsedQ.value,
    scope,
    subject,
    chapter,
    type,
    from: sitting.from ?? "",
    to: sitting.to ?? "",
    qf: parseQuestionFields(value("qf")),
    kf: parseKnowledgeFields(value("kf")),
    tf: parseTableFields(value("tf")),
  };
  const domains = Object.fromEntries(taxonomy.domains.map((d) => [d.id, d.name]));
  return (
    <SearchApp
      initial={initial}
      initialQueryTruncated={parsedQ.truncated}
      domains={domains}
      categories={CATEGORY_LABELS}
    />
  );
}
