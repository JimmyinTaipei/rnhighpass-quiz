import Link from "next/link";
import { getCurrentUser, getMyReports } from "@/lib/data";
import { PageHeader } from "@/components/ui/page";
import { Card, FOCUS, SectionTitle } from "@/components/ui/primitives";
import { ReportForm } from "@/components/report/ReportForm";
import { MyReportList } from "@/components/report/MyReportList";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "問題回報",
  description: "回報題目、詳解、知識頁或網站使用問題，並追蹤已送出的回報處理進度",
};

export default async function ReportPage() {
  const user = await getCurrentUser();
  const reports = user ? await getMyReports() : [];

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8">
      <Card>
        <PageHeader
          title="問題回報"
          description="題目、答案或詳解有問題，建議直接按題目右上角的旗子圖示回報，會自動附上題號。這裡適合回報網站問題或提供建議。"
        />
        <ReportForm
          loggedIn={!!user}
          defaultCategory="site"
          recentReportTimestamps={reports.map((r) => r.created_at)}
        />
        <p className="mt-6 text-meta text-ink-muted">
          想了解我們收集哪些資料？請看
          <Link href="/privacy" className={cn("ml-1 rounded-chip text-blue-deep underline", FOCUS)}>
            隱私說明
          </Link>
          。
        </p>
      </Card>

      {user && (
        <Card>
          <SectionTitle className="mb-3">我的回報</SectionTitle>
          <MyReportList reports={reports} />
        </Card>
      )}
    </main>
  );
}
