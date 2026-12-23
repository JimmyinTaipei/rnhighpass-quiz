import Link from "next/link";
import { canWithdrawReports, getCurrentUserStatus, getMyReports } from "@/lib/data";
import { PageHeader } from "@/components/ui/page";
import { Card, FOCUS, SectionTitle } from "@/components/ui/primitives";
import { ReportForm } from "@/components/report/ReportForm";
import { MyReportList } from "@/components/report/MyReportList";
import { RefreshReportsButton } from "@/components/report/RefreshReportsButton";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "問題回報",
  description: "回報題目、詳解、知識頁或網站使用問題，並追蹤已送出的回報處理進度",
};

export default async function ReportPage() {
  const { user, status } = await getCurrentUserStatus();
  const reports = user ? await getMyReports() : [];
  // 有待處理的回報才需要知道「撤回」功能有沒有上線（migration 0024）；其他情況不多問一次
  const canWithdraw = reports.some((r) => r.status === "new") ? await canWithdrawReports() : false;

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-8">
      <Card>
        <PageHeader
          title="問題回報"
          description="題目有問題，請按題目右上角的旗子回報，會自動附題號"
        />
        <ReportForm
          userId={user?.id ?? null}
          authUnavailable={status === "unavailable"}
          defaultCategory="site"
          // 已撤回的不計入 24 小時 20 筆限額（0024），所以也不放進推算最早可再回報時間的清單
          recentReportTimestamps={reports.filter((r) => r.status !== "withdrawn").map((r) => r.created_at)}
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
          <SectionTitle className="mb-3" action={<RefreshReportsButton />}>
            我的回報
          </SectionTitle>
          <MyReportList reports={reports} canWithdraw={canWithdraw} />
        </Card>
      )}
    </main>
  );
}
