import { notFound } from "next/navigation";
import { MyReportList } from "@/components/report/MyReportList";
import { Card, SectionTitle } from "@/components/ui/primitives";
import type { ErrorReport } from "@/lib/report-fields";

/**
 * 開發用預覽：/dev/report（「我的回報」含「撤回」鈕，批次 21d）。
 * 只在 next dev 存在，上線一律 404。用假資料，所以按下「撤回」確定會因為沒登入而顯示失敗訊息，
 * 只拿來檢查畫面與確認視窗，真正的撤回要登入後在 /report 測。
 */
export default function DevReportPreviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();

  const base = { table_id: null, page_path: "/report", resolved_at: null, admin_note: null };
  const reports: ErrorReport[] = [
    { ...base, id: 4, question_id: "115-3-基醫-12", category: "answer", message: "答案應該是 C，依據是教科書第 3 章", status: "new", created_at: "2026-12-08T03:00:00Z" },
    { ...base, id: 3, question_id: null, category: "site", message: "手機版選單按不到", status: "new", created_at: "2026-12-07T03:00:00Z" },
    { ...base, id: 2, question_id: "114-2-內外-7", category: "explanation", message: "詳解第二段看不懂", status: "resolved", admin_note: "已補充說明", resolved_at: "2026-12-06T03:00:00Z", created_at: "2026-12-05T03:00:00Z" },
    { ...base, id: 1, question_id: null, category: "suggestion", message: "希望可以收藏知識頁", status: "withdrawn", created_at: "2026-12-04T03:00:00Z" },
  ];

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <p className="mb-3 rounded-btn bg-warning-bg px-3 py-2 text-meta text-warning-ink">開發用預覽：假資料</p>
      <Card>
        <SectionTitle className="mb-3">我的回報</SectionTitle>
        <MyReportList reports={reports} canWithdraw />
      </Card>
    </main>
  );
}
