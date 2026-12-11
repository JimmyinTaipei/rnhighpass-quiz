"use client";

// /dev/ui：UI system 展示頁(docs/網站/UI/設計規範.md)。每個元件的每種狀態都放這裡；
// 新增元件時先加到這裡，再拿去頁面用。只在本機 dev 開得到。

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { BookOpen, Copy, Download, FileText, Inbox, MoreHorizontal, Pencil, Play, Share2, Star, Trash2 } from "lucide-react";
import { ExamEndedBanner, SchoolEndedBanner } from "@/components/plan/PlanLifecycle";
import { BarPlot } from "@/components/ui/bar-chart";
import { Hint } from "@/components/ui/Hint";
import { PageLoader } from "@/components/ui/PageLoader";
import { Skeleton, SkeletonCard } from "@/components/ui/Skeleton";
import { Segmented, Tabs } from "@/components/ui/controls";
import { Dialog, Menu, Sheet, ToastProvider, useToast } from "@/components/ui/overlays";
import { DashCard, DashCardTitle } from "@/components/ui/dash-card";
import { CountLabel, PageHeader } from "@/components/ui/page";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Chip,
  Disclosure,
  EmptyState,
  IconButton,
  LinkButton,
  ListCard,
  ListRow,
  Notice,
  OptionRow,
  ProgressBar,
  SearchField,
  SectionTitle,
  Select,
  Spinner,
  Stat,
  Switch,
  Textarea,
  TextField,
  type ButtonVariant,
  type OptionState,
  type Tone,
} from "@/components/ui/primitives";

const SUBJECT_GROUPS_DEMO = [
  { code: "BM", name: "基礎醫學" },
  { code: "FA", name: "基本護理學與護理行政" },
  { code: "MS", name: "內外科護理學" },
  { code: "OP", name: "產兒科護理學" },
  { code: "PC", name: "精神與社區衛生護理學" },
];
/** Tailwind 只產生原始碼裡完整出現的 class，不能用 `bg-subj-${k}` 拼 */
const SUBJ_SWATCH = ["bg-subj-light", "bg-subj-mid", "bg-subj-accent", "bg-subj-deep", "bg-subj-ink"];

const SECTIONS = [
  ["colors", "色彩與對比"],
  ["type", "字級"],
  ["shape", "形狀與尺寸"],
  ["buttons", "按鈕"],
  ["badges", "標籤與膠囊"],
  ["cards", "卡片與清單"],
  ["options", "選項列"],
  ["switches", "切換"],
  ["forms", "表單"],
  ["progress", "進度與數字"],
  ["states", "載入、空白、提示"],
  ["overlays", "浮層"],
  ["page", "頁首與題數"],
] as const;

/** UI 對照庫的網址：本機 /dev/ui，正式站管理者在 /admin/ui（12-11），iframe 與樣式連結跟著所在頁面走 */
export function useUiBase(): string {
  return usePathname().startsWith("/admin") ? "/admin/ui" : "/dev/ui";
}

export function UiGallery({ frame, previewTheme }: { frame: boolean; previewTheme?: "light" | "dark" }) {
  const base = useUiBase();
  const [view, setView] = useState<"all" | "theme" | "split">("all");

  // iframe 並排預覽用：只覆寫這個 iframe 的 <html data-theme>，不動 localStorage／cookie
  useLayoutEffect(() => {
    if (!previewTheme) return;
    const el = document.documentElement;
    el.dataset.themePreview = previewTheme;
    el.setAttribute("data-theme", previewTheme);
    return () => {
      delete el.dataset.themePreview;
    };
  }, [previewTheme]);

  return (
    <ToastProvider>
      <div className={view === "theme" && !frame ? "mx-auto w-full max-w-none px-4 py-6 sm:px-6" : "mx-auto w-full max-w-5xl px-4 py-6 sm:px-6"}>
        {!frame && (
          <>
            <PageHeader
              title="UI 對照庫"
              subtitle="開發・UI system"
              description="UI system 的所有 token 與元件。新畫面只用這裡有的元件組；缺元件時先加元件、加到這一頁、在 docs/網站/UI/設計規範.md 補一列，再拿去用"
              actions={
                <Segmented
                  label="檢視"
                  value={view}
                  onChange={setView}
                  options={[
                    { value: "all", label: "全部" },
                    { value: "theme", label: "淺／深並排" },
                    { value: "split", label: "390px 並排" },
                  ]}
                />
              }
            />
            {view === "all" && (
              <nav aria-label="本頁目錄" className="mb-8 flex flex-wrap gap-2">
                {SECTIONS.map(([id, label]) => (
                  <Chip key={id} selected={false} href={`#${id}`}>
                    {label}
                  </Chip>
                ))}
                <Chip selected={false} href={`${base}?style=outlined`}>
                  下拉選單對照(舊)
                </Chip>
              </nav>
            )}
          </>
        )}
        {view === "theme" && !frame ? <ThemeSplitView /> : view === "split" && !frame ? <SplitView /> : <AllSections />}
      </div>
    </ToastProvider>
  );
}

/** 淺色與深色各放進一個 iframe 並排比較，兩邊各自量測即時對比值 */
function ThemeSplitView() {
  const base = useUiBase();
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <figure className="min-w-0">
        <figcaption className="mb-2 text-meta font-medium text-ink-muted">淺色（data-theme=&quot;light&quot;）</figcaption>
        <iframe
          title="淺色預覽"
          src={`${base}?frame=1&theme=light`}
          className="h-[80dvh] w-full rounded-card border border-line bg-page"
        />
      </figure>
      <figure className="min-w-0">
        <figcaption className="mb-2 text-meta font-medium text-ink-muted">深色（data-theme=&quot;dark&quot;）</figcaption>
        <iframe
          title="深色預覽"
          src={`${base}?frame=1&theme=dark`}
          className="h-[80dvh] w-full rounded-card border border-line bg-page"
        />
      </figure>
    </div>
  );
}

/** 同一頁放進兩個 iframe：手機 390px 與寬版，媒體查詢才會照各自的寬度生效 */
function SplitView() {
  const base = useUiBase();
  return (
    <div className="flex items-start gap-4 overflow-x-auto">
      <figure className="shrink-0">
        <figcaption className="mb-2 text-meta text-ink-muted">390px(iPhone)</figcaption>
        <iframe title="390px 預覽" src={`${base}?frame=1`} className="h-[80dvh] w-[390px] rounded-card bg-page" />
      </figure>
      <figure className="min-w-[48rem] flex-1">
        <figcaption className="mb-2 text-meta text-ink-muted">寬版</figcaption>
        <iframe title="寬版預覽" src={`${base}?frame=1`} className="h-[80dvh] w-full rounded-card bg-page" />
      </figure>
    </div>
  );
}

function Section({ id, title, children, note }: { id: string; title: string; children: ReactNode; note?: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="mb-12 scroll-mt-6">
      <h2 id={`${id}-h`} className="mb-1 text-title font-semibold text-ink-strong">
        {title}
      </h2>
      {note && <p className="mb-4 max-w-(--measure) text-meta text-ink-muted">{note}</p>}
      <div className={note ? "" : "mt-4"}>{children}</div>
    </section>
  );
}

function Demo({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <div className="mb-2 font-mono text-meta text-ink-muted">{label}</div>
      {children}
    </div>
  );
}

function AllSections() {
  return (
    <>
      <ColorsSection />
      <TypeSection />
      <ShapeSection />
      <ButtonsSection />
      <BadgesSection />
      <CardsSection />
      <OptionsSection />
      <SwitchesSection />
      <FormsSection />
      <ProgressSection />
      <StatesSection />
      <PlanBannersSection />
      <OverlaysSection />
      <PageSection />
    </>
  );
}

// ---------- 色彩與對比 ----------

type Rgba = [number, number, number, number];

function parseColor(value: string): Rgba | null {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "black"; // 先重設，認不得的色彩字串才不會沿用上一次的值
  ctx.fillStyle = value; // 瀏覽器把任何 CSS 色彩正規化成 #rrggbb 或 rgba()
  const s = ctx.fillStyle;
  if (s.startsWith("#")) return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), 1];
  const m = s.match(/[\d.]+/g);
  return m ? [Number(m[0]), Number(m[1]), Number(m[2]), m[3] != null ? Number(m[3]) : 1] : null;
}
function over(top: Rgba, under: Rgba): Rgba {
  const a = top[3];
  return [top[0] * a + under[0] * (1 - a), top[1] * a + under[1] * (1 - a), top[2] * a + under[2] * (1 - a), 1];
}
function luminance([r, g, b]: Rgba) {
  const f = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrast(a: Rgba, b: Rgba) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
function toHex([r, g, b]: Rgba) {
  return "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();
}

/** 量一個元素實際的前景與底色(半透明的底疊在 base 上)，算對比；切換淺／深色時自動重量 */
function useMeasured(base: "card" | "page" = "card") {
  const ref = useRef<HTMLDivElement>(null);
  const [result, setResult] = useState<{ ratio: number; fg: string; bg: string } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const cs = getComputedStyle(el);
      const appleRoot = el.closest<HTMLElement>('[data-ui="apple"]') ?? document.querySelector<HTMLElement>('[data-ui="apple"]') ?? document.body;
      const baseColor = parseColor(getComputedStyle(appleRoot).getPropertyValue(base === "card" ? "--color-card" : "--color-page")) ?? [255, 255, 255, 1];
      const bg = parseColor(cs.backgroundColor);
      const fgRaw = parseColor(el.dataset.measure === "border" ? cs.borderTopColor : cs.color);
      if (!bg || !fgRaw) return;
      const bgSolid = over(bg, baseColor);
      const fg = over(fgRaw, bgSolid);
      setResult({ ratio: contrast(fg, bgSolid), fg: toHex(fg), bg: toHex(bgSolid) });
    };
    measure();
    const mo = new MutationObserver(() => requestAnimationFrame(measure));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onMq = () => requestAnimationFrame(measure);
    mq.addEventListener("change", onMq);
    return () => {
      mo.disconnect();
      mq.removeEventListener("change", onMq);
    };
  }, [base]);
  return { ref, result };
}

function ContrastRow({ fg, bg, min, base = "card", border, label }: { fg: string; bg: string; min: number; base?: "card" | "page"; border?: boolean; label?: string }) {
  const { ref, result } = useMeasured(base);
  const pass = result ? result.ratio >= min : null;
  return (
    <li className="flex items-center gap-3 py-2">
      <div
        ref={ref}
        data-measure={border ? "border" : "text"}
        className={`flex h-10 w-28 shrink-0 items-center justify-center rounded-btn text-ui font-medium ${bg} ${border ? `border-2 ${fg}` : fg}`}
      >
        {border ? "" : "文字 Aa"}
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-mono text-meta text-ink-strong">
          {label ?? `${fg} on ${bg}`}
        </div>
        <div className="font-mono text-meta text-ink-muted">{result ? `${result.fg} / ${result.bg}` : "…"}</div>
      </div>
      <div className="shrink-0 text-right">
        <div className="text-ui font-semibold tabular-nums text-ink-strong">{result ? `${result.ratio.toFixed(2)}:1` : "…"}</div>
        {pass != null && <Badge tone={pass ? "correct" : "incorrect"}>{pass ? `≥ ${min} 合格` : `< ${min}`}</Badge>}
      </div>
    </li>
  );
}

const SWATCHES: [string, string][] = [
  ["bg-page", "頁面底"],
  ["bg-card", "卡片"],
  ["bg-sidebar", "側欄"],
  ["bg-hover", "滑過、按下"],
  ["bg-inset", "卡片裡的內嵌區塊"],
  ["bg-row", "卡片裡的列"],
  ["bg-fill", "灰底按鈕、標籤"],
  ["bg-fill-strong", "灰底按鈕 hover"],
  ["bg-line", "分隔線(裝飾)"],
  ["bg-line-strong", "輸入框外框"],
  ["bg-blue-light", "品牌藍 淺"],
  ["bg-blue-mid", "主要按鈕"],
  ["bg-blue-accent", "進度條、圖示"],
  ["bg-blue-deep", "連結、選中"],
  ["bg-blue-ink", "淺藍底上的字"],
  ["bg-correct", "答對色塊"],
  ["bg-correct-bg", "答對底"],
  ["bg-incorrect", "答錯色塊"],
  ["bg-incorrect-bg", "答錯底"],
  ["bg-incorrect-strong", "自己選錯的選項"],
  ["bg-warning", "警示色塊"],
  ["bg-warning-bg", "警示底"],
  ["bg-favorite", "收藏星號"],
];

function ColorsSection() {
  return (
    <Section id="colors" title="色彩與對比" note="數字是此刻瀏覽器實際算出的值(主站 [data-ui=apple] 的值)。改 globals.css 的顏色後回來看這一區，全部要合格">
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {SWATCHES.map(([cls, label]) => (
          <div key={cls} className="min-w-0">
            <div className={`h-12 rounded-btn border border-line ${cls}`} />
            <div className="mt-1 truncate font-mono text-meta text-ink-strong">{cls.replace("bg-", "")}</div>
            <div className="truncate text-meta text-ink-muted">{label}</div>
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card padding="sm">
          <SectionTitle>文字 ≥ 4.5:1</SectionTitle>
          <ul className="divide-y divide-line">
            <ContrastRow fg="text-ink-strong" bg="bg-card" min={4.5} />
            <ContrastRow fg="text-ink" bg="bg-card" min={4.5} />
            <ContrastRow fg="text-ink-muted" bg="bg-card" min={4.5} />
            <ContrastRow fg="text-ink-muted" bg="bg-page" base="page" min={4.5} />
            <ContrastRow fg="text-ink-muted" bg="bg-row" min={4.5} />
            <ContrastRow fg="text-blue-deep" bg="bg-card" min={4.5} label="text-blue-deep on bg-card（知識頁連結）" />
            <ContrastRow fg="text-blue-deep" bg="bg-page" base="page" min={4.5} label="text-blue-deep on bg-page（知識頁展開鈕）" />
            <ContrastRow fg="text-blue-deep" bg="bg-blue-light" min={4.5} />
            <ContrastRow fg="text-blue-ink" bg="bg-blue-mid" min={4.5} />
            <ContrastRow fg="text-blue-ink" bg="bg-blue-accent" min={4.5} />
            <ContrastRow fg="text-on-deep" bg="bg-blue-deep" min={4.5} />
            <ContrastRow fg="text-lightbox-ink" bg="bg-lightbox/85" min={4.5} label="text-lightbox-ink on bg-lightbox/85（圖片放大標籤）" />
            <ContrastRow fg="text-correct-ink" bg="bg-correct-bg" min={4.5} />
            <ContrastRow fg="text-incorrect-ink" bg="bg-incorrect-bg" min={4.5} />
            <ContrastRow fg="text-incorrect-ink" bg="bg-incorrect-strong" min={4.5} />
            <ContrastRow fg="text-warning-ink" bg="bg-warning-bg" min={4.5} />
            <ContrastRow fg="text-warning-ink" bg="bg-sidebar" min={4.5} />
            <ContrastRow fg="text-incorrect-ink" bg="bg-sidebar" min={4.5} />
            <ContrastRow fg="text-ink" bg="bg-fill" min={4.5} />
          </ul>
        </Card>
        <div className="space-y-6">
          <Card padding="sm">
            <SectionTitle>框線與圖示 ≥ 3:1</SectionTitle>
            <ul className="divide-y divide-line">
              <ContrastRow fg="border-line-strong" bg="bg-card" border min={3} label="border-line-strong on bg-card" />
              <ContrastRow fg="text-blue-accent" bg="bg-card" min={3} label="text-blue-accent(圖示) on bg-card" />
              <ContrastRow fg="text-correct" bg="bg-correct-bg" min={3} label="text-correct(圖示) on bg-correct-bg" />
              <ContrastRow fg="text-incorrect-ink" bg="bg-incorrect-strong" min={3} label="text-incorrect-ink(選錯圖示) on incorrect-strong" />
              <ContrastRow fg="text-incorrect" bg="bg-incorrect-strong" min={3} label="text-incorrect on incorrect-strong(題卡現況，不合格)" />
            </ul>
          </Card>
          <Card padding="sm">
            <SectionTitle>五考科色(subj-*，依 [data-group])</SectionTitle>
            <ul className="divide-y divide-line">
              {SUBJECT_GROUPS_DEMO.map((g) => (
                <li key={g.code} data-group={g.code} className="py-2">
                  <div className="mb-1 flex items-center gap-2">
                    {SUBJ_SWATCH.map((cls) => (
                      <span key={cls} className={`size-6 rounded-chip border border-line ${cls}`} title={cls.replace("bg-", "")} />
                    ))}
                    <span className="text-meta text-ink-strong">
                      {g.code} {g.name}
                    </span>
                  </div>
                  <ul>
                    <ContrastRow fg="text-subj-deep" bg="bg-card" min={4.5} label={`${g.code} subj-deep on card`} />
                    <ContrastRow fg="text-subj-ink" bg="bg-subj-mid" min={4.5} label={`${g.code} subj-ink on subj-mid`} />
                    <ContrastRow fg="text-subj-ink" bg="bg-subj-light" min={4.5} label={`${g.code} subj-ink on subj-light(soft 按鈕、科目標籤)`} />
                    <ContrastRow fg="text-subj-deep" bg="bg-subj-light" min={3} label={`${g.code} subj-deep on subj-light(現有淡色科目膠囊，只到 3:1)`} />
                  </ul>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </Section>
  );
}

// ---------- 字級、形狀 ----------

const TYPE_SCALE: [string, string, string][] = [
  ["text-meta", "13px", "來源、標籤、輔助說明"],
  ["text-ui", "15px", "按鈕、清單、表單"],
  ["text-base", "16px", "輸入框(低於 16px iOS 會放大頁面)"],
  ["text-body", "17px", "題幹、詳解、知識頁內文"],
  ["text-title", "20px", "區塊標題"],
  ["text-display", "24px", "頁面標題、大數字"],
  ["text-hero", "30px", "只給首頁與章節頁大標"],
];

function TypeSection() {
  return (
    <Section id="type" title="字級" note="字重只用 font-normal、font-medium、font-semibold、font-bold(頁面標題)">
      <Card padding="sm">
        <ul className="divide-y divide-line">
          {TYPE_SCALE.map(([cls, px, use]) => (
            <li key={cls} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-3">
              <span className="w-28 shrink-0 font-mono text-meta text-ink-muted">
                {cls} {px}
              </span>
              <span className={`${cls} min-w-0 flex-1 text-ink-strong`}>糖尿病酮酸中毒 DKA 的護理 123</span>
              <span className="w-full text-meta text-ink-muted sm:w-auto">{use}</span>
            </li>
          ))}
        </ul>
      </Card>
    </Section>
  );
}

function ShapeSection() {
  return (
    <Section id="shape" title="形狀與尺寸" note="主站圓角是 Apple 風格的值(卡片 16、按鈕 10)；按鈕與膠囊一律 rounded-full。陰影只有浮層用 shadow-pop">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          ["rounded-card", "卡片"],
          ["rounded-btn", "選項列、輸入框"],
          ["rounded-chip", "小方框、勾選框"],
          ["rounded-full", "按鈕、膠囊"],
        ].map(([cls, use]) => (
          <Demo key={cls} label={cls}>
            <div className={`flex h-16 items-center justify-center bg-blue-light text-meta text-blue-ink ${cls}`}>{use}</div>
          </Demo>
        ))}
        <Demo label="shadow-pop">
          <div className="flex h-16 items-center justify-center rounded-card bg-card text-meta text-ink shadow-pop">浮層</div>
        </Demo>
        <Demo label="min-h-(--tap)">
          <div className="flex min-h-(--tap) items-center justify-center rounded-btn border border-dashed border-line-strong text-meta text-ink">可點 44／觸控 48</div>
        </Demo>
        <Demo label="min-h-(--option-h)">
          <div className="flex min-h-(--option-h) items-center justify-center rounded-btn border border-dashed border-line-strong text-meta text-ink">選項列 56／60</div>
        </Demo>
        <Demo label="max-w-(--measure)">
          <div className="flex h-16 items-center justify-center rounded-btn border border-dashed border-line-strong text-meta text-ink">內文欄寬 40rem</div>
        </Demo>
      </div>
    </Section>
  );
}

// ---------- 按鈕 ----------

const VARIANTS: [ButtonVariant, string][] = [
  ["primary", "開始測驗"],
  ["subject", "練本章"],
  ["soft", "看考點總覽"],
  ["gray", "匯出 PDF"],
  ["danger", "清除紀錄"],
  ["plain", "取消"],
];

function ButtonsSection() {
  const [loading, setLoading] = useState(false);
  return (
    <Section id="buttons" title="按鈕" note="一個畫面只有一顆 primary 或 subject。動作用 Button、跳頁用 LinkButton。subject 與 soft 依外層 [data-group] 換科目色(這裡示範內外科)">
      <div className="space-y-6">
        <Card padding="sm" data-group="MS">
          <div className="grid gap-4 sm:grid-cols-2">
            <Demo label='size="md"(外觀 32px，點擊範圍 44px)'>
              <div className="flex flex-wrap gap-3" data-group="MS">
                {VARIANTS.map(([v, t]) => (
                  <Button key={v} variant={v}>
                    {t}
                  </Button>
                ))}
              </div>
            </Demo>
            <Demo label='size="lg"(首頁、空狀態)'>
              <div className="flex flex-wrap gap-3" data-group="MS">
                <Button size="lg" variant="primary" icon={Play}>
                  開始測驗
                </Button>
                <Button size="lg" variant="gray">
                  稍後再說
                </Button>
              </div>
            </Demo>
            <Demo label="icon／iconEnd">
              <div className="flex flex-wrap gap-3">
                <Button variant="gray" icon={Download}>
                  匯出 PDF
                </Button>
                <Button variant="primary" iconEnd={Share2}>
                  分享
                </Button>
              </div>
            </Demo>
            <Demo label="disabled／loading">
              <div className="flex flex-wrap gap-3">
                <Button variant="primary" disabled>
                  開始測驗
                </Button>
                <Button variant="gray" loading={loading} onClick={() => setLoading(true)} onBlur={() => setLoading(false)}>
                  {loading ? "儲存中" : "按我看 loading"}
                </Button>
              </div>
            </Demo>
            <Demo label="LinkButton(跳頁)">
              <div className="flex flex-wrap gap-3">
                <LinkButton href="#buttons" variant="primary">
                  前往章節
                </LinkButton>
                <LinkButton href="#buttons" variant="gray" block className="sm:w-auto">
                  block(滿版)
                </LinkButton>
              </div>
            </Demo>
            <Demo label="IconButton(label 必填)">
              <div className="flex flex-wrap items-center gap-2">
                <IconButton label="編輯">
                  <Pencil size={18} aria-hidden />
                </IconButton>
                <IconButton label="複製">
                  <Copy size={18} aria-hidden />
                </IconButton>
                <IconButton label="反白" pressed>
                  <Star size={18} aria-hidden />
                </IconButton>
                <IconButton label="刪除" disabled>
                  <Trash2 size={18} aria-hidden />
                </IconButton>
              </div>
            </Demo>
          </div>
        </Card>
      </div>
    </Section>
  );
}

// ---------- 標籤與膠囊 ----------

const TONES: [Tone, string][] = [
  ["neutral", "速查"],
  ["blue", "疾病"],
  ["subject", "內外"],
  ["correct", "已完成"],
  ["incorrect", "錯 3 次"],
  ["warning", "待核對"],
  ["outline", "草稿"],
];

function BadgesSection() {
  const [picked, setPicked] = useState<string[]>(["疾病"]);
  return (
    <Section id="badges" title="標籤與膠囊" note="Badge 是不能點的短詞；Chip 是篩選條件，給 href 是連結(網址篩選)、給 onToggle 是按鈕">
      <Card padding="sm">
        <div className="grid gap-5 sm:grid-cols-2">
          <Demo label="Badge tone">
            <div className="flex flex-wrap gap-2" data-group="MS">
              {TONES.map(([t, text]) => (
                <Badge key={t} tone={t}>
                  {text}
                </Badge>
              ))}
              <Badge tone="blue" icon={BookOpen}>
                知識頁
              </Badge>
            </div>
          </Demo>
          <Demo label="Chip(onToggle，可複選)">
            <div className="flex flex-wrap gap-2">
              {["疾病", "檢驗", "藥物", "技術"].map((t, i) => (
                <Chip key={t} selected={picked.includes(t)} count={[124, 37, 58, 21][i]} onToggle={() => setPicked((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]))}>
                  {t}
                </Chip>
              ))}
            </div>
          </Demo>
        </div>
      </Card>
    </Section>
  );
}

// ---------- 卡片與清單 ----------

function CardsSection() {
  return (
    <Section id="cards" title="卡片與清單" note="卡片不加陰影、不卡片套卡片；卡片裡的區塊用 bg-inset、列用 bg-row">
      <div className="grid gap-6 lg:grid-cols-2">
        <Demo label="Card(灰色頁面上不需框線)">
          <Card>
            <SectionTitle action={<Button variant="plain">全部</Button>}>最近讀過</SectionTitle>
            <p className="text-ui text-ink">卡片內文用 text-ui／text-ink。</p>
            <div className="mt-3 rounded-btn bg-inset p-3 text-meta text-ink">bg-inset：卡片裡的內嵌區塊</div>
          </Card>
        </Demo>
        <Demo label="Card outline(放在白色容器裡時)">
          <div className="rounded-card bg-card p-4">
            <Card padding="sm">
              <p className="text-ui text-ink">白底上加細框線分開</p>
            </Card>
          </div>
        </Demo>
        <Demo label="ListCard + ListRow(連結、按鈕、純顯示、目前所在)">
          <ListCard label="章節">
            <ListRow href="#cards" title="Ch01 護理過程" meta="主章 47 題・跨章收錄 103 題" leading={<FileText size={18} aria-hidden />} />
            <ListRow href="#cards" title="Ch02 生命徵象" meta="主章 52 題" current leading={<FileText size={18} aria-hidden />} />
            <ListRow onClick={() => {}} title="按鈕列：重新整理" trailing="3 分鐘前" />
            <ListRow title="純顯示：題目總數" trailing={<span className="text-ui text-ink-strong">8,960</span>} />
          </ListCard>
        </Demo>
        <Demo label="DashCard(首頁 Dashboard 用：半透明材質底＋模糊，整張可點)">
          <div className="rounded-card bg-blue-mid p-4">
            <DashCard padding="sm">
              <DashCardTitle href="#cards" action={<Button variant="soft">新增</Button>}>
                我的目標
              </DashCardTitle>
              <p className="text-ui text-ink">標題右邊的 › 表示整張卡可點；右上的按鈕是獨立動作。</p>
            </DashCard>
          </div>
        </Demo>
        <Demo label="Disclosure(原生 details，server 可用)">
          <Card padding="sm">
            <Disclosure title="1.1 評估" meta="12 題" defaultOpen>
              <p className="text-ui text-ink">展開的內容淡入，不動高度。</p>
            </Disclosure>
            <Disclosure title="1.2 診斷" meta="8 題">
              <p className="text-ui text-ink">預設收合。</p>
            </Disclosure>
          </Card>
        </Demo>
      </div>
    </Section>
  );
}

// ---------- 選項列 ----------

const OPTION_STATES: [OptionState, string][] = [
  ["idle", "未選"],
  ["selected", "選中(未對答案)"],
  ["correct", "選了且答對"],
  ["incorrect", "選了但答錯"],
  ["missed", "沒選到的正解"],
  ["dimmed", "作答後其他選項"],
];

function OptionsSection() {
  const [sel, setSel] = useState<string | null>(null);
  return (
    <Section id="options" title="選項列" note="整列可點、高度 ≥ --option-h。對錯除了顏色還有圖示，螢幕報讀會念出狀態">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card padding="sm" className="surface-white">
          <div className="space-y-1.5">
            {OPTION_STATES.map(([state, text], i) => (
              <OptionRow key={state} letter={"ABCDEF"[i]} state={state} locked={state !== "idle" && state !== "selected"}>
                {text}：每日監測體重，增加 1 公斤以上需通知醫師
              </OptionRow>
            ))}
          </div>
        </Card>
        <Card padding="sm" className="surface-white">
          <div className="mb-2 text-meta text-ink-muted">可操作(單選)</div>
          <div role="radiogroup" aria-label="示範題" className="space-y-1.5">
            {["A", "B", "C", "D"].map((l) => (
              <OptionRow key={l} letter={l} state={sel === l ? "selected" : "idle"} onSelect={() => setSel(l)}>
                選項 {l}
              </OptionRow>
            ))}
          </div>
          <div className="mt-4 mb-2 text-meta text-ink-muted">複選(multi)</div>
          <OptionRow letter="A" state="selected" multi>
            字母框是方形
          </OptionRow>
        </Card>
      </div>
    </Section>
  );
}

// ---------- 切換 ----------

function SwitchesSection() {
  const [seg, setSeg] = useState<"list" | "map" | "notes">("list");
  const [tab, setTab] = useState<"q" | "k" | "t">("q");
  return (
    <Section id="switches" title="切換" note="Segmented：2–5 個互斥選項；Tabs：並列的檢視。都可以給 href 用網址切換。左右方向鍵可移動">
      <Card padding="sm" data-group="PC">
        <div className="grid gap-6 sm:grid-cols-2">
          <Demo label="Segmented">
            <Segmented
              label="章節檢視"
              value={seg}
              onChange={setSeg}
              options={[
                { value: "list", label: "題目瀏覽" },
                { value: "map", label: "考點總覽" },
                { value: "notes", label: "重點" },
              ]}
            />
          </Demo>
          <Demo label="Tabs(底線是科目色，這裡示範精神社區)">
            <Tabs
              label="搜尋種類"
              idPrefix="demo-tab"
              value={tab}
              onChange={setTab}
              tabs={[
                { value: "q", label: "考題" },
                { value: "k", label: "知識頁" },
                { value: "t", label: "表格" },
              ]}
            />
            <div role="tabpanel" aria-labelledby={`demo-tab-${tab}`} className="pt-3 text-ui text-ink">
              目前：{{ q: "考題", k: "知識頁", t: "表格" }[tab]}
            </div>
          </Demo>
        </div>
      </Card>
    </Section>
  );
}

// ---------- 表單 ----------

function FormsSection() {
  return (
    <Section id="forms" title="表單" note="原生 input／textarea／select，表單送出與 server action 都能用。輸入框一律 16px；label 必填(版面放不下用 hideLabel)">
      <Card padding="sm">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="暱稱" placeholder="例如：小護士" hint="會顯示在回報紀錄" />
          <TextField label="題號" defaultValue="BM-1234" error="找不到這一題，請確認題號" />
          <TextField label="停用欄位" defaultValue="無法修改" disabled />
          <SearchField placeholder="篩選題目、知識頁、表格" />
          <Textarea label="說明" placeholder="輸入補充說明或修正依據" rows={3} />
          <Textarea label="備註" placeholder="選填" hint="最多 500 字，會附在回報紀錄裡" rows={3} />
          <Textarea label="修正理由" defaultValue="答案錯了" error="請再補充具體依據（至少 5 字）" rows={3} />
          <Textarea label="已鎖定說明" defaultValue="送出後無法修改" disabled rows={3} />
          <Select
            label="科目"
            defaultValue="07"
            options={[
              { value: "", label: "所有科目" },
              { value: "07", label: "內外科護理" },
              { value: "09", label: "小兒科護理" },
            ]}
          />
          <Select label="梯次(停用)" disabled options={[{ value: "", label: "所有梯次" }]} />
          <fieldset>
            <legend className="mb-1 text-ui font-medium text-ink-strong">Checkbox</legend>
            <Checkbox label="含跨章收錄" defaultChecked count={103} />
            <Checkbox label="只出錯過的題" hint="依作答紀錄" />
            <Checkbox label="停用" disabled />
          </fieldset>
          <fieldset>
            <legend className="mb-1 text-ui font-medium text-ink-strong">Switch</legend>
            <Switch label="作答後立即顯示詳解" defaultChecked />
            <Switch label="隱藏已熟悉的題目" hint="熟悉＝連續答對 3 次" />
          </fieldset>
        </div>
      </Card>
    </Section>
  );
}

// ---------- 進度與數字 ----------

function ProgressSection() {
  return (
    <Section id="progress" title="進度與數字">
      <Card padding="sm" data-group="BM">
        <div className="grid gap-6 sm:grid-cols-3">
          <Stat value="1,284" label="已作答" hint="主章題" />
          <Stat value="76%" label="答對率" />
          <Stat value="23 天" label="距離國考" />
        </div>
        <div className="mt-6 space-y-3">
          <ProgressBar value={42} max={100} label="目標進度" />
          <ProgressBar value={70} max={100} label="本科進度" tone="subject" />
          <ProgressBar value={100} max={100} label="完成" tone="correct" />
        </div>
        <div className="mt-6">
          <SectionTitle>長條圖（刻度線，長條裡不寫數字）</SectionTitle>
          <div className="mt-2 grid gap-6 sm:grid-cols-3">
            {[
              { name: "最大值 1（刻度 0、1、2）", counts: [1, 0, 1, 1, 0, 0, 1, 1, 0, 1] },
              { name: "最大值 2", counts: [2, 2, 1, 1, 1, 0, 1, 1, 1, 1] },
              { name: "最大值 3（刻度 0、5）", counts: [3, 1, 2, 0, 3, 1, 2, 2, 1, 3] },
              { name: "最大值 5", counts: [5, 3, 4, 2, 1, 0, 3, 2, 1, 4] },
              { name: "最大值 8（刻度 0、5、10）", counts: [8, 6, 7, 3, 2, 0, 5, 4, 6, 8] },
              { name: "最大值 15（刻度 0、10、20）", counts: [15, 9, 12, 6, 3, 0, 8, 11, 4, 14] },
              { name: "最大值 25（刻度 0、20、40）", counts: [25, 18, 22, 9, 5, 0, 14, 20, 12, 24] },
              { name: "最大值 60（刻度 0、50、100）", counts: [60, 42, 55, 20, 8, 0, 33, 47, 29, 58] },
              { name: "最大值 120（刻度 0、100、200）", counts: [120, 85, 110, 40, 12, 0, 66, 95, 58, 118] },
            ].map(({ name, counts }) => (
              <Demo key={name} label={name}>
                <BarPlot
                  plotPx={64}
                  summary={name}
                  items={counts.map((v, i) => ({
                    key: i,
                    value: v,
                    fill: v === 0 ? "bg-line" : i >= 5 ? "bg-subj-accent" : "bg-fill-strong",
                    label: `${112 + i} 年 ${v} 題`,
                  }))}
                  startLabel="112 年"
                  endLabel="121 年"
                />
              </Demo>
            ))}
          </div>
        </div>
      </Card>
    </Section>
  );
}

// ---------- 目標詢問條（E2） ----------

function PlanBannersSection() {
  const noop = () => {};
  return (
    <Section id="plan-banners" title="考試結束詢問條" note="考試日隔天起出現一次：國考（封存／改期／刪除）、單場學校考試、多場學校考試合成一條">
      <div className="space-y-4">
        <Demo label="國考：ExamEndedBanner">
          <div className="overflow-hidden rounded-card border border-line">
            <ExamEndedBanner
              title="護理師國考"
              examDate="2026-12-10"
              nextExam={{ sitting: "116-1", label: "116 年第一次", date: "2027-02-06", sourceUrl: "" }}
              pendingAction={null}
              onArchive={noop}
              onReschedule={noop}
              onDelete={noop}
              onDismiss={noop}
            />
          </div>
        </Demo>
        <Demo label="單場學校考試：SchoolEndedBanner">
          <div className="overflow-hidden rounded-card border border-line">
            <SchoolEndedBanner plans={[{ id: "a", title: "病理學期中考" }]} onDelete={noop} onKeep={noop} />
          </div>
        </Demo>
        <Demo label="多場學校考試：SchoolEndedBanner">
          <div className="overflow-hidden rounded-card border border-line">
            <SchoolEndedBanner
              plans={[
                { id: "a", title: "病理學期中考" },
                { id: "b", title: "藥理學期中考" },
                { id: "c", title: "內外科期末考" },
              ]}
              onDelete={noop}
              onKeep={noop}
            />
          </div>
        </Demo>
      </div>
    </Section>
  );
}

// ---------- 載入、空白、提示 ----------

function StatesSection() {
  return (
    <Section id="states" title="載入、空白、提示" note="每個畫面都要處理四種狀態：載入中、空白、錯誤、有內容。空狀態要給下一步">
      <div className="grid gap-6 lg:grid-cols-2">
        <Demo label="EmptyState">
          <Card padding="none">
            <EmptyState icon={Inbox} title="還沒有錯題" action={<LinkButton href="#states" variant="primary">去做題</LinkButton>}>
              答錯的題目會自動收進這裡
            </EmptyState>
          </Card>
        </Demo>
        <Demo label='EmptyState tone="error"'>
          <Card padding="none">
            <EmptyState tone="error" title="讀不到題目" action={<Button variant="gray">再試一次</Button>}>
              請確認網路連線，或稍後再試
            </EmptyState>
          </Card>
        </Demo>
        <Demo label="Notice" className="space-y-2">
          <Notice>題數為主章題；跨章收錄的題目在章節內另列</Notice>
          <Notice tone="warning">此頁內容依舊版指引，2025 年已更新，見下方說明</Notice>
          <Notice tone="incorrect" action={<Button variant="plain">重試</Button>}>
            儲存失敗
          </Notice>
          <Notice tone="correct">已同步到雲端</Notice>
        </Demo>
        <Demo label="Skeleton／SkeletonCard／Spinner／PageLoader">
          <div className="space-y-3">
            <Skeleton className="h-4 w-2/3" />
            <SkeletonCard />
            <div className="flex items-center gap-2 text-ui text-ink">
              <Spinner label="載入中" /> 按鈕內的等待
            </div>
            <Card padding="none" className="overflow-hidden">
              <div className="[&>div]:min-h-40">
                <PageLoader />
              </div>
            </Card>
          </div>
        </Demo>
        <Demo label="Hint(名詞解釋)">
          <p className="text-ui text-ink">
            這一題考的是
            <Hint content="糖尿病酮酸中毒：胰島素嚴重不足時，脂肪分解產生酮體造成的代謝性酸中毒">DKA</Hint>
            的處置
          </p>
        </Demo>
      </div>
    </Section>
  );
}

// ---------- 浮層 ----------

function OverlaysSection() {
  const [dialog, setDialog] = useState(false);
  const [sheet, setSheet] = useState(false);
  const toast = useToast();
  return (
    <Section id="overlays" title="浮層" note="Esc 關閉、焦點移進去並鎖在裡面、背景不捲動、關閉後焦點回到按鈕。Dialog 只用在需要決定的事；Sheet 手機從底部、md 以上從右側">
      <Card padding="sm">
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="danger" icon={Trash2} onClick={() => setDialog(true)}>
            清除作答紀錄
          </Button>
          <Button variant="gray" onClick={() => setSheet(true)}>
            開啟面板
          </Button>
          <Button variant="gray" onClick={() => toast("已加入收藏", { action: { label: "復原", run: () => toast("已取消收藏") } })}>
            顯示 Toast
          </Button>
          <Button variant="gray" onClick={() => toast("儲存失敗，請再試一次", { tone: "error" })}>
            錯誤 Toast
          </Button>
          <Menu
            label="更多動作"
            items={[
              { label: "匯出 PDF", icon: Download },
              { label: "複製連結", icon: Copy },
              { label: "顯示詳解", checked: true },
              { label: "加入題本", disabledReason: "登入後才能使用" },
              { label: "刪除", icon: Trash2, danger: true },
            ]}
          >
            <MoreHorizontal size={20} aria-hidden />
          </Menu>
        </div>
      </Card>
      <Dialog
        open={dialog}
        onClose={() => setDialog(false)}
        title="清除這一章的作答紀錄？"
        actions={
          <>
            <Button variant="plain" onClick={() => setDialog(false)}>
              取消
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setDialog(false);
                toast("已清除");
              }}
            >
              清除
            </Button>
          </>
        }
      >
        清除後無法復原，錯題本與統計也會一起更新
      </Dialog>
      <Sheet
        open={sheet}
        onClose={() => setSheet(false)}
        title="刷題設定"
        footer={
          <>
            <Button variant="plain" onClick={() => setSheet(false)}>
              取消
            </Button>
            <Button variant="primary" onClick={() => setSheet(false)}>
              開始測驗
            </Button>
          </>
        }
      >
        <div className="space-y-1 p-3">
          <Checkbox label="含跨章收錄" defaultChecked />
          <Switch label="作答後立即顯示詳解" defaultChecked />
          {Array.from({ length: 12 }, (_, i) => (
            <Checkbox key={i} label={`第 ${i + 1} 節`} count={10 + i} />
          ))}
        </div>
      </Sheet>
    </Section>
  );
}

// ---------- 頁首與題數 ----------

function PageSection() {
  const base = useUiBase();
  return (
    <Section id="page" title="頁首與題數" note="PageHeader 是每頁唯一的 h1；題數文字一律用 CountLabel(用語來自 src/lib/question-sets.ts)">
      <div className="space-y-6">
        <Card>
          <PageHeader
            className="mb-0"
            subtitle="內外科護理・Ch03"
            title="Ch03 心臟血管系統"
            meta={<CountLabel count={47} cross={103} />}
            description="章節頁大標可用 size=hero；其他頁用預設 display"
            actions={
              <>
                <Button variant="gray" icon={Download}>
                  匯出 PDF
                </Button>
                <Button variant="primary">練本章</Button>
              </>
            }
          />
        </Card>
        <Card padding="sm">
          <ul className="space-y-1 text-ui text-ink">
            <li>
              <CountLabel set="S1" count={8960} />
            </li>
            <li>
              <CountLabel set="S6" count={140} />
            </li>
            <li>
              <CountLabel set="S7" count={8} />
            </li>
            <li>
              <CountLabel set="P1" count={23} />
            </li>
            <li>
              <CountLabel count={52} cross={0} />
            </li>
          </ul>
        </Card>
        <p className="text-meta text-ink-muted">
          舊的下拉選單對照仍在 <Link href={`${base}?style=outlined`}>{base}?style=outlined</Link>
        </p>
      </div>
    </Section>
  );
}
