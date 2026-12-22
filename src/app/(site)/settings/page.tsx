import { SettingsQuota } from "@/components/notes/SettingsQuota";
import type { Metadata } from "next";
import Link from "next/link";
import { BookOpenText, ChevronRight, Flag, Heart, ShieldCheck, type LucideIcon } from "lucide-react";
import { BasicsModeSetting } from "@/components/learn/BasicsModeSetting";
import { GlobalScopeSetting } from "@/components/settings/GlobalScopeSetting";
import { OverallProgressSetting } from "@/components/settings/OverallProgressSetting";
import { ThemeSetting } from "@/components/settings/ThemeSetting";
import { PageHeader } from "@/components/ui/page";
import { Card, FOCUS, LinkButton, SectionTitle } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "更多＆設定",
  description: "調整外觀深淺色模式與全域題目梯次範圍等個人偏好設定",
};

const HELP_SHORTCUTS: { href: string; title: string; meta: string; icon: LucideIcon; tint: string }[] = [
  {
    href: "/guide",
    title: "使用說明",
    meta: "加入主畫面與資料同步",
    icon: BookOpenText,
    tint: "bg-blue-deep",
  },
  {
    href: "/report",
    title: "問題回報",
    meta: "題目錯誤、版面或建議",
    icon: Flag,
    tint: "bg-warning",
  },
  {
    href: "/privacy",
    title: "隱私與資料",
    meta: "保存方式與帳號刪除",
    icon: ShieldCheck,
    tint: "bg-correct",
  },
  {
    href: "/support",
    title: "贊助我們",
    meta: "免費使用、小額支持維運",
    icon: Heart,
    tint: "bg-favorite",
  },
];

/**
 * 設定頁：集中管理只存在這台裝置的個人偏好（外觀、題目範圍、閱讀）。
 * 未登入也能使用。筆記額度由伺服器判斷權限後顯示。
 */
export default function SettingsPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">
      {/* 手機標題「設定」（從「我的」右上角進來）；電腦版維持「更多＆設定」 */}
      <PageHeader
        title={
          <>
            <span className="md:hidden">設定</span>
            <span className="hidden md:inline">更多＆設定</span>
          </>
        }
        className="mb-5"
      />

      {/* 平板與電腦（md 以上）：頂部精簡雙欄協助與資源捷徑卡，讓首屏同時看到協助入口與常用設定；手機版維持由「我的」進入協助，不重複 */}
      <section id="help" aria-labelledby="help-h" className="mb-6 hidden scroll-mt-[calc(4rem+var(--chrome-top))] lg:scroll-mt-6 md:block">
        <SectionTitle id="help-h" className="px-1">協助與資源</SectionTitle>
        <div className="grid grid-cols-2 gap-2.5">
          {HELP_SHORTCUTS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-(--option-h) items-center gap-3 rounded-card border border-line bg-card px-3.5 py-2.5 transition-colors duration-(--dur-fast) hover:bg-hover",
                  FOCUS,
                )}
              >
                <span className={`flex size-8 shrink-0 items-center justify-center rounded-btn text-on-deep ${item.tint}`}>
                  <Icon size={16} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-ui font-medium text-ink-strong">{item.title}</span>
                  <span className="block truncate text-meta text-ink-muted">{item.meta}</span>
                </span>
                <ChevronRight size={16} aria-hidden className="shrink-0 text-ink-muted" />
              </Link>
            );
          })}
        </div>
        <p className="mt-2 px-1 text-meta text-ink-muted">
          其他網站：之後會放多保命的其他網站與學習資源
        </p>
      </section>

      <section id="appearance" className="mb-6 scroll-mt-[calc(4rem+var(--chrome-top))] lg:scroll-mt-6">
        <SectionTitle className="px-1">外觀</SectionTitle>
        <Card as="div" padding="none" className="overflow-hidden">
          <ThemeSetting />
        </Card>
        <p className="mt-1.5 px-1 text-meta text-ink-muted">設定只存在這台裝置</p>
      </section>

      <SettingsQuota />

      <section id="scope" className="mb-6 scroll-mt-[calc(4rem+var(--chrome-top))] lg:scroll-mt-6">
        <SectionTitle className="px-1">題目範圍</SectionTitle>
        <Card as="div" padding="none" className="overflow-hidden">
          <GlobalScopeSetting />
        </Card>
        <p className="mt-1.5 px-1 text-meta text-ink-muted">
          不影響考點地圖考頻、搜尋、國考模擬與錯題本
        </p>
        <p className="mt-1.5 px-1 text-meta text-ink-muted">
          即使開啟選項打亂，歷年考題整卷作答仍維持原卷順序
        </p>
      </section>

      <section id="progress" className="mb-6 scroll-mt-[calc(4rem+var(--chrome-top))] lg:scroll-mt-6">
        <SectionTitle className="px-1">學習進度</SectionTitle>
        <Card as="div" padding="none" className="overflow-hidden">
          <OverallProgressSetting />
        </Card>
        <p className="mt-1.5 px-1 text-meta text-ink-muted">
          跟隨預設：建立過國考或期中期末目標（含已封存）時顯示，從未建立過目標時隱藏
        </p>
      </section>

      <section id="reading" className="mb-6 scroll-mt-[calc(4rem+var(--chrome-top))] lg:scroll-mt-6">
        <SectionTitle className="px-1">閱讀</SectionTitle>
        <Card as="div" padding="none" className="overflow-hidden">
          <BasicsModeSetting />
        </Card>
        <p className="mt-1.5 px-1 text-meta text-ink-muted">
          知識頁裡補背景知識的收合區塊
        </p>
      </section>

      <div className="flex flex-wrap gap-2">
        <LinkButton href="/guide#data-location" variant="plain">哪些資料會跟著帳號？</LinkButton>
        <LinkButton href="/privacy#delete" variant="plain">刪除我的所有紀錄</LinkButton>
      </div>

      {/* 手機（< md）保留底部「其他網站」區塊；md 以上已整合至頂部「協助與資源」 */}
      <section id="sites" className="mb-6 scroll-mt-[calc(4rem+var(--chrome-top))] lg:scroll-mt-6 md:hidden">
        <SectionTitle className="px-1">其他網站</SectionTitle>
        <Card as="div" padding="sm">
          <p className="text-ui text-ink-muted">之後會放多保命的其他網站與學習資源</p>
        </Card>
      </section>
    </main>
  );
}
