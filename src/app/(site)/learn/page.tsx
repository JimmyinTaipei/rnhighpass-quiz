import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Library } from "lucide-react";
import { ContinueLastVisit } from "@/components/learn/ContinueLastVisit";
import { SoonBadge } from "@/components/learn/SoonBadge";
import { SearchBox } from "@/components/search/SearchBox";
import { PageHeader } from "@/components/ui/page";
import { ListCard, ListRow, SectionTitle } from "@/components/ui/primitives";
import { learnNavGroups, type LearnNavGroup } from "@/lib/knowledge/nav";
import { unionCountText } from "@/lib/question-sets";
import { clampSearchQuery } from "@/lib/search";

export const metadata: Metadata = {
  title: "知識庫",
  description: "以知識點整理護理國考各系統重點、藥理、檢驗與臨床處置，並連結歷屆相關考題",
  alternates: { canonical: "/learn" },
};

/** 一行一項:名稱、知識頁篇數與相關題數;還沒有頁面的顯示「即將推出」 */
function RowList({ group }: { group: LearnNavGroup }) {
  return (
    <section className="mb-6">
      <SectionTitle className="px-1">{group.label}</SectionTitle>
      <ListCard label={group.label}>
        {group.entries.map((r) => (
          <ListRow
            key={r.href}
            href={r.href}
            title={r.soon ? <span className="text-ink-muted">{r.name}</span> : <span className="font-medium">{r.name}</span>}
            trailing={
              r.soon ? (
                <SoonBadge />
              ) : (
                // 20b：列上只寫「26 篇・659 題」，口徑（不重複）放 title
                <span title={r.questions > 0 ? unionCountText(r.questions) : undefined}>
                  {r.pages} 篇{r.questions > 0 && `・${r.questions.toLocaleString("zh-TW")} 題`}
                </span>
              )
            }
          />
        ))}
      </ListCard>
    </section>
  );
}

export default async function LearnPage(props: PageProps<"/learn">) {
  // 知識庫搜尋已併進全站搜尋頁；舊網址 /learn?q= 轉過去
  const sp = await props.searchParams;
  if (typeof sp.q === "string" && sp.q.trim()) {
    const params = new URLSearchParams({
      q: clampSearchQuery(sp.q.trim()).value,
      scope: "knowledge",
    });
    if (typeof sp.type === "string") params.set("type", sp.type);
    redirect(`/search?${params}`);
  }

  // 知識庫首頁不放左欄分類清單（和下面的清單重複，批次 30）；進到系統頁、速查頁（(browse) 外框）才有左欄。
  // 欄寬與有左欄的頁面一致（xl 以上內文欄 54rem 置中），從首頁點進系統頁時內容不會左右跳動
  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 xl:max-w-[54rem]">
      <PageHeader
        title={
          <span className="inline-flex items-center gap-2">
            <Library className="text-blue-accent" aria-hidden /> 知識庫
          </span>
        }
        className="mb-3 [&_h1]:max-md:sr-only"
      />
      <div>
        <SearchBox scope="knowledge" className="mb-5 w-full" />
        <Suspense fallback={null}>
          <ContinueLastVisit />
        </Suspense>
        {learnNavGroups().map((g) => (
          <RowList key={g.label} group={g} />
        ))}
      </div>
    </div>
  );
}
