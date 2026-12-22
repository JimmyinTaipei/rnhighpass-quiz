import { Suspense } from "react";
import { ArticleRow } from "@/components/learn/ArticleRow";
import { ExpandableRows } from "@/components/learn/ExpandableRows";
import { OrganSystemSelect } from "@/components/learn/OrganSystemSelect";
import { SectionTitle } from "@/components/ui/primitives";
import { relatedCountsFor } from "@/lib/knowledge";
import type { OrganGroup } from "@/lib/knowledge/grouping";

/**
 * 跨系統頁與速查頁:依器官系統分組的緊湊列,系統名稱當小標題。
 * 長清單規則：每組先顯示前 5 篇，其餘按「展開其餘 N 篇」。
 * `filterSystem` 有給時（速查頁、兒科專區）上方多一個系統下拉，`?sys=` 記住選擇；選了系統就只列那一組並全部展開。
 */
export function OrganGroups({
  groups,
  showDraft,
  filterSystem,
}: {
  groups: OrganGroup[];
  showDraft: boolean;
  filterSystem?: { selected: string | null };
}) {
  const selected = filterSystem && groups.some((g) => g.id === filterSystem.selected) ? filterSystem.selected : null;
  const shown = selected ? groups.filter((g) => g.id === selected) : groups;
  const total = groups.reduce((n, g) => n + g.items.length, 0);

  return (
    <>
      {filterSystem && groups.length > 1 && (
        <div className="mb-4 flex justify-end">
          <Suspense>
            <OrganSystemSelect
              value={selected ?? ""}
              totalCount={total}
              options={groups.map((g) => ({ key: g.id, name: g.name, count: g.items.length }))}
            />
          </Suspense>
        </div>
      )}
      {shown.map((g) => (
        <section key={g.id} className="mb-6">
          <SectionTitle className="px-1">
            {g.name} <span className="ml-1 text-meta font-normal tabular-nums">{g.items.length}</span>
          </SectionTitle>
          <ExpandableRows key={selected ?? "all"} defaultExpanded={selected !== null}>
            {g.items.map(({ article, note, systemLabel, organLabel }) => (
              <ArticleRow
                key={article.slug}
                article={article}
                note={note}
                systemLabel={systemLabel}
                organLabel={organLabel}
                showDraft={showDraft}
                related={article.category === "disease" ? relatedCountsFor(article.slug) : null}
              />
            ))}
          </ExpandableRows>
        </section>
      ))}
    </>
  );
}
