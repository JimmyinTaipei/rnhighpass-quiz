import type { Metadata } from "next";
import { isAdmin } from "@/lib/auth";
import { ComingSoon } from "@/components/learn/ComingSoon";
import { OrganGroups } from "@/components/learn/OrganGroups";
import { LearnBrowseMenu } from "@/components/learn/LearnBrowseMenu";
import { SearchBox } from "@/components/search/SearchBox";
import { BackButton } from "@/components/shell/TitleBack";
import { PageHeader } from "@/components/ui/page";
import { byExamCount } from "@/lib/knowledge";
import { groupByOrgan } from "@/lib/knowledge/grouping";
import { pedsArticles } from "@/lib/knowledge/nav";
import { DOMAIN_KIND_LABELS, PEDS_NAV, type ArticleSummary } from "@/lib/knowledge/types";

export const metadata: Metadata = {
  title: `${PEDS_NAV.label}・知識庫`,
  description: "整理兒科護理專屬知識頁與各系統含小兒重點段落，快速複習兒科國考考點",
};

/** 專屬頁不加註;一般頁標出是哪幾段小兒內容 */
const sectionNote = (a: ArticleSummary) =>
  a.peds || !a.pedsSections?.length ? undefined : `小兒段落:${a.pedsSections.map((s) => s.title).join("、")}`;

/**
 * 跨系統的「小兒」檢視。小兒是對象標記(peds)不是 domain:頁面仍屬原本的器官系統。
 * 收錄小兒專屬頁(peds: true)與含小兒段落的頁(建置時自動偵測),依系統分組。
 */
export default async function LearnPedsPage(props: PageProps<"/learn/peds">) {
  const searchParams = await props.searchParams;
  const sys = typeof searchParams.sys === "string" ? searchParams.sys : null;
  const showDraft = await isAdmin();
  const articles = pedsArticles();
  return (
    <div>
      <BackButton show="hidden md:block lg:hidden" className="mb-2" />
      <PageHeader
        hideBack
        subtitle={`知識庫・${DOMAIN_KIND_LABELS.cross}`}
        title={PEDS_NAV.label}
        meta={
          articles.length > 0
            ? `${articles.length} 篇・小兒專屬 ${articles.filter((a) => a.peds).length} 篇，其餘是含小兒段落的頁面`
            : undefined
        }
      />
      <LearnBrowseMenu />
      <SearchBox scope="knowledge" className="mb-5 w-full" />
      {articles.length === 0 ? (
        <ComingSoon description={PEDS_NAV.description} />
      ) : (
        <OrganGroups
          groups={groupByOrgan(articles, byExamCount, sectionNote)}
          showDraft={showDraft}
          filterSystem={{ selected: sys }}
        />
      )}
    </div>
  );
}
