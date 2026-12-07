import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page";
import { ListCard, ListRow, SectionTitle } from "@/components/ui/primitives";
import { CHANGELOG, changelogEntryKey } from "@/data/changelog";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "更新紀錄",
  description: "多保命護理測驗的新功能與使用改善紀錄",
  alternates: { canonical: "/changelog" },
};

export default function ChangelogPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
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
              <ListCard label={`${entry.date} 更新項目`}>
                {entry.items.map((item, idx) => (
                  <ListRow
                    key={`${entryKey}-${idx}`}
                    href={item.href}
                    title={item.text}
                  />
                ))}
              </ListCard>
            </section>
          );
        })}
      </div>
    </main>
  );
}
