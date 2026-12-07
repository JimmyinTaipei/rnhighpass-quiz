import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/ui/page";
import { Card, Chip, Notice, SectionTitle } from "@/components/ui/primitives";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "把網站加入主畫面",
  description:
    "教你把多保命護理測驗加入 iPhone、iPad 或 Android 主畫面，像 App 一樣開啟並保留登入與本機資料",
  alternates: { canonical: "/guide/home-screen" },
};

interface StepItem {
  text: string;
  figure: ReactNode;
}

/** 共用迷你裝置示意框（只用 token，支援淺深色） */
function DeviceMock({
  label,
  wide = false,
  children,
}: {
  label: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      aria-label={label}
      role="img"
      className={`mt-3 overflow-hidden rounded-card border border-line-strong bg-page ${
        wide ? "max-w-sm" : "max-w-64"
      }`}
    >
      {children}
    </div>
  );
}

/** 簡易幾何分享圖示（方框＋向上箭頭） */
function ShareGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d="M8 2.5V10M8 2.5L5.2 5.3M8 2.5L10.8 5.3"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.5 8.5V12.5C3.5 13.05 3.95 13.5 4.5 13.5H11.5C12.05 13.5 12.5 13.05 12.5 12.5V8.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** 簡易幾何三點選單圖示 */
function DotsGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="8" cy="3.5" r="1.4" fill="currentColor" />
      <circle cx="8" cy="8" r="1.4" fill="currentColor" />
      <circle cx="8" cy="12.5" r="1.4" fill="currentColor" />
    </svg>
  );
}

/** 簡易幾何加號圖示 */
function PlusBoxGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect x="2.5" y="2.5" width="11" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 5.2V10.8M5.2 8H10.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

const IPHONE_STEPS: StepItem[] = [
  {
    text: "用 Safari 開啟「多保命護理測驗」網站",
    figure: (
      <DeviceMock label="iPhone Safari 網址列示意圖">
        <div className="space-y-2 p-3">
          <div className="h-3 w-20 rounded-full bg-fill-strong" />
          <div className="h-10 rounded-btn border border-line bg-card" />
        </div>
        <div className="border-t border-line bg-card px-3 py-2">
          <div className="rounded-full bg-fill px-3 py-1 text-center text-meta text-ink-muted">
            quiz.rnhighpass.com
          </div>
        </div>
      </DeviceMock>
    ),
  },
  {
    text: "點畫面最下方工具列中間的「分享」按鈕",
    figure: (
      <DeviceMock label="iPhone Safari 底部工具列分享鈕位置示意圖">
        <div className="h-10 p-3">
          <div className="h-2.5 w-24 rounded-full bg-fill-strong" />
        </div>
        <div className="flex items-center justify-around border-t border-line bg-card px-3 py-2 text-ink-muted">
          <span className="h-2 w-2 rounded-full bg-fill-strong" />
          <span className="h-2 w-2 rounded-full bg-fill-strong" />
          <span className="inline-flex items-center gap-1 rounded-btn border border-blue-accent bg-blue-light px-2.5 py-1 text-meta font-semibold text-blue-ink">
            <ShareGlyph /> 分享
          </span>
          <span className="h-2 w-2 rounded-full bg-fill-strong" />
          <span className="h-2 w-2 rounded-full bg-fill-strong" />
        </div>
      </DeviceMock>
    ),
  },
  {
    text: "在選單中往下滑，點「加入主畫面」",
    figure: (
      <DeviceMock label="iPhone 分享選單中的加入主畫面項目示意圖">
        <div className="space-y-1.5 bg-card p-3">
          <div className="rounded-btn bg-fill px-3 py-1.5 text-meta text-ink-muted">拷貝連結</div>
          <div className="flex items-center justify-between rounded-btn border border-blue-accent bg-blue-light px-3 py-2 text-meta font-semibold text-blue-ink">
            <span>加入主畫面</span>
            <PlusBoxGlyph />
          </div>
          <div className="rounded-btn bg-fill px-3 py-1.5 text-meta text-ink-muted">加入書籤</div>
        </div>
      </DeviceMock>
    ),
  },
  {
    text: "確認名稱為「多保命護理測驗」，點右上角「新增」就完成了",
    figure: (
      <DeviceMock label="iPhone 新增主畫面確認視窗示意圖">
        <div className="flex items-center justify-between border-b border-line bg-card px-3 py-2 text-meta">
          <span className="text-ink-muted">取消</span>
          <span className="font-semibold text-ink-strong">加入主畫面</span>
          <span className="rounded-chip bg-blue-deep px-2 py-0.5 font-semibold text-on-deep">新增</span>
        </div>
        <div className="flex items-center gap-2.5 bg-card p-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-btn bg-blue-deep text-meta font-bold text-on-deep">
            護
          </span>
          <div className="min-w-0">
            <p className="truncate text-meta font-semibold text-ink-strong">多保命護理測驗</p>
            <p className="truncate text-meta text-ink-muted">quiz.rnhighpass.com</p>
          </div>
        </div>
      </DeviceMock>
    ),
  },
];

const IPAD_STEPS: StepItem[] = [
  {
    text: "用 Safari 開啟「多保命護理測驗」網站",
    figure: (
      <DeviceMock label="iPad Safari 頂端網址列示意圖" wide>
        <div className="flex items-center gap-2 border-b border-line bg-card px-3 py-2">
          <span className="h-2.5 w-2.5 rounded-full bg-fill-strong" />
          <div className="flex-1 rounded-full bg-fill px-3 py-1 text-center text-meta text-ink-muted">
            quiz.rnhighpass.com
          </div>
          <span className="h-2.5 w-2.5 rounded-full bg-fill-strong" />
        </div>
        <div className="h-10 p-3">
          <div className="h-2.5 w-32 rounded-full bg-fill-strong" />
        </div>
      </DeviceMock>
    ),
  },
  {
    text: "點畫面右上角網址列旁邊的「分享」按鈕",
    figure: (
      <DeviceMock label="iPad Safari 右上角分享按鈕位置示意圖" wide>
        <div className="flex items-center gap-2 border-b border-line bg-card px-3 py-2">
          <div className="flex-1 rounded-full bg-fill px-3 py-1 text-center text-meta text-ink-muted">
            quiz.rnhighpass.com
          </div>
          <span className="inline-flex items-center gap-1 rounded-btn border border-blue-accent bg-blue-light px-2.5 py-1 text-meta font-semibold text-blue-ink">
            <ShareGlyph /> 分享
          </span>
        </div>
        <div className="h-8 p-3">
          <div className="h-2.5 w-24 rounded-full bg-fill-strong" />
        </div>
      </DeviceMock>
    ),
  },
  {
    text: "在右上角跳出的選單中，點「加入主畫面」",
    figure: (
      <DeviceMock label="iPad 分享浮層中的加入主畫面項目示意圖" wide>
        <div className="flex justify-end bg-page p-3">
          <div className="w-48 space-y-1.5 rounded-card border border-line bg-card p-2.5">
            <div className="rounded-btn bg-fill px-2.5 py-1 text-meta text-ink-muted">拷貝連結</div>
            <div className="flex items-center justify-between rounded-btn border border-blue-accent bg-blue-light px-2.5 py-1.5 text-meta font-semibold text-blue-ink">
              <span>加入主畫面</span>
              <PlusBoxGlyph />
            </div>
          </div>
        </div>
      </DeviceMock>
    ),
  },
  {
    text: "確認名稱後點「新增」，之後直接點桌面圖示就會全螢幕開啟",
    figure: (
      <DeviceMock label="iPad 主畫面圖示完成示意圖" wide>
        <div className="flex items-center gap-3 bg-card p-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-btn bg-blue-deep text-ui font-bold text-on-deep">
            護
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-meta font-semibold text-ink-strong">多保命護理測驗</p>
            <p className="text-meta text-ink-muted">已加入 iPad 主畫面</p>
          </div>
          <span className="rounded-chip bg-blue-deep px-2.5 py-1 text-meta font-semibold text-on-deep">
            新增
          </span>
        </div>
      </DeviceMock>
    ),
  },
];

const ANDROID_STEPS: StepItem[] = [
  {
    text: "用 Chrome 開啟「多保命護理測驗」網站",
    figure: (
      <DeviceMock label="Android Chrome 網址列示意圖">
        <div className="flex items-center gap-2 border-b border-line bg-card px-3 py-2">
          <div className="flex-1 rounded-full bg-fill px-3 py-1 text-meta text-ink-muted">
            quiz.rnhighpass.com
          </div>
          <span className="text-ink-muted">
            <DotsGlyph />
          </span>
        </div>
        <div className="h-10 p-3">
          <div className="h-2.5 w-24 rounded-full bg-fill-strong" />
        </div>
      </DeviceMock>
    ),
  },
  {
    text: "點畫面右上角的三點選單按鈕",
    figure: (
      <DeviceMock label="Android Chrome 右上角三點選單位置示意圖">
        <div className="flex items-center gap-2 border-b border-line bg-card px-3 py-2">
          <div className="flex-1 rounded-full bg-fill px-3 py-1 text-meta text-ink-muted">
            quiz.rnhighpass.com
          </div>
          <span className="inline-flex items-center gap-0.5 rounded-btn border border-blue-accent bg-blue-light px-2 py-1 text-meta font-semibold text-blue-ink">
            <DotsGlyph /> 選單
          </span>
        </div>
        <div className="h-8 p-3">
          <div className="h-2.5 w-20 rounded-full bg-fill-strong" />
        </div>
      </DeviceMock>
    ),
  },
  {
    text: "在選單中點「加到主畫面」或「安裝應用程式」",
    figure: (
      <DeviceMock label="Android Chrome 選單中的加到主畫面項目示意圖">
        <div className="space-y-1.5 bg-card p-3">
          <div className="rounded-btn bg-fill px-3 py-1.5 text-meta text-ink-muted">翻譯…</div>
          <div className="flex items-center justify-between rounded-btn border border-blue-accent bg-blue-light px-3 py-2 text-meta font-semibold text-blue-ink">
            <span>加到主畫面</span>
            <PlusBoxGlyph />
          </div>
          <div className="rounded-btn bg-fill px-3 py-1.5 text-meta text-ink-muted">電腦版網站</div>
        </div>
      </DeviceMock>
    ),
  },
  {
    text: "確認名稱後點「新增」，桌面就會出現網站圖示",
    figure: (
      <DeviceMock label="Android 確認新增主畫面捷徑示意圖">
        <div className="space-y-2.5 bg-card p-3">
          <p className="text-meta font-semibold text-ink-strong">加到主畫面</p>
          <div className="rounded-btn border border-line bg-inset px-3 py-1.5 text-meta text-ink">
            多保命護理測驗
          </div>
          <div className="flex justify-end gap-2 text-meta">
            <span className="px-2 py-1 text-ink-muted">取消</span>
            <span className="rounded-chip bg-blue-deep px-2.5 py-1 font-semibold text-on-deep">
              新增
            </span>
          </div>
        </div>
      </DeviceMock>
    ),
  },
];

function StepSection({
  id,
  title,
  steps,
}: {
  id: string;
  title: string;
  steps: StepItem[];
}) {
  return (
    <section id={id} className="scroll-mt-6">
      <SectionTitle className="px-1">{title}</SectionTitle>
      <Card as="div" padding="md">
        <ol className="space-y-6">
          {steps.map((step, idx) => (
            <li key={idx} className="flex items-start gap-3">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-blue-light text-meta font-semibold text-blue-ink tabular-nums">
                {idx + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-ui font-medium text-ink-strong">{step.text}</p>
                {step.figure}
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </section>
  );
}

export default function HomeScreenGuidePage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <PageHeader
        title="把網站加入主畫面"
        description="加到手機或平板主畫面後，可以一鍵全螢幕開啟，操作起來更像獨立 App"
        className="mb-6"
      />

      <Notice tone="blue" className="mb-6">
        <p className="font-semibold">為什麼建議加入主畫面？</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          <li>之後從主畫面圖示打開，登入狀態會保留，不需要每次重新找分頁</li>
          <li>Safari 分頁的本機資料可能 7 天沒開會被系統清掉，主畫面版本不會</li>
        </ul>
      </Notice>

      <nav aria-label="裝置教學跳轉" className="mb-6 flex flex-wrap gap-2">
        <Chip selected={false} href="#iphone">iPhone（Safari）</Chip>
        <Chip selected={false} href="#ipad">iPad（Safari）</Chip>
        <Chip selected={false} href="#android">Android（Chrome）</Chip>
      </nav>

      <div className="space-y-6">
        <StepSection id="iphone" title="iPhone（Safari）" steps={IPHONE_STEPS} />
        <StepSection id="ipad" title="iPad（Safari）" steps={IPAD_STEPS} />
        <StepSection id="android" title="Android（Chrome）" steps={ANDROID_STEPS} />
      </div>
    </main>
  );
}
