import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page";
import { ArrowRight, ChevronRight } from "lucide-react";
import { FOCUS, LinkButton, ListCard, ListRow, SectionTitle } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { CHANGELOG, changelogEntryKey } from "@/data/changelog";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "更新紀錄",
  description: "多保命護理測驗的新功能與使用改善紀錄",
  alternates: { canonical: "/changelog" },
};

export default function ChangelogPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
      <PageHeader
        title="更新紀錄"
        description="網站近期的新功能與使用改善"
        className="mb-6"
      />

      <div className="space-y-6">
        {CHANGELOG.map((entry) => {
          const entryKey = changelogEntryKey(entry);
          return (
            <section key={entryKey}>
              <SectionTitle className="px-1">{entry.date}</SectionTitle>
              {/* 12-13 定案做法 2：只有含 detail 補充說明的項目保留展開，展開後顯示前往連結；
                  無 detail 但有 href 的項目直接右側顯示「前往 →」；其餘維持純文字列 */}
              <ListCard label={`${entry.date} 更新項目`}>
                {entry.items.map((item, idx) =>
                  item.detail ? (
                    <li key={`${entryKey}-${idx}`}>
                      <details className="group">
                        <summary
                          className={cn(
                            "flex min-h-(--option-h) cursor-pointer list-none items-center gap-3 px-4 text-ui text-ink-strong transition-colors duration-(--dur-fast) hover:bg-hover [&::-webkit-details-marker]:hidden focus-visible:-outline-offset-2",
                            FOCUS,
                          )}
                        >
                          <span className="min-w-0 flex-1 py-2.5 [overflow-wrap:anywhere]">{item.text}</span>
                          <ChevronRight
                            size={16}
                            aria-hidden
                            className="shrink-0 text-ink-muted transition-transform duration-(--dur-fast) group-open:rotate-90"
                          />
                        </summary>
                        <div className="space-y-2.5 px-4 pb-3">
                          <p className="text-meta text-ink-muted">{item.detail}</p>
                          {item.href && (
                            <div className="flex justify-end">
                              <LinkButton href={item.href} variant="soft" iconEnd={ArrowRight}>
                                前往
                              </LinkButton>
                            </div>
                          )}
                        </div>
                      </details>
                    </li>
                  ) : item.href ? (
                    <li
                      key={`${entryKey}-${idx}`}
                      className="flex min-h-(--option-h) items-center justify-between gap-3 px-4 py-2.5 text-ui text-ink-strong"
                    >
                      <span className="min-w-0 flex-1 pr-1 [overflow-wrap:anywhere]">{item.text}</span>
                      <LinkButton href={item.href} variant="soft" iconEnd={ArrowRight} className="shrink-0">
                        前往
                      </LinkButton>
                    </li>
                  ) : (
                    <ListRow key={`${entryKey}-${idx}`} title={item.text} />
                  ),
                )}
              </ListCard>
            </section>
          );
        })}
      </div>
    </main>
  );
}
