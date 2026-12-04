import { notFound } from "next/navigation";
import { getAllChapters, getSubjects } from "@/lib/data";
import { parseSittingFilter } from "@/lib/sitting-filter";
import { PracticeSetup } from "@/components/quiz/PracticeSetup";

/**
 * 開發用刷題頁預覽：/dev/practice(&subject=<id>)
 * 只在 next dev 存在，上線一律 404。正式的 /quiz 要登入，這裡不用登入，給截圖與改 UI 時檢查用。
 * 「沒做過／曾答錯」在這裡沒有作答紀錄，會當成全部沒做過
 */
export default async function DevPracticePreviewPage(props: PageProps<"/dev/practice">) {
  if (process.env.NODE_ENV !== "development") notFound();
  const searchParams = await props.searchParams;
  const [subjects, chapters] = await Promise.all([getSubjects(), getAllChapters()]);
  const wanted = typeof searchParams.subject === "string" ? searchParams.subject : undefined;
  const initialFilter = parseSittingFilter(searchParams);
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      <p className="mb-4 rounded-btn bg-warning-bg px-3 py-2 text-meta text-warning-ink">開發用預覽：不登入</p>
      <h1 className="text-display font-bold text-ink-strong">刷題</h1>
      <p className="mt-1 mb-5 text-ui text-ink-muted">
        選好條件，<span className="lg:hidden">下方</span>
        <span className="hidden lg:inline">右邊</span>會即時顯示符合的題數
      </p>
      <PracticeSetup
        subjects={subjects}
        chapters={chapters}
        initialSubject={subjects.some((s) => s.id === wanted) ? wanted : undefined}
        initialFilter={initialFilter}
      />
    </main>
  );
}
