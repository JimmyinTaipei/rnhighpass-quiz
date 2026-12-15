import { UnsureCounts, UnsureLabel, UnsureSubjects } from "@/components/notebook/UnsureCounts";
import { AnswerReturnRefresh } from "@/components/plan/AnswersRefreshOnMount";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckCircle2, HelpCircle, RotateCcw } from "lucide-react";
import { LoginRequiredPage } from "@/components/auth/LoginRequired";
import { getCurrentUser, getQuestionsByIds } from "@/lib/data";
import { weakArticles } from "@/lib/knowledge/exam";
import { WeakArticles } from "@/components/learn/WeakArticles";
import { mistakeReasonParam, parseMistakeReasonFilter } from "@/lib/answer-marks";
import { getDevMode } from "@/lib/dev-mode";
import { groupByChapter, mostRecentSubject, UNCATEGORIZED } from "@/lib/notebook";
import { idsForSubject, loadNotebookIndex, loadReviewSchedule } from "@/lib/notebook-data";
import { legacyMistakesRedirect } from "@/lib/routes";
import { subjectGroup } from "@/lib/subject-groups";
import { Tabs } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/page";
import { Card, EmptyState, FOCUS, LinkButton } from "@/components/ui/primitives";
import { SubjectPicker } from "@/components/subjects/SubjectPicker";
import { DueReviewLink, NotebookList, type NotebookItem } from "@/components/notebook/NotebookList";
import { cn } from "@/lib/utils";
import { describeDueBreakdown } from "@/lib/spaced-review";

export const metadata: Metadata = {
  title: "錯題管理",
  description: "依間隔複習與科目章節整理答錯與不確定題目，集中重做並追蹤訂正進度",
};

type MistakesTab = "mistakes" | "unsure";

function parseMistakesTab(raw: string | undefined): MistakesTab {
  return raw === "unsure" ? "unsure" : "mistakes";
}

export default async function MistakesPage(props: PageProps<"/mistakes">) {
  const searchParams = await props.searchParams;
  const legacyTarget = legacyMistakesRedirect("/mistakes", searchParams);
  if (legacyTarget) redirect(legacyTarget);

  const rawTab = typeof searchParams.tab === "string" ? searchParams.tab : undefined;
  const activeTab = parseMistakesTab(rawTab);
  const requested = typeof searchParams.subject === "string" ? searchParams.subject : null;

  // 原因篩選只用在錯題分頁；不合法的值當「全部」
  const reasonFilter =
    activeTab === "mistakes"
      ? parseMistakeReasonFilter(typeof searchParams.reason === "string" ? searchParams.reason : undefined)
      : "all";
  const reasonParam = mistakeReasonParam(reasonFilter);
  // 「錯 2 次以上」篩選（批次 30，做題統計的「頑固題」連過來）：只認 min=2，其他值當沒篩
  const minWrong = activeTab === "mistakes" && searchParams.min === "2" ? 2 : 0;

  const nextParams = new URLSearchParams();
  if (activeTab === "unsure") nextParams.set("tab", "unsure");
  if (requested) nextParams.set("subject", requested);
  if (reasonParam) nextParams.set("reason", reasonParam);
  if (minWrong) nextParams.set("min", String(minWrong));
  const nextQuery = nextParams.toString();
  const nextPath = nextQuery ? `/mistakes?${nextQuery}` : "/mistakes";
  const user = await getCurrentUser();
  if (!user) {
    return (
      <LoginRequiredPage
        title="錯題管理"
        icon={RotateCcw}
        heading="登入後使用錯題管理"
        description="答錯與標記不確定的題目會自動依科目與章節整理，並安排間隔複習提醒，方便集中重做與追蹤訂正進度。未登入仍可以瀏覽題目、知識頁與試答，只是不會記錄"
        next={nextPath}
      />
    );
  }

  const [index, devMode, schedule] = await Promise.all([
    loadNotebookIndex(activeTab),
    getDevMode(),
    loadReviewSchedule(),
  ]);
  const { subjects, countsBySubject, totals } = index;

  // 未指定科目或該科已清空時，預設落在最近答錯（或最近標記）的科目，不再硬停基護（Muse #5 定案 A）
  const subjectId =
    requested && (countsBySubject.get(requested) ?? 0) > 0
      ? requested
      : mostRecentSubject(index.metas, index.dateById, index.chapterById, countsBySubject, subjects);

  const ids = subjectId ? idsForSubject(index, subjectId) : [];
  const questions = ids.length > 0 ? await getQuestionsByIds(ids) : [];
  const byId = new Map(questions.map((q) => [q.id, q]));
  const items: NotebookItem[] = ids.flatMap((id) => {
    const question = byId.get(id);
    if (!question) return [];
    return [
      {
        question,
        wrongCount: index.history.get(id)?.wrongCount ?? 0,
        date: index.dateById.get(id) ?? null,
        marks: index.marksById.get(id) ?? 0,
        lastOption: index.lastOptionById.get(id),
      },
    ];
  });
  const groups = groupByChapter(items, index.chapterById).map((g) => ({
    chapterId: g.chapterId,
    label: g.label,
    items: g.items,
  }));

  const subject = subjects.find((s) => s.id === subjectId);
  const subjectName = subjectId === UNCATEGORIZED ? "未分類" : (subject?.name ?? "");
  const subjectHref = (id: string) => `/mistakes?subject=${encodeURIComponent(id)}`;
  const scopeQuery = subjectId ? `source=mistakes&subject=${encodeURIComponent(subjectId)}` : "";

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8">
      {/* 批次 32b #5：從做題頁離開回來時，作答寫入完成後重抓最新數字 */}
      <Card as="div" className="flex-1">
        <PageHeader
          title="錯題管理"
          className="mb-4"
        />

        {schedule.due.length > 0 && (
          <DueReviewLink
            subject={subjectId}
            className={cn(
              "mb-4 flex items-center justify-between gap-3 rounded-card bg-blue-light px-4 py-3 text-ui text-blue-ink transition-colors duration-(--dur-fast) hover:bg-blue-mid",
              FOCUS,
            )}
          >
            {/* 40-5：副標整個放到標題下一行，不在中間斷行 */}
            <span className="min-w-0">
              <span className="block font-semibold">今天該複習 {schedule.due.length} 題</span>
              <span className="mt-0.5 block text-meta text-ink">{describeDueBreakdown(schedule.due) ?? "錯題與不確定題依記憶間隔排程"}</span>
            </span>
            <span className="shrink-0 font-semibold">開始 →</span>
          </DueReviewLink>
        )}

        <AnswerReturnRefresh path="/mistakes" owner={user.id} />
        <UnsureCounts key={activeTab === "unsure" ? JSON.stringify([user.id, subjectId, ids]) : activeTab}>
          <Tabs
            label="錯題管理分類"
            idPrefix="mistakes-tab"
            value={activeTab}
            className="mb-1"
            tabs={[
              {
                value: "mistakes",
                href: "/mistakes",
                label: `錯題（${totals.mistakes}）`,
              },
              {
                value: "unsure",
                href: "/mistakes?tab=unsure",
                label: <UnsureLabel total={totals.unsure} />,
              },
            ]}
          />
          <p className="mb-4 text-meta text-ink-muted">全科按最近一次作答計算，錯題不含手滑</p>
          <div role="tabpanel" aria-labelledby={`mistakes-tab-${activeTab}`}>
            {!subjectId ? (
              activeTab === "unsure" ? (
                <EmptyState
                  icon={HelpCircle}
                  title="目前沒有標記不確定的題目"
                  action={
                    <LinkButton href="/quiz" variant="primary">
                      去刷題
                    </LinkButton>
                  }
                >
                  答對後按「不確定」（快捷鍵 U）的題目會列在這裡，並安排 1 天後再複習一次
                </EmptyState>
              ) : (
                <EmptyState
                  icon={CheckCircle2}
                  title="目前沒有錯題，繼續保持"
                  action={
                    <LinkButton href="/quiz" variant="primary">
                      去刷題
                    </LinkButton>
                  }
                >
                  答錯的題目會自動收錄到這裡，答對後自動移出
                </EmptyState>
              )
            ) : (
              <>
                {activeTab === "mistakes" && (
                  <WeakArticles articles={weakArticles([...index.dateById.keys()])} />
                )}
                <div className="mb-6">
                  {activeTab === "unsure" ? (
                    <UnsureSubjects subjects={subjects} counts={countsBySubject} selected={subjectId} />
                  ) : (
                    <SubjectPicker
                      subjects={subjects}
                      counts={countsBySubject}
                      selected={subjectId}
                      hrefFor={subjectHref}
                      responsive
                    />
                  )}
                </div>
                <div data-group={subject ? subjectGroup(subject) : undefined}>
                  <NotebookList
                    key={`${activeTab}-${subjectId}`}
                    source={activeTab}
                    subjectName={subjectName}
                    groups={groups}
                    reviewHref={`/quiz/review?${scopeQuery}`}
                    exportHref={`/print/questions?${scopeQuery}`}
                    userId={user.id}
                    devMode={devMode}
                    initialReason={reasonFilter}
                    initialMinWrong={minWrong}
                  />
                </div>
              </>
            )}
          </div>
        </UnsureCounts>
      </Card>
    </main>
  );
}
