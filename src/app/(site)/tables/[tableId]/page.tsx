import type { Metadata } from "next";
import { Suspense } from "react";
import { questionCountText } from "@/lib/question-sets";
import { TableBackLink } from "@/components/search/TableBackLink";
import Link from "next/link";
import { FileDown } from "lucide-react";
import { notFound } from "next/navigation";
import { ComparisonTableView } from "@/components/tables/ComparisonTableView";
import { TableEditForm } from "@/components/admin/TableEditForm";
import { ReportButton } from "@/components/report/ReportButton";
import { PageHeader } from "@/components/ui/page";
import { Badge, Card, FOCUS, LinkButton, SectionTitle } from "@/components/ui/primitives";
import { getDevMode } from "@/lib/dev-mode";
import { getAllChapters, getQuestionsForTable, getSubjects, getTable } from "@/lib/data";
import { loadKnowledgeTableIndex } from "@/lib/knowledge/tables";
import { pairForPdf } from "@/lib/table-pairs";
import { subjectGroup } from "@/lib/subject-groups";
import { cn } from "@/lib/utils";

export async function generateMetadata(props: PageProps<"/tables/[tableId]">): Promise<Metadata> {
  const { tableId } = await props.params;
  const table = await getTable(decodeURIComponent(tableId));
  if (!table) return { title: "比較表" };
  return {
    title: table.title,
    description: table.reason || `${table.title}護理國考比較表整理`,
  };
}

export default async function TablePage(props: PageProps<"/tables/[tableId]">) {
  const { tableId } = await props.params;
  const table = await getTable(decodeURIComponent(tableId));
  if (!table) notFound();

  const pair = pairForPdf(table.id);
  const [questions, chapters, subjects, devMode, kbIndex] = await Promise.all([
    getQuestionsForTable(table.id),
    getAllChapters(),
    getSubjects(),
    getDevMode(),
    pair ? loadKnowledgeTableIndex() : Promise.resolve(null),
  ]);
  // 已合併(C2)：內容和知識庫表格相同；主檔在知識頁時不能在這裡編輯
  const kbRef = pair ? kbIndex?.[pair.kb] : undefined;
  const editable = devMode && pair?.primary !== "kb";

  const chapterById = new Map(chapters.map((c) => [c.id, c]));
  const subjectById = new Map(subjects.map((s) => [s.id, s]));
  const ownSubject = table.subject_id ? subjectById.get(table.subject_id) : undefined;
  const group = ownSubject ? subjectGroup(ownSubject) : undefined;

  // 引用這張表的題目分佈在哪些章節——這也是「跨章節」最直觀的證據
  const byChapter = new Map<number, number>();
  for (const q of questions) {
    if (q.primary_chapter_id == null) continue;
    byChapter.set(q.primary_chapter_id, (byChapter.get(q.primary_chapter_id) ?? 0) + 1);
  }
  const chapterRows = [...byChapter.entries()]
    .map(([id, count]) => ({ chapter: chapterById.get(id), count }))
    .filter((r) => r.chapter)
    .sort((a, b) => b.count - a.count);

  const scopeLabel = table.scope === "shared" ? "跨科共用" : (ownSubject?.name ?? table.subject_id ?? "");

  return (
    <main data-group={group} className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8">
      <Card as="div" className="flex-1">
        <Suspense fallback={null}>
          <TableBackLink />
        </Suspense>
        <PageHeader
          crumbs={[{ label: "比較表", href: "/tables" }, { label: scopeLabel }]}
          title={<span className="text-subj-deep">{table.title}</span>}
          actions={
            <>
              <LinkButton
                href={`/print/tables/${encodeURIComponent(table.id)}`}
                target="_blank"
                variant="gray"
                icon={FileDown}
              >
                匯出 PDF
              </LinkButton>
              {/* 全站同一規則：回報用旗子圖示，放在標題右邊 */}
              <ReportButton tableId={table.id} targetLabel={`比較表：${table.title}`} />
            </>
          }
        />

        {kbRef && (
          <p className="mb-4 text-ui text-ink-muted">
            出自
            <Link href={`/learn/${kbRef.articleSlug}${kbRef.sectionId ? `#${kbRef.sectionId}` : ""}`} className={cn("mx-1 rounded-chip text-blue-deep hover:underline", FOCUS)}>
              〈{kbRef.articleTitle}〉
            </Link>
            ，與知識頁的表格內容相同
            {devMode && pair?.primary === "kb" && "；這張表的內容在知識頁維護，這裡不能編輯"}
          </p>
        )}
        {editable && <TableEditForm key={table.edited_at ?? "orig"} table={table} />}
        <ComparisonTableView table={table} />

        {chapterRows.length > 0 && (
          <section className="mt-8">
            <SectionTitle className="mb-3">
              {questionCountText("S8", questions.length)}・各章分佈
            </SectionTitle>
            <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
              {chapterRows.map(({ chapter, count }) => (
                <Link
                  key={chapter!.id}
                  href={`/chapters/${chapter!.id}`}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-card bg-inset p-3 text-ui transition-colors duration-(--dur-fast) hover:bg-hover",
                    FOCUS,
                  )}
                >
                  <span className="min-w-0">
                    <span className="block text-meta text-ink-muted">
                      {subjectById.get(chapter!.subject_id)?.name ?? chapter!.subject_id}
                    </span>
                    <span className="block font-medium text-subj-deep">
                      {chapter!.chapter_no} {chapter!.title}
                    </span>
                  </span>
                  <span title={questionCountText("S8", count)} className="shrink-0">
                    <Badge tone="subject" className="tabular-nums">
                      {count} 題
                    </Badge>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </Card>
    </main>
  );
}
