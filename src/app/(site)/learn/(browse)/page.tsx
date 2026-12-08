import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Library } from "lucide-react";
import { ContinueLastVisit } from "@/components/learn/ContinueLastVisit";
import { SoonBadge } from "@/components/learn/SoonBadge";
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
                <>
                  {r.pages} 篇{r.questions > 0 && `・${unionCountText(r.questions)}`}
                </>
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

  return (
    <div>
      <PageHeader
        title={
          <span className="inline-flex items-center gap-2">
            <Library className="text-blue-accent" aria-hidden /> 知識庫
          </span>
        }
        description="以知識點為單位整理、依系統分類，彼此互相連結。每一列標出知識頁篇數與相關國考題數。"
        className="[&_h1]:max-md:sr-only"
      />
      <div>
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
