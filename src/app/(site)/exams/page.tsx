import type { Metadata } from "next";
import { ExamsGridView } from "@/components/exams/ExamsGridView";
import { answeredIds } from "@/lib/answer-state";
import { getAnswerData, getCurrentUser, getExamPapers } from "@/lib/data";
import { getGlobalScope } from "@/lib/global-scope-server";
import { buildPaperGridData } from "@/lib/plans";

export const metadata: Metadata = {
  title: "歷年考題瀏覽",
  description: "依梯次與五考科瀏覽護理師國考歷年完整考卷與詳解",
  alternates: { canonical: "/exams" },
};

/** 僅限本機開發預覽（正式環境永遠無效）：產生假已作答題號以驗證登入後的方格完成比例 */
function buildDevDemoAnsweredIds(): string[] {
  const ids: string[] = [];
  for (let i = 1; i <= 50; i++) ids.push(`115-3_BM_${String(i).padStart(3, "0")}`);
  for (let i = 1; i <= 28; i++) ids.push(`115-3_FA_${String(i).padStart(3, "0")}`);
  for (let i = 1; i <= 15; i++) ids.push(`115-3_MS_${String(i).padStart(3, "0")}`);
  for (let i = 1; i <= 50; i++) ids.push(`115-2_BM_${String(i).padStart(3, "0")}`);
  for (let i = 1; i <= 20; i++) ids.push(`115-2_OP_${String(i).padStart(3, "0")}`);
  for (let i = 1; i <= 12; i++) ids.push(`114-3_PC_${String(i).padStart(3, "0")}`);
  for (let i = 1; i <= 18; i++) ids.push(`110-2_BM_${String(i).padStart(3, "0")}`);
  return ids;
}

/**
 * 歷年考題瀏覽頁 `/exams`（B-1）：
 * - 內容全部讀取 S1 靜態檔（meta.json），不查 Supabase 題目表
 * - 未登入可看（只顯示每卷題數，0 次個人資料表查詢）
 * - 已登入時讀一次 getAnswerData()（React.cache() 去重），於格內疊加完成比例
 * - 套用全域題目範圍（getGlobalScope cookie＋client prefs 同步），範圍外梯次預設收起
 */
export default async function ExamsPage(props: PageProps<"/exams">) {
  const [searchParams, papers, globalScope, user] = await Promise.all([
    props.searchParams,
    getExamPapers(),
    getGlobalScope(),
    getCurrentUser(),
  ]);

  const demoParam =
    process.env.NODE_ENV === "development" && typeof searchParams["demo-exams"] === "string"
      ? searchParams["demo-exams"]
      : null;

  if (demoParam === "active") {
    const { sittingsDesc, cells } = buildPaperGridData(papers, buildDevDemoAnsweredIds());
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <ExamsGridView
          sittingsDesc={sittingsDesc}
          cells={cells}
          initialScope={globalScope}
          showProgress
          isDemo
        />
      </main>
    );
  }

  const answerData = user ? await getAnswerData() : null;
  const { sittingsDesc, cells } = buildPaperGridData(
    papers,
    answerData ? answeredIds(answerData.states) : undefined,
  );

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <ExamsGridView
        sittingsDesc={sittingsDesc}
        cells={cells}
        initialScope={globalScope}
        showProgress={Boolean(user)}
      />
    </main>
  );
}
