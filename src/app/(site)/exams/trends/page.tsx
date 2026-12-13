import type { Metadata } from "next";
import { BarChart3 } from "lucide-react";
import { ExamTrendsView } from "@/components/exams/ExamTrendsView";
import { PageHeader } from "@/components/ui/page";
import { Card, EmptyState, LinkButton } from "@/components/ui/primitives";
import { loadExamTrends } from "@/lib/trends";

export const metadata: Metadata = {
  title: "國考章節趨勢",
  description:
    "護理師國考單科章節熱度圖、近 5 年／近 3 年升溫與降溫排行，以及各科核心集中度與章節四象限策略分析",
  alternates: { canonical: "/exams/trends" },
};

/**
 * 國考章節趨勢分析頁 `/exams/trends`：
 * - 完全讀取建置期靜態檔 public/content-data/trends.json（由 export_static_content.py 產生）
 * - 不查 Supabase，3,000 人同時瀏覽對資料庫讀寫量為 0
 */
export default async function ExamTrendsPage() {
  const data = await loadExamTrends();

  if (!data || data.subjects.length === 0) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <PageHeader title="國考章節趨勢" />
        <Card padding="none">
          <EmptyState
            icon={BarChart3}
            title="暫時讀不到國考章節趨勢資料"
            action={
              <LinkButton href="/exams" variant="primary" size="lg">
                前往歷年考題瀏覽
              </LinkButton>
            }
          >
            靜態趨勢資料尚未匯出或無法讀取，請先從歷年考題或科目瀏覽練習
          </EmptyState>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      <ExamTrendsView data={data} />
    </main>
  );
}

