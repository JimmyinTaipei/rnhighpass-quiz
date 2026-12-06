import Link from "next/link";
import { ListChecks } from "lucide-react";
import { buttonClass } from "@/components/ui/primitives";
import type { Subject } from "@/lib/types";
import { groupSubjects, subjectGroup } from "@/lib/subject-groups";
import { subjectIcon } from "./subject-icons";
import { ProgressMeter } from "./ProgressMeter";
import { MAIN_COUNT_NOTE, questionCountText } from "@/lib/question-sets";
import { SubjectLink } from "./SubjectLink";

interface SubjectGridProps {
  subjects: Subject[];
  title: string;
  /** 產生每個科目卡的連結，例如 /subjects/xxx 或 /quiz/xxx */
  hrefFor: (subject: Subject) => string;
  /** 標題下方、科目清單上方的額外內容(例如 /quiz 的模擬考入口、「繼續上次」) */
  intro?: React.ReactNode;
  /**
   * 閱讀流程用：點科目直接進「上次讀到的 Ch」。
   * /quiz 不開，因為測驗要先選範圍，不該跳過設定頁。
   */
  rememberPosition?: boolean;
  /**
   * 科目頁用：卡片右側多一個「刷題」鈕(到刷題頁並選好該科)。
   * 同一科「讀」與「練」只有一個入口，不必再去另一頁找同一張科目格子。
   */
  practiceHrefFor?: (subject: Subject) => string;
  /** 科目頁用：每科章數與主章題數(規格 A 的 S2)，卡片顯示一行＋登入後的進度條 */
  stats?: Record<string, { chapters: number; questions: number }>;
}

/**
 * /subjects 與 /quiz 共用的科目總覽。
 *
 * 間距刻意壓得比站內其他頁緊，而且 4 欄的斷點從 xl(1280) 降到 lg(1024)：
 * 這一頁的用途是「一眼看完 11 科再選一科」，要捲動才看得到後面幾科就失去意義了。
 * 13" 筆電(Safari 內容區約 830–870px)下全部內容約 750–780px，剛好一屏。
 *
 * 顏色機制：每個考科大類的 <section> 掛上 data-group，底下的
 * text-subj-deep / border-subj-accent 等 class 就會解析到該組顏色
 * (定義在 globals.css)，所以同一份 markup 能呈現五種配色。
 */
export function SubjectGrid({
  subjects,
  title,
  hrefFor,
  intro,
  rememberPosition = false,
  practiceHrefFor,
  stats,
}: SubjectGridProps) {
  const groups = groupSubjects(subjects);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5">
      <h1 className="max-md:sr-only mb-1 text-display font-bold text-strong">{title}</h1>
      {stats && <p className="mb-4 text-meta text-ink-muted">{MAIN_COUNT_NOTE}</p>}
      {!stats && <div className="mb-3" />}
      {intro}
      {groups.map((g) => (
        <section key={g.id} data-group={g.id} className="mb-5">
          <div className="mb-2 flex items-center gap-3">
            <span className="h-6 w-1.5 rounded-full bg-subj-accent" />
            <h2 className="text-title font-bold text-subj-deep">{g.label}</h2>
            <span className="text-meta text-ink-muted">{g.subjects.length} 科</span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {g.subjects.map((s) => {
              const Icon = subjectIcon(s.name);
              // 不放大、不浮起：hover 只加深陰影，按下時變淡(iOS 的按壓回饋)
              // 有統計時卡片三行(科名／章數題數／進度)，「刷題」只佔科名那一行的右側，下面兩行用滿寬度
              const cardClass = `group flex ${stats ? "items-start" : "items-center"} gap-3 rounded-card border border-line bg-card px-3 py-2.5 transition-colors duration-200 hover:bg-hover active:opacity-70 ${
                practiceHrefFor && !stats ? "pr-24" : ""
              }`;
              const inner = (
                <>
                  {/* icon 方塊：平時淺色底＋深色線條；hover 時疊上的漸層層淡入、線條轉白。
                      漸層放在獨立的一層用 opacity 切換，因為背景色無法直接過渡成漸層 */}
                  {/* iOS app 圖示的圓角方塊(約 22.5% 圓角) */}
                  <span className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-btn bg-subj-light">
                    <span className="subj-tile-hover absolute inset-0 bg-linear-to-b from-subj-mid to-subj-accent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    <Icon
                      size={22}
                      strokeWidth={1.75}
                      className="relative text-subj-deep transition-colors duration-300 group-hover:text-on-deep"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-body font-semibold text-ink-strong ${practiceHrefFor && stats ? "min-h-8 pr-20 leading-8" : ""}`}>{s.name}</span>
                    {stats?.[s.id] && (
                      <>
                        <span className="block text-meta text-ink-muted tabular-nums">
                          {stats[s.id].chapters} 章・{questionCountText("S2", stats[s.id].questions)}
                        </span>
                        <ProgressMeter subjectId={s.id} total={stats[s.id].questions} label={s.name} className="mt-1" />
                      </>
                    )}
                  </span>
                </>
              );

              const card = rememberPosition ? (
                <SubjectLink
                  key={s.id}
                  subjectId={s.id}
                  fallbackHref={hrefFor(s)}
                  data-group={subjectGroup(s)}
                  className={cardClass}
                >
                  {inner}
                </SubjectLink>
              ) : (
                <Link
                  key={s.id}
                  href={hrefFor(s)}
                  data-group={subjectGroup(s)}
                  className={cardClass}
                >
                  {inner}
                </Link>
              );
              if (!practiceHrefFor) return card;
              // 兩個連結不能巢狀，所以「刷題」疊在卡片右側，而不是放在卡片連結裡面
              return (
                <div key={s.id} data-group={subjectGroup(s)} className="relative">
                  {card}
                  <Link
                    href={practiceHrefFor(s)}
                    // pillBase 帶 relative(擴點擊範圍用)，這裡要蓋過成 absolute
                    className={`${buttonClass({ variant: "soft" })} absolute! right-3 ${stats ? "top-2.5" : "top-1/2 -translate-y-1/2"}`}
                  >
                    <ListChecks size={14} /> 刷題
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </main>
  );
}
