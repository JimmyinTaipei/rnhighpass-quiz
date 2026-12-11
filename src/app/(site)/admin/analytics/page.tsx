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
import { dayInputValue, parsePeriod } from "@/lib/dashboard";
import { taipeiDay } from "@/lib/spaced-review";
import {
  ANALYTICS_RANGES,
  AdminAnalyticsShell,
  type AnalyticsCustomRange,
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

  // 自訂期間（批次 D 42-8，總覽與使用分頁）：資料庫函式只收「最近 N 天」，所以抓到起始日為止再依結束日截掉後面
  const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const customOn = searchParams.custom === "1" && (tab === "overview" || tab === "usage");
  const period = parsePeriod({ range: customOn ? "custom" : "30", from: str(searchParams.from), to: str(searchParams.to) });
  const today = taipeiDay(new Date());
  const custom: AnalyticsCustomRange | null = customOn
    ? {
        from: dayInputValue(Math.max(period.from ?? period.to, today - 364)),
        to: dayInputValue(period.to),
        min: dayInputValue(today - 364),
        max: dayInputValue(today),
      }
    : null;
  const queryDays = custom ? today - Math.max(period.from ?? period.to, today - 364) + 1 : days;
  const md = (key: string) => {
    const [, m, d] = key.split("-");
    return `${Number(m)}/${Number(d)}`;
  };
  const rangeText = custom ? `${md(custom.from)}–${md(custom.to)}` : `近 ${days} 天`;
  const upTo = <T extends { day: string }>(rows: T[]) => (custom ? rows.filter((r) => r.day <= custom.to) : rows);

  // 只查當前分頁需要的資料（每個分頁一組 RPC，不一次全跑）
  let error: string | null = null;
  let body: React.ReactNode = null;

  if (tab === "overview") {
    const d = await getAdminOverview(queryDays);
    error = d.error;
    body = <OverviewTab days={days} rangeText={rangeText} totals={d.totals} usage={upTo(d.usage)} signups30={d.signups30} />;
  } else if (tab === "usage") {
    const d = await getAdminUsage(queryDays);
    error = d.error;
    const view = searchParams.view === "week" ? "week" : "day";
    body = (
      <UsageTab
        base={BASE}
        days={days}
        custom={custom}
        rangeText={rangeText}
        view={view}
        signups={upTo(d.signups)}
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
    <AdminAnalyticsShell base={BASE} tab={tab} days={days} custom={custom} error={error}>
      {body}
    </AdminAnalyticsShell>
  );
}
