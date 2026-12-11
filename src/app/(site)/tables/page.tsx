import { FileDown } from "lucide-react";
import { getAllChapters, getAllTables, getSubjects, getTableChapterCounts } from "@/lib/data";
import { subjectGroup } from "@/lib/subject-groups";
import { busiestSubject, UNCATEGORIZED } from "@/lib/notebook";
import { placeTables, sectionsForSubject, tableCountsBySubject } from "@/lib/table-placement";
import { PageHeader } from "@/components/ui/page";
import { Card, LinkButton } from "@/components/ui/primitives";
import { SubjectPicker } from "@/components/subjects/SubjectPicker";
import { TablesBrowser } from "@/components/tables/TablesBrowser";
import { KnowledgeTablesBrowser, type KnowledgeTableArticle } from "@/components/tables/KnowledgeTablesBrowser";
import { Tabs } from "@/components/ui/controls";
import { getArticleSummaries } from "@/lib/knowledge";
import { learnSystemFilters, systemKeysOf } from "@/lib/knowledge/nav";
import { loadKnowledgeTableIndex } from "@/lib/knowledge/tables";
import { CATEGORY_LABELS, type KnowledgeCategory } from "@/lib/knowledge/types";
import { clampSearchQuery } from "@/lib/search";
import { pairForKb, pairForPdf } from "@/lib/table-pairs";

export const metadata = {
  title: "比較表",
  description: "依科目與章節整理護理國考高頻比較表與知識庫表格，支援快速篩選與匯出 PDF",
  alternates: { canonical: "/tables" },
};

export default async function TablesPage(props: PageProps<"/tables">) {
  const [searchParams, tables, subjects, chapters, counts, kbIndex] = await Promise.all([
    props.searchParams,
    getAllTables(),
    getSubjects(),
    getAllChapters(),
    getTableChapterCounts(),
    loadKnowledgeTableIndex(),
  ]);
  const source = searchParams.source === "kb" ? "kb" : "pdf";

  // 知識庫表格：已和比較表合併的不重複列(C2)。20c：整份清單（依文章分組）交給畫面，在瀏覽器裡篩選；
  // 系統清單用知識庫首頁左欄同一份資料，一篇屬於多個系統時每個系統都算
  const kbRefs = Object.values(kbIndex ?? {}).filter((t) => !pairForKb(t.id));
  const systemFilters = learnSystemFilters();
  const kbArticles: KnowledgeTableArticle[] = [];
  if (source === "kb") {
    const summaryBySlug = new Map(getArticleSummaries().map((a) => [a.slug, a]));
    const validSystems = new Set(systemFilters.map((f) => f.key));
    const bySlug = new Map<string, KnowledgeTableArticle>();
    for (const t of kbRefs) {
      const summary = summaryBySlug.get(t.articleSlug);
      if (!summary) continue;
      let g = bySlug.get(t.articleSlug);
      if (!g) {
        g = { slug: t.articleSlug, title: t.articleTitle, category: summary.category, systems: systemKeysOf(summary, validSystems), tables: [] };
        bySlug.set(t.articleSlug, g);
      }
      const prefix = `${t.articleTitle}｜`;
      g.tables.push({ id: t.id, title: t.title.startsWith(prefix) ? t.title.slice(prefix.length) : t.title });
    }
    kbArticles.push(...bySlug.values());
  }
  const rawQ = typeof searchParams.q === "string" ? searchParams.q : "";
  const kbInitial = {
    q: clampSearchQuery(rawQ.trim()).value,
    sys: typeof searchParams.sys === "string" && systemFilters.some((f) => f.key === searchParams.sys) ? searchParams.sys : "",
    cat: typeof searchParams.cat === "string" && searchParams.cat in CATEGORY_LABELS ? (searchParams.cat as KnowledgeCategory) : "",
  };
  // 比較表卡片上的「出自〈知識頁〉」
  const origins: Record<string, string> = {};
  for (const t of tables) {
    const pair = pairForPdf(t.id);
    const ref = pair ? kbIndex?.[pair.kb] : undefined;
    if (ref) origins[t.id] = ref.articleTitle;
  }

  const placed = placeTables(tables, counts, chapters, subjects);
  const countBySubject = tableCountsBySubject(placed);
  const requested = typeof searchParams.subject === "string" ? searchParams.subject : null;
  const subjectId =
    requested && (countBySubject.get(requested) ?? 0) > 0
      ? requested
      : (busiestSubject(countBySubject, subjects) ?? UNCATEGORIZED);
  const subject = subjects.find((s) => s.id === subjectId);
  const subjectName = (id: string) =>
    id === UNCATEGORIZED ? "跨科共用" : (subjects.find((s) => s.id === id)?.name ?? id);

  const pdfBelow = process.env.NODE_ENV === "development" && searchParams["pdf-pos"] === "below";
  const pdfButton = (className: string) => (
    <LinkButton
      href={`/print/tables?subject=${encodeURIComponent(subjectId)}`}
      target="_blank"
      variant="gray"
      icon={FileDown}
      className={className}
    >
      匯出本科比較表 PDF
    </LinkButton>
  );

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8">
      <Card as="div" className="flex-1">
        <PageHeader
          title="比較表"
          className="mb-4 [&_h1]:max-md:sr-only"
          description={
            source === "kb" ? (
              <>知識庫各頁裡的表格，可依系統與類型篩選；和考題比較表內容相同的，列在「考題比較表」並標示出處。</>
            ) : (
              <>
                其他相關章節會以
                <span className="mx-1 rounded-chip border border-dashed border-line px-1.5 text-meta text-ink-muted">
                  連結卡
                </span>
                連回主要位置。
              </>
            )
          }
        />
        {/* 匯出鈕位置（20c 兩案）：預設放在分頁列最右邊；開發時加 ?pdf-pos=below 預覽「科目膠囊下方、搜尋框上方右側」 */}
        <div className="mb-4 flex items-end justify-between gap-3 border-b border-line">
          <Tabs
            label="表格來源"
            idPrefix="tables-tab"
            value={source}
            className="min-w-0 border-b-0"
            tabs={[
              { value: "pdf", href: "/tables", label: <>考題比較表 <span className="ml-1 text-meta font-normal tabular-nums">{tables.length}</span></> },
              { value: "kb", href: "/tables?source=kb", label: <>知識庫表格 <span className="ml-1 text-meta font-normal tabular-nums">{kbRefs.length}</span></> },
            ]}
          />
          {/* 窄螢幕分頁列放不下，改放科目膠囊下方（下面那一列） */}
          {source === "pdf" && !pdfBelow && pdfButton("mb-1 hidden shrink-0 md:inline-flex")}
        </div>
        {source === "kb" ? (
          <div role="tabpanel" aria-labelledby="tables-tab-kb">
            <KnowledgeTablesBrowser articles={kbArticles} systems={systemFilters} initial={kbInitial} />
          </div>
        ) : (
        <div role="tabpanel" aria-labelledby="tables-tab-pdf">
        <div className={pdfBelow ? "mb-3" : "mb-3 md:mb-6"}>
          <SubjectPicker
            subjects={subjects}
            counts={countBySubject}
            selected={subjectId}
            hrefFor={(id) => `/tables?subject=${encodeURIComponent(id)}`}
            unit="張"
            asSelect
            className="sm:max-w-sm"
          />
        </div>
        {/* 預覽 B 案、或窄螢幕時的匯出鈕位置 */}
        <div className={pdfBelow ? "mb-3 flex justify-end" : "mb-3 flex justify-end md:hidden"}>{pdfButton("shrink-0")}</div>
        <div data-group={subject ? subjectGroup(subject) : undefined}>
          <TablesBrowser
            key={subjectId}
            subjectId={subjectId}
            sections={sectionsForSubject(placed, subjectId, chapters)}
            subjectName={subjectName(subjectId)}
            origins={origins}
          />
        </div>
        </div>
        )}
      </Card>
    </main>
  );
}
