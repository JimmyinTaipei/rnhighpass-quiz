import { SettingsQuota } from "@/components/notes/SettingsQuota";
import type { Metadata } from "next";
import { BasicsModeSetting } from "@/components/learn/BasicsModeSetting";
import { GlobalScopeSetting } from "@/components/settings/GlobalScopeSetting";
import { OverallProgressSetting } from "@/components/settings/OverallProgressSetting";
import { ThemeSetting } from "@/components/settings/ThemeSetting";
import { PageHeader } from "@/components/ui/page";
import { Card, ListCard, ListRow, SectionTitle } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "更多＆設定",
  description: "調整外觀深淺色模式與全域題目梯次範圍等個人偏好設定",
};

/**
 * 設定頁：集中管理只存在這台裝置的個人偏好（外觀、題目範圍、閱讀）。
 * 未登入也能使用。筆記額度由伺服器判斷權限後顯示。
 */
export default function SettingsPage() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6">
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

      <section id="appearance" className="mb-6 scroll-mt-6">
        <SectionTitle className="px-1">外觀</SectionTitle>
        <Card as="div" padding="none" className="overflow-hidden">
          <ThemeSetting />
        </Card>
        <p className="mt-1.5 px-1 text-meta text-ink-muted">設定只存在這台裝置</p>
      </section>

      <SettingsQuota />

      <section id="scope" className="mb-6 scroll-mt-6">
        <SectionTitle className="px-1">題目範圍</SectionTitle>
        <Card as="div" padding="none" className="overflow-hidden">
          <GlobalScopeSetting />
        </Card>
        <p className="mt-1.5 px-1 text-meta text-ink-muted">
          不影響考點地圖考頻、搜尋、國考模擬與錯題本
        </p>
      </section>

      <section id="progress" className="mb-6 scroll-mt-6">
        <SectionTitle className="px-1">學習進度</SectionTitle>
        <Card as="div" padding="none" className="overflow-hidden">
          <OverallProgressSetting />
        </Card>
        <p className="mt-1.5 px-1 text-meta text-ink-muted">
          跟隨預設：建立過國考或期中期末目標（含已封存）時顯示，從未建立過目標時隱藏
        </p>
      </section>

      <section id="reading" className="mb-6 scroll-mt-6">
        <SectionTitle className="px-1">閱讀</SectionTitle>
        <Card as="div" padding="none" className="overflow-hidden">
          <BasicsModeSetting />
        </Card>
        <p className="mt-1.5 px-1 text-meta text-ink-muted">
          知識頁裡補背景知識的收合區塊
        </p>
      </section>

      {/* 手機不顯示：「我的」頁已經有「協助」分組；電腦版沒有那個分組，所以保留 */}
      <section id="help" className="mb-6 hidden scroll-mt-6 md:block">
        <SectionTitle className="px-1">說明與支援</SectionTitle>
        <ListCard label="說明與支援">
          <ListRow
            href="/support"
            title="贊助我們"
            meta="所有功能永遠免費；歡迎小額支持網站維運"
          />
          <ListRow
            href="/guide"
            title="使用說明"
            meta="把網站加入主畫面等操作教學"
          />
          <ListRow
            href="/report"
            title="問題回報"
            meta="回報題目錯誤、版面問題或使用建議"
          />
          <ListRow
            href="/privacy"
            title="隱私與資料"
            meta="資料保存方式、本機紀錄與帳號刪除說明"
          />
          <ListRow
            href="/guide#data-location"
            title="哪些資料會跟著帳號？"
            meta="換裝置時，哪些會帶著走、哪些要重設"
          />
        </ListCard>
      </section>

      <section id="sites" className="mb-6 scroll-mt-6">
        <SectionTitle className="px-1">其他網站</SectionTitle>
        <Card as="div" padding="sm">
          <p className="text-ui text-ink-muted">之後會放多保命的其他網站與學習資源</p>
        </Card>
      </section>
    </main>
  );
}
