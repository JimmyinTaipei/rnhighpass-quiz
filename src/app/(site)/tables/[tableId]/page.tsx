import type { Metadata } from "next";
import { questionCountText } from "@/lib/question-sets";
import Link from "next/link";
import { FileDown } from "lucide-react";
import { notFound } from "next/navigation";
import { ComparisonTableView } from "@/components/tables/ComparisonTableView";
import { TableDetailLayout } from "@/components/tables/TableDetailLayout";
import { TableEditForm } from "@/components/admin/TableEditForm";
import { ReportButton } from "@/components/report/ReportButton";
import { Badge, FOCUS, LinkButton, SectionTitle } from "@/components/ui/primitives";
import { getDevMode } from "@/lib/dev-mode";
import { getAllChapters, getQuestionsForTable, getSubjects, getTable } from "@/lib/data";
import { loadKnowledgeTableIndex } from "@/lib/knowledge/tables";
import { safeDecodeURIComponent } from "@/lib/routes";
import { favoriteTableIdForPdf, pairForPdf } from "@/lib/table-pairs";
import { formatSubjectCodes, subjectGroup } from "@/lib/subject-groups";
import { cn } from "@/lib/utils";

export async function generateMetadata(props: PageProps<"/tables/[tableId]">): Promise<Metadata> {
  const { tableId } = await props.params;
  const decodedId = safeDecodeURIComponent(tableId);
  if (decodedId === null) notFound();
  const table = await getTable(decodedId);
  if (!table) notFound();
  return {
    title: table.title,
    description: table.reason ? formatSubjectCodes(table.reason) : `${table.title}護理國考比較表整理`,
    alternates: { canonical: `/tables/${encodeURIComponent(table.id)}` },
  };
}

export default async function TablePage(props: PageProps<"/tables/[tableId]">) {
  const { tableId } = await props.params;
  const decodedId = safeDecodeURIComponent(tableId);
  if (decodedId === null) notFound();
  const table = await getTable(decodedId);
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
    .map(([id, count]) => {
      const chapter = chapterById.get(id);
      const subject = chapter && subjectById.get(chapter.subject_id);
      return { chapter, count, subject };
    })
    .filter((r) => r.chapter)
    .sort((a, b) => b.count - a.count);

  const scopeLabel = table.scope === "shared" ? "跨科共用" : (ownSubject?.name ?? table.subject_id ?? "");
  const favoriteId = favoriteTableIdForPdf(table.id);

  return (
    <TableDetailLayout
      tableId={table.id}
      group={group}
      subtitle={`比較表・${scopeLabel}`}
      title={table.title}
      favoriteId={favoriteId}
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
      source={
        kbRef
          ? {
              href: `/learn/${kbRef.articleSlug}${kbRef.sectionId ? `#${kbRef.sectionId}` : ""}`,
              articleTitle: kbRef.articleTitle,
              note:
                devMode && pair?.primary === "kb"
                  ? "，與知識頁的表格內容相同；這張表的內容在知識頁維護，這裡不能編輯"
                  : "，與知識頁的表格內容相同",
            }
          : undefined
      }
      beforeTable={editable ? <TableEditForm key={table.edited_at ?? "orig"} table={table} /> : undefined}
      afterTable={
        chapterRows.length > 0 ? (
          <section className="mt-8">
            <SectionTitle className="mb-3">
              {questionCountText("S8", questions.length)}・各章分佈
            </SectionTitle>
            <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
              {chapterRows.map(({ chapter, count, subject }) => (
                <Link
                  key={chapter!.id}
                  data-group={subject ? subjectGroup(subject) : "none"}
                  href={`/chapters/${chapter!.id}`}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-card bg-inset p-3 text-ui transition-colors duration-(--dur-fast) hover:bg-hover",
                    FOCUS,
                  )}
                >
                  <span className="min-w-0">
                    <span className="block text-meta text-ink-muted">
                      {subject?.name ?? chapter!.subject_id}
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
        ) : undefined
      }
    >
      <ComparisonTableView table={table} />
    </TableDetailLayout>
  );
}
