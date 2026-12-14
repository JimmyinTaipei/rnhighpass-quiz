import { PageHeader } from "@/components/ui/page";
import { Card, LinkButton, Notice } from "@/components/ui/primitives";

export const metadata = {
  title: "怎麼申請 Google AI Studio 金鑰",
  alternates: { canonical: "/guide/ai-key" },
};

const sources = [
  ["建立及保護金鑰", "https://ai.google.dev/gemini-api/docs/api-key"],
  ["限制可用的網站和服務", "https://cloud.google.com/docs/authentication/api-keys"],
  ["服務條款和資料使用", "https://ai.google.dev/gemini-api/terms"],
  ["預算和通知", "https://cloud.google.com/billing/docs/how-to/budgets"],
  ["可用地區", "https://ai.google.dev/gemini-api/docs/available-regions"],
  ["使用額度", "https://ai.google.dev/gemini-api/docs/rate-limits"],
  ["排除錯誤", "https://ai.google.dev/gemini-api/docs/troubleshooting"],
];
const link = "text-blue-deep underline underline-offset-2";
const title = "mb-2 text-title font-semibold text-ink-strong";

export default function KeyGuide() {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 px-4 py-6 text-ui leading-relaxed text-ink">
      <PageHeader title="怎麼申請 Google AI Studio 金鑰" />
      <Notice tone="warning">
        <p className="mb-2 font-semibold">未滿 18 歲（例如五專低年級同學）請勿申請或啟用此功能</p>
        <p className="mb-2">實習或臨床遇到的真實病人資料，免費和付費方案都請勿輸入。回答只供考試複習，不可用於臨床照護或醫療決策</p>
        <strong>先把金鑰限用於本站，再貼到設定頁</strong>
        <p>只允許下列兩個網址，服務只選 Generative Language API。請勿分享金鑰或在公用電腦儲存</p>
        <ul className="mt-1 break-all font-medium">
          <li>https://quiz.rnhighpass.com</li>
          <li>https://quiz.rnhighpass.com/*</li>
        </ul>
      </Notice>
      <Card className="space-y-5">
        <section>
          <h2 className={title}>1．確認適用資格與費用</h2>
          <p>AI 問答是選用的進階工具。Google AI Studio 限年滿 18 歲使用。可用地區與免費、付費資格依 Google 當時公告為準。歐洲經濟區、英國與瑞士僅限使用付費服務</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>免費方案有使用上限，Google 可能用問題與回答改善產品，也可能由人工審閱</li>
            <li>專案啟用付款後，快速模式也可能收費。Google 不會用付費服務的問答改善產品，但可能為安全檢查等目的短期保留紀錄</li>
          </ul>
        </section>
        <section>
          <h2 className={title}>2．建立本站專用的金鑰</h2>
          <ol className="list-decimal space-y-2 pl-5">
            <li>登入 <a className={link} href="https://aistudio.google.com/apikey">Google AI Studio 的金鑰頁</a>，閱讀條款。首次使用時可能已有預設專案和金鑰</li>
            <li>若找不到原本的專案，從左側 Dashboard 進入 Projects，按 Import projects，選取專案後按 Import</li>
            <li>在 API Keys 按 Create API key，取一個好認的名稱，選擇專案並建立。記下專案和金鑰名稱，下一步會用到</li>
          </ol>
        </section>
        <section>
          <h2 className={title}>3．限制網址與服務</h2>
          <ol className="list-decimal space-y-2 pl-5">
            <li>開啟 <a className={link} href="https://console.cloud.google.com/apis/credentials">Google Cloud 憑證頁</a>，切到同一個專案，點剛才的金鑰名稱</li>
            <li>在「應用程式限制」選「網站」（Websites）。按「新增」，貼上頁首第一個網址，按「完成」。再新增第二個網址，保留末尾的 /*</li>
            <li>在「API 限制」選「限制金鑰」（Restrict key），確認只有 Generative Language API，按「儲存」。如果無法設定，請先暫停使用</li>
            <li>回到 AI Studio 複製金鑰。本站開放 AI 問答後，在設定頁貼上，按「儲存金鑰」，讀完使用須知再決定是否啟用。登出後需重新貼上</li>
          </ol>
          <div className="mt-3 text-right"><LinkButton href="/settings#ai" variant="gray">前往設定</LinkButton></div>
        </section>
        <section>
          <h2 className={title}>4．設定每月預算提醒</h2>
          <p>付費專案請到 <a className={link} href="https://console.cloud.google.com/billing">Google Cloud 帳單</a>，選取帳單帳戶，在「費用管理」開啟「預算與快訊」（Budgets &amp; alerts）。按「建立預算」，選該專案與每月週期，填入金額、提醒比例和通知對象，再按「完成」</p>
          <p className="mt-2">提醒可能延遲，也不會自動停止扣款。本站月預算只按這台裝置的用量估價，實際費用以 Google 帳單為準</p>
        </section>
      </Card>
      <Card className="space-y-4">
        <section>
          <h2 className={title}>懷疑金鑰外流？</h2>
          <p>立即到 AI Studio 的 API Keys 刪除外流的專用金鑰，檢查用量和帳單。重新建立並限制新金鑰，再回本站設定頁更換。只在本站清除無法讓舊金鑰失效</p>
        </section>
        <section>
          <h2 className={title}>無法提問時</h2>
          <ul className="space-y-2">
            <li><strong>400／401</strong>　檢查金鑰是否有效、貼上時有沒有漏字，再試一次</li>
            <li><strong>403</strong>　核對網址、服務限制和專案權限。若模型需要付費，先確認專案已啟用付款，或改用可用的模式</li>
            <li><strong>429</strong>　提問太頻繁或額度用完。稍後再試，或到 <a className={link} href="https://aistudio.google.com/rate-limit?timeRange=last-28-days">AI Studio 查看用量限制</a></li>
          </ul>
        </section>
      </Card>
      <footer className="space-y-2 text-meta text-ink-muted">
        <p>Google 官方文件（查詢日期 2026-12-13）</p>
        {sources.map(([label, url]) => (
          <a key={url} className={link + " block min-h-(--tap) break-all"} href={url}>{label}　{url}</a>
        ))}
      </footer>
    </main>
  );
}
