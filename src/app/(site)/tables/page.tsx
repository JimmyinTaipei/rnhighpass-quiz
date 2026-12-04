import { FileDown } from "lucide-react";
import { getAllChapters, getAllTables, getSubjects, getTableChapterCounts } from "@/lib/data";
import { subjectGroup } from "@/lib/subject-groups";
import { busiestSubject, UNCATEGORIZED } from "@/lib/notebook";
import { placeTables, sectionsForSubject, tableCountsBySubject } from "@/lib/table-placement";
import { PageHeader } from "@/components/ui/page";
import { Card, LinkButton } from "@/components/ui/primitives";
import { SubjectPicker } from "@/components/subjects/SubjectPicker";
import { TablesBrowser } from "@/components/tables/TablesBrowser";

export const metadata = { title: "比較表 | 多保命" };

export default async function TablesPage(props: PageProps<"/tables">) {
  const [searchParams, tables, subjects, chapters, counts] = await Promise.all([
    props.searchParams,
    getAllTables(),
    getSubjects(),
    getAllChapters(),
    getTableChapterCounts(),
  ]);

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

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8">
      <Card as="div" className="flex-1">
        <PageHeader
          title="比較表"
          className="mb-4 [&_h1]:max-md:sr-only"
          description={
            <>
              共 {tables.length} 張，依「最常出題的章節」歸類；其他相關章節會以
              <span className="mx-1 rounded-chip border border-dashed border-line px-1.5 text-meta text-ink-muted">
                連結卡
              </span>
              連回主要位置。
            </>
          }
        />
        <div className="mb-6 flex flex-col gap-3">
          <LinkButton
            href={`/print/tables?subject=${encodeURIComponent(subjectId)}`}
            target="_blank"
            variant="gray"
            icon={FileDown}
            className="self-end"
          >
            匯出本科比較表 PDF
          </LinkButton>
          <SubjectPicker
            subjects={subjects}
            counts={countBySubject}
            selected={subjectId}
            hrefFor={(id) => `/tables?subject=${encodeURIComponent(id)}`}
            unit="張"
          />
        </div>
        <div data-group={subject ? subjectGroup(subject) : undefined}>
          <TablesBrowser
            key={subjectId}
            subjectId={subjectId}
            sections={sectionsForSubject(placed, subjectId, chapters)}
            subjectName={subjectName(subjectId)}
          />
        </div>
      </Card>
    </main>
  );
}
