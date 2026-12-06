import Link from "next/link";
import { Table2 } from "lucide-react";
import type { KnowledgeTableRef } from "@/lib/knowledge/tables";
import { CATEGORY_LABELS, type KnowledgeCategory } from "@/lib/knowledge/types";
import { Chip, FOCUS, SectionTitle } from "@/components/ui/primitives";
import { canonicalTableHref } from "@/lib/table-pairs";
import { cn } from "@/lib/utils";

export interface KnowledgeTableGroup {
  slug: string;
  articleTitle: string;
  tables: KnowledgeTableRef[];
}

/** 表格標題的「文章名｜」前綴在分組標題已經有了，清單上只留後半 */
function shortTitle(ref: KnowledgeTableRef) {
  const prefix = `${ref.articleTitle}｜`;
  return ref.title.startsWith(prefix) ? ref.title.slice(prefix.length) : ref.title;
}

/**
 * 比較表清單的「知識庫表格」分頁(C2 入口合併)：依知識庫分類 → 文章列出表格，連到穩定網址。
 * 已和比較表合併的不在這裡列(在「考題比較表」分頁標示出處)，一對只出現一次。
 */
export function KnowledgeTablesBrowser({
  category,
  counts,
  groups,
}: {
  category: KnowledgeCategory;
  counts: Map<KnowledgeCategory, number>;
  groups: KnowledgeTableGroup[];
}) {
  const categories = (Object.keys(CATEGORY_LABELS) as KnowledgeCategory[]).filter((c) => (counts.get(c) ?? 0) > 0);
  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2">
        {categories.map((c) => (
          <Chip key={c} selected={c === category} href={`/tables?source=kb&cat=${c}`} count={counts.get(c)}>
            {CATEGORY_LABELS[c]}
          </Chip>
        ))}
      </div>
      <div className="flex flex-col gap-6">
        {groups.map((g) => (
          <section key={g.slug}>
            <SectionTitle className="mb-2">
              <Link href={`/learn/${g.slug}`} className={cn("rounded-chip text-blue-deep hover:underline", FOCUS)}>
                {g.articleTitle}
              </Link>
              <span className="ml-2 text-meta font-normal text-ink-muted tabular-nums">{g.tables.length} 張</span>
            </SectionTitle>
            <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
              {g.tables.map((t) => (
                <Link
                  key={t.id}
                  href={canonicalTableHref(t.id)}
                  className={cn(
                    "flex items-start gap-2 rounded-card border border-line bg-card p-3 text-ui text-ink-strong transition-colors duration-(--dur-fast) hover:bg-hover",
                    FOCUS,
                  )}
                >
                  <Table2 size={16} aria-hidden className="mt-0.5 shrink-0 text-blue-deep" />
                  <span className="min-w-0 flex-1">{shortTitle(t)}</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
