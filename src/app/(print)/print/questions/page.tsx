import { notFound } from "next/navigation";
import {
  dedupeTables,
  getChapter,
  getQuestionsByIds,
  getQuestionsByTopicIds,
  getSubject,
  getTableChapterCounts,
  getTablesForQuestions,
  getTopics,
} from "@/lib/data";
import { selectChapterTables } from "@/lib/table-placement";
import { requireUser } from "@/lib/auth";
import { crossIdsByTopic } from "@/lib/cross-placement";
import { scopeRangeLabel } from "@/lib/global-scope";
import { isFiltering, matchesSitting, parseSittingFilter } from "@/lib/sitting-filter";
import { parseNotebookSource, UNCATEGORIZED } from "@/lib/notebook";
import { idsForSubject, loadNotebookIndex } from "@/lib/notebook-data";
import type { ComparisonTable, Question } from "@/lib/types";
import { PrintToolbar } from "@/components/print/PrintToolbar";
import { answerLabel, PrintExplanation, PrintQuestion } from "@/components/print/PrintQuestion";
import { ComparisonTableView } from "@/components/tables/ComparisonTableView";
import { EmptyState, LinkButton } from "@/components/ui/primitives";

export const metadata = { title: "匯出題目" };

/** 勾選匯出的上限；也避免有人丟一個超長 id 清單進來 */
const MAX_IDS = 100;
const ID_RE = /^[\w-]{1,64}$/;

type AnswerMode = "inline" | "end" | "none";

export default async function PrintQuestionsPage(props: PageProps<"/print/questions">) {
  const sp = await props.searchParams;
  const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const source = str(sp.source);
  const answerMode: AnswerMode = str(sp.ans) === "end" ? "end" : str(sp.ans) === "none" ? "none" : "inline";
  const withTables = str(sp.tables) === "1";

  let questions: Question[] = [];
  let title = "";
  // 章節匯出時保留未篩梯次的整章題號與章節 ID，讓「相關比較表」與章節頁匯總規則一致
  let chapterTableCtx: { chapterId: number; fullQuestionIds: string[] } | null = null;

  if (source === "mistakes" || source === "favorites") {
    // 個人資料：一定要登入，而且題目清單由 server 依登入者計算
    const subjectId = str(sp.subject) ?? "";
    const self = `/print/questions?source=${source}&subject=${encodeURIComponent(subjectId)}`;
    await requireUser(self);
    const index = await loadNotebookIndex(parseNotebookSource(source));
    const ids = idsForSubject(index, subjectId);
    const byId = new Map((await getQuestionsByIds(ids)).map((q) => [q.id, q]));
    questions = ids.flatMap((id) => byId.get(id) ?? []);
    const name =
      subjectId === UNCATEGORIZED ? "未分類" : (index.subjects.find((s) => s.id === subjectId)?.name ?? "");
    title = `${source === "mistakes" ? "錯題管理" : "收藏本"}・${name}`;
  } else if (source === "chapter") {
    const chapterId = Number(str(sp.chapter));
    if (!Number.isInteger(chapterId)) notFound();
    const chapter = await getChapter(chapterId);
    if (!chapter) notFound();
    const [subject, topics] = await Promise.all([getSubject(chapter.subject_id), getTopics(chapterId)]);
    // xchap=1:含跨章收錄題(規格 A 第六節)，每節接在主章題後面
    const withCross = str(sp.xchap) === "1";
    const crossIds = withCross ? crossIdsByTopic(chapter.full_title, topics) : new Map<number, string[]>();
    const [all, crossPool] = await Promise.all([
      getQuestionsByTopicIds(topics.map((t) => t.id)),
      getQuestionsByIds([...crossIds.values()].flat()),
    ]);
    const crossById = new Map(crossPool.map((q) => [q.id, q]));
    // 依章節內的主題順序，與閱讀頁一致
    const mainByTopic = new Map<number, Question[]>();
    for (const q of [...all].sort((a, b) => a.id.localeCompare(b.id))) {
      if (q.topic_id == null) continue;
      mainByTopic.set(q.topic_id, [...(mainByTopic.get(q.topic_id) ?? []), q]);
    }
    const seen = new Set<string>();
    questions = topics
      .flatMap((t) => [...(mainByTopic.get(t.id) ?? []), ...(crossIds.get(t.id) ?? []).flatMap((id) => crossById.get(id) ?? [])])
      .filter((q) => !seen.has(q.id) && (seen.add(q.id), true));
    const fullQuestionIds = questions.map((q) => q.id);
    chapterTableCtx = { chapterId, fullQuestionIds };
    // from／to：章節頁目前的梯次範圍（D-1），只匯出範圍內的題，標題註明範圍
    const sitting = parseSittingFilter(sp);
    const ranged = isFiltering(sitting);
    if (ranged) questions = questions.filter((q) => matchesSitting(q, sitting));
    title = `${subject?.name ?? ""} ${chapter.chapter_no} ${chapter.title}${withCross ? "（含跨章收錄）" : ""}${ranged ? `・${scopeRangeLabel(sitting)}` : ""}`;
  } else if (source === "ids") {
    // 題目本身是公開內容，不需要登入；只做格式與數量限制
    const ids = (str(sp.ids) ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => ID_RE.test(s))
      .slice(0, MAX_IDS);
    const byId = new Map((await getQuestionsByIds(ids)).map((q) => [q.id, q]));
    questions = ids.flatMap((id) => byId.get(id) ?? []);
    title = "自選題目";
  } else {
    notFound();
  }

  let tables: ComparisonTable[] = [];
  if (withTables && questions.length > 0) {
    if (chapterTableCtx) {
      const [fullByQ, counts] = await Promise.all([
        getTablesForQuestions(chapterTableCtx.fullQuestionIds),
        getTableChapterCounts(),
      ]);
      const allowedIds = new Set(
        selectChapterTables(fullByQ, chapterTableCtx.chapterId, counts).map((t) => t.id),
      );
      const shownIds = new Set(questions.map((q) => q.id));
      const shownByQ = new Map(
        [...fullByQ.entries()].filter(([qid]) => shownIds.has(qid)),
      );
      tables = dedupeTables(shownByQ).filter((t) => allowedIds.has(t.id));
    } else {
      tables = dedupeTables(await getTablesForQuestions(questions.map((q) => q.id)));
    }
  }

  // 工具列的選項連結：保留其他參數，只換一個
  const hrefWith = (key: string, value: string) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string") q.set(k, v);
    q.set(key, value);
    return `/print/questions?${q.toString()}`;
  };
  const today = new Date().toLocaleDateString("zh-TW", { timeZone: "Asia/Taipei" });

  return (
    <>
      <style>{`@page { size: A4; margin: 14mm 12mm; }`}</style>
      <PrintToolbar
        title={`匯出 PDF・${questions.length} 題`}
        options={[
          {
            label: "答案與詳解",
            choices: [
              { label: "每題後面", href: hrefWith("ans", "inline"), active: answerMode === "inline" },
              { label: "附在文末", href: hrefWith("ans", "end"), active: answerMode === "end" },
              { label: "不附（空白考卷）", href: hrefWith("ans", "none"), active: answerMode === "none" },
            ],
          },
          {
            label: "相關比較表",
            choices: [
              { label: "不附", href: hrefWith("tables", "0"), active: !withTables },
              { label: "附在最後", href: hrefWith("tables", "1"), active: withTables },
            ],
          },
        ]}
      />
      <div className="mx-auto max-w-4xl px-4 py-6 print:max-w-none print:p-0">
        <header className="mb-4 border-b-2 border-blue-deep pb-2">
          <h1 className="text-title font-bold text-blue-deep">{title}</h1>
          <p className="text-xs text-ink-muted">
            多保命護理測驗・共 {questions.length} 題・{today}
          </p>
        </header>

        {questions.length === 0 ? (
          <EmptyState
            title="沒有題目可以匯出"
            action={
              <LinkButton href={source === "favorites" ? "/favorites" : "/mistakes"} variant="gray">
                {source === "favorites" ? "回收藏本" : "回錯題管理"}
              </LinkButton>
            }
          >
            請重新從章節頁、錯題管理或收藏本選擇要匯出的題目
          </EmptyState>
        ) : (
          questions.map((q, i) => (
            <PrintQuestion key={q.id} question={q} no={i + 1} showAnswer={answerMode === "inline"} />
          ))
        )}

        {answerMode === "end" && questions.length > 0 && (
          <section className="break-before-page pt-4">
            <h2 className="mb-3 text-title font-bold text-blue-deep">答案</h2>
            <div className="mb-6 grid grid-cols-5 gap-x-4 gap-y-1 text-sm tabular-nums sm:grid-cols-10">
              {questions.map((q, i) => (
                <span key={q.id}>
                  <span className="text-ink-muted">{i + 1}.</span> {answerLabel(q)}
                </span>
              ))}
            </div>
            <h2 className="mb-2 text-title font-bold text-blue-deep">詳解</h2>
            {questions.map((q, i) => (
              <div key={q.id} className="break-inside-avoid border-b border-line py-2 text-sm">
                <p className="font-bold text-blue-deep">
                  {i + 1}. 答案 {answerLabel(q)}
                  <span className="ml-2 text-xs font-normal text-ink-muted">{q.source_text}</span>
                </p>
                <PrintExplanation question={q} />
              </div>
            ))}
          </section>
        )}

        {tables.length > 0 && (
          <section className="break-before-page pt-4">
            <h2 className="mb-3 text-title font-bold text-blue-deep">相關比較表</h2>
            <div className="space-y-6">
              {tables.map((t) => (
                <div key={t.id} className="break-inside-avoid">
                  <h3 className="mb-2 text-ui font-bold text-blue-deep">{t.title}</h3>
                  <ComparisonTableView table={t} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
