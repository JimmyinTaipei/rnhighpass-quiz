import { notFound } from "next/navigation";
import { getDevMode } from "@/lib/dev-mode";
import {
  getAdminContent,
  getAdminOverview,
  getAdminPlans,
  getAdminSystem,
  getAdminUsage,
  getAllChapters,
  getQuestionMetaByIds,
  getSubjects,
} from "@/lib/data";
import { parseAdminTab } from "@/lib/admin-stats";
import {
  ANALYTICS_RANGES,
  AdminAnalyticsShell,
  ContentTab,
  OverviewTab,
  PlansTab,
  SystemTab,
  UsageTab,
} from "@/components/admin/AdminAnalyticsView";

// 刻意不設 metadata 標題：非 admin 拿到的 404 頁不應透露這裡有管理頁

const BASE = "/admin/analytics";

export default async function AdminAnalyticsPage(props: PageProps<"/admin/analytics">) {
  // 頁面門檻；資料本身在資料庫端還會再驗一次 admin(migration 0012、0025)
  if (!(await getDevMode())) notFound();

  const searchParams = await props.searchParams;
  const requested = Number(searchParams.days);
  const days = (ANALYTICS_RANGES as readonly number[]).includes(requested) ? requested : 30;
  const tab = parseAdminTab(searchParams.tab);

  // 只查當前分頁需要的資料（每個分頁一組 RPC，不一次全跑）
  let error: string | null = null;
  let body: React.ReactNode = null;

  if (tab === "overview") {
    const d = await getAdminOverview(days);
    error = d.error;
    body = <OverviewTab days={days} totals={d.totals} usage={d.usage} signups30={d.signups30} />;
  } else if (tab === "usage") {
    const d = await getAdminUsage(days);
    error = d.error;
    const view = searchParams.view === "week" ? "week" : "day";
    body = (
      <UsageTab
        base={BASE}
        days={days}
        view={view}
        signups={d.signups}
        retention={d.retention}
        inactivity={d.inactivity}
        loginOnly={d.loginOnly}
        users={d.users}
      />
    );
  } else if (tab === "plans") {
    const d = await getAdminPlans();
    error = d.error;
    body = <PlansTab stats={d.stats} dates={d.dates} />;
  } else if (tab === "content") {
    const [analytics, chapters, subjects] = await Promise.all([getAdminContent(days), getAllChapters(), getSubjects()]);
    error = analytics.error;
    const { heat, hardest } = analytics;
    const hardMeta = await getQuestionMetaByIds(hardest.map((h) => h.question_id));
    const metaById = new Map(hardMeta.map((m) => [m.id, m]));
    const chapterById = new Map(chapters.map((c) => [c.id, c]));
    const subjectById = new Map(subjects.map((s) => [s.id, s]));
    const chapterLabel = (id: number) => {
      const c = chapterById.get(id);
      if (!c) return `#${id}`;
      return `${subjectById.get(c.subject_id)?.name ?? ""} ${c.chapter_no} ${c.title}`;
    };

    // 各科熱度：把章節熱度加總到科目
    const subjectHeat = new Map<string, number>();
    for (const h of heat) {
      const sid = chapterById.get(h.chapter_id)?.subject_id;
      if (!sid) continue;
      subjectHeat.set(sid, (subjectHeat.get(sid) ?? 0) + h.answers);
    }
    const subjectRows = [...subjectHeat.entries()]
      .map(([id, answers]) => ({ name: subjectById.get(id)?.name ?? id, answers }))
      .sort((a, b) => b.answers - a.answers);

    body = (
      <ContentTab
        days={days}
        subjectRows={subjectRows}
        heat={heat.map((h) => ({
          chapterId: h.chapter_id,
          label: chapterLabel(h.chapter_id),
          answers: h.answers,
          users: h.users,
          accuracy: h.accuracy,
        }))}
        hardest={hardest.map((h) => {
          const m = metaById.get(h.question_id);
          return {
            questionId: h.question_id,
            source: m?.source_text ?? h.question_id,
            stem: (m?.stem ?? "").slice(0, 60),
            chapterId: m?.primary_chapter_id ?? null,
            users: h.users,
            wrongRate: h.wrong_rate,
          };
        })}
      />
    );
  } else {
    const d = await getAdminSystem();
    error = d.error;
    body = <SystemTab reports={d.reports} pending={d.pending} capacity={d.capacity} reportsHref="/admin/reports" />;
  }

  return (
    <AdminAnalyticsShell base={BASE} tab={tab} days={days} error={error}>
      {body}
    </AdminAnalyticsShell>
  );
}
