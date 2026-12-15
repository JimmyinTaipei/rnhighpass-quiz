import { AnswerReturnRefresh } from "@/components/plan/AnswersRefreshOnMount";
import Link from "next/link";
import { AlertCircle, ChevronRight } from "lucide-react";
import { getCurrentUser, getAllChapters, getSubjects } from "@/lib/data";
import { LoginRequired } from "@/components/auth/LoginRequired";
import { loadNotebookIndex, loadReviewSchedule } from "@/lib/notebook-data";
import { describeDueBreakdown } from "@/lib/spaced-review";
import { parseSittingFilter } from "@/lib/sitting-filter";
import { PracticeSetup } from "@/components/quiz/PracticeSetup";

/**
 * 「刷題」(2026-12-03 由「練習／出題設定」改成仿後醫的刷題頁)。
 * 上面保留「錯題重做」入口卡（批次 30：錯題管理移到「我的」，這張是頁內卡片、不是導覽項目；歷年考題模擬 2026-12-03 移出，側欄有自己的入口)；下面一頁選科目與條件，即時顯示符合題數。
 * 單章的「讀」與「練」仍在科目頁與章節頁。
 */
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "刷題",
  description: "依科目、章節、歷屆梯次與作答狀態自由組合護理師國考題目進行線上刷題",
};

export default async function QuizPage(props: PageProps<"/quiz">) {
  const user = await getCurrentUser();
  if (!user) return <LoginRequired title="刷題" />;
  const searchParams = await props.searchParams;
  const [subjects, chapters, notebook, review] = await Promise.all([
    getSubjects(),
    getAllChapters(),
    loadNotebookIndex("mistakes"),
    loadReviewSchedule(),
  ]);
  const mistakes = notebook.totals.mistakes;
  const due = review.due.length;
  const dueBreakdown = describeDueBreakdown(review.due);
  const wanted = typeof searchParams.subject === "string" ? searchParams.subject : undefined;
  const initialSubject = wanted && subjects.some((s) => s.id === wanted) ? wanted : undefined;
  const initialFilter = parseSittingFilter(searchParams);

  const cardClass =
    "group flex items-center gap-4 rounded-card border border-line bg-card p-4 transition-colors hover:bg-hover active:opacity-70";

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      <AnswerReturnRefresh path="/quiz" owner={user.id} />
      {/* 手機：分段切換已選「刷題」，大標題只留給螢幕閱讀器（批次 27a） */}
      <h1 className="text-display font-bold text-ink-strong max-md:sr-only">刷題</h1>
      <p className="mt-1 mb-5 text-ui text-ink-muted">
        選好條件，<span className="lg:hidden">下方</span>
        <span className="hidden lg:inline">右邊</span>會即時顯示符合的題數
      </p>

      <div className="mb-6 grid gap-3 md:grid-cols-2">
        <Link href="/mistakes" className={cardClass}>
          <AlertCircle size={30} className="shrink-0 text-incorrect" />
          <span className="min-w-0 flex-1">
            <span className="block font-bold text-ink-strong">錯題重做</span>
            <span className="block text-meta text-ink">
              {due > 0
                ? dueBreakdown
                  ? `今天該複習 ${due} 題（${dueBreakdown}；錯題共 ${mistakes} 題）`
                  : `今天該複習 ${due} 題（錯題共 ${mistakes} 題）`
                : mistakes > 0
                  ? `錯題管理裡有 ${mistakes} 題錯題`
                  : "答錯的題目會自動收進錯題管理"}
            </span>
          </span>
          <ChevronRight className="shrink-0 text-ink-muted transition-transform group-hover:translate-x-1" />
        </Link>
      </div>

      <PracticeSetup subjects={subjects} chapters={chapters} initialSubject={initialSubject} initialFilter={initialFilter} />
    </main>
  );
}
