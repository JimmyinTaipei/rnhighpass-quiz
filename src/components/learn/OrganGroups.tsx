import { ArticleRow, ArticleRowList } from "@/components/learn/ArticleRow";
import { SectionTitle } from "@/components/ui/primitives";
import { relatedCountsFor } from "@/lib/knowledge";
import type { OrganGroup } from "@/lib/knowledge/grouping";

/** 跨系統頁與速查頁:依器官系統分組的緊湊列,系統名稱當小標題 */
export function OrganGroups({ groups, showDraft }: { groups: OrganGroup[]; showDraft: boolean }) {
  return (
    <>
      {groups.map((g) => (
        <section key={g.id} className="mb-6">
          <SectionTitle className="px-1">
            {g.name} <span className="ml-1 text-meta font-normal tabular-nums">{g.items.length}</span>
          </SectionTitle>
          <ArticleRowList>
            {g.items.map(({ article, note }) => (
              <ArticleRow
                key={article.slug}
                article={article}
                note={note}
                showDraft={showDraft}
                related={article.category === "disease" ? relatedCountsFor(article.slug) : null}
              />
            ))}
          </ArticleRowList>
        </section>
      ))}
    </>
  );
}
