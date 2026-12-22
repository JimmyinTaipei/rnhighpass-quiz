import type { Metadata } from "next";
import { Compass, Smartphone } from "lucide-react";
import { PageHeader } from "@/components/ui/page";
import { Card, FOCUS, ListCard, ListRow, SectionTitle } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "使用說明",
  description: "多保命護理測驗的操作教學與裝置設定說明",
  alternates: { canonical: "/guide" },
};

const GUIDES = [
  {
    href: "/guide/start",
    title: "怎麼開始",
    meta: "準備國考、期中期末考，或只想查一個東西",
    icon: Compass,
  },
  {
    href: "/guide/home-screen",
    title: "把網站加入主畫面",
    meta: "iPhone、iPad、Android",
    icon: Smartphone,
  },
];

/** 「資料存在哪裡」：給學生看的版本，底稿是 docs/網站/同步/ 的兩份對照（維護者版本）。項目以程式為準 */
const WITH_ACCOUNT = [
  "作答紀錄與錯題（含猜對、錯因、作答秒數與標記）",
  "做題統計與每天的作答紀錄",
  "收藏的題目、知識頁與比較表",
  "考試目標（國考與學校考試）",
  "知識頁上次看到哪裡",
  "你送出的問題回報",
];

const ON_THIS_DEVICE = [
  "外觀（淺色或深色）",
  "作答設定（何時看對錯與詳解、計時、打亂選項）與全站題目範圍",
  "疾病頁與歷年考題瀏覽的每頁題數",
  "知識頁的顯示方式、側欄是否固定、已經關掉的提示",
  "章節讀到哪裡、最近做的章節與考卷、最近的搜尋、上次刷題的條件",
  "國考模擬進行到一半的存檔",
  "沒登入時做的題目（結果只留在當次畫面，不會存下來）",
  "網路不穩時還沒送出的作答（連上網路後會自動補送，送成功後才跟著帳號）",
];

export default function GuideIndexPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
      <PageHeader
        title="使用說明"
        className="mb-4"
      />

      <nav aria-label="使用說明目錄" className="mb-6 flex flex-wrap gap-2">
        <a
          href="#device"
          className={cn(
            "inline-flex min-h-(--tap) items-center rounded-full border border-line bg-card px-3.5 text-ui font-medium text-ink transition-colors duration-(--dur-fast) hover:bg-hover hover:text-blue-deep",
            FOCUS,
          )}
        >
          操作教學
        </a>
        <a
          href="#data-location"
          className={cn(
            "inline-flex min-h-(--tap) items-center rounded-full border border-line bg-card px-3.5 text-ui font-medium text-ink transition-colors duration-(--dur-fast) hover:bg-hover hover:text-blue-deep",
            FOCUS,
          )}
        >
          哪些資料會跟著帳號
        </a>
      </nav>

      <section id="device" aria-labelledby="device-h" className="scroll-mt-[calc(4rem+var(--chrome-top))] lg:scroll-mt-6">
        <SectionTitle id="device-h" className="px-1">操作教學</SectionTitle>
        <ListCard label="使用說明列表">
          {GUIDES.map((g) => {
            const Icon = g.icon;
            return (
              <ListRow
                key={g.href}
                href={g.href}
                title={g.title}
                meta={g.meta}
                leading={
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-btn bg-blue-light text-blue-ink">
                    <Icon size={18} aria-hidden />
                  </span>
                }
              />
            );
          })}
        </ListCard>
      </section>

      <section id="data-location" aria-labelledby="data-location-h" className="mt-8 scroll-mt-[calc(4rem+var(--chrome-top))] lg:scroll-mt-6">
        <SectionTitle id="data-location-h" className="px-1">
          哪些資料會跟著帳號
        </SectionTitle>
        <p className="mb-3 px-1 text-meta text-ink-muted">
          換裝置時，「只在這台裝置」的要重新設定
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <Card as="div" padding="sm">
            <h3 className="mb-2 text-ui font-semibold text-ink-strong">跟著帳號</h3>
            <ul className="list-disc space-y-1.5 pl-5 text-ui text-ink">
              {WITH_ACCOUNT.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Card>
          <Card as="div" padding="sm">
            <h3 className="mb-2 text-ui font-semibold text-ink-strong">只在這台裝置</h3>
            <ul className="list-disc space-y-1.5 pl-5 text-ui text-ink">
              {ON_THIS_DEVICE.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Card>
        </div>
        <p className="mt-3 px-1 text-meta text-ink-muted">
          登出時可以選擇清掉這台裝置上的作答暫存（勾選「這是共用電腦，一併清除這台裝置上的作答紀錄」）
        </p>
      </section>
    </main>
  );
}
