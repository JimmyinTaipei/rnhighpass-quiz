import { permissions } from "@/lib/notes/permissions";
import { getDevMode } from "@/lib/dev-mode";
import Link from "next/link";
import { getCurrentUser } from "@/lib/data";
import { GOOGLE_FORM_URL } from "@/lib/report-fields";
import { PageHeader } from "@/components/ui/page";
import { Card } from "@/components/ui/primitives";
import { DeleteMyData } from "@/components/ui/DeleteMyData";

export const metadata = {
  title: "隱私與資料",
  description: "說明多保命護理測驗收集的資料、Cookie、存放位置、本機暫存與刪除方式",
  alternates: { canonical: "/privacy" },
};

export default async function PrivacyPage() {
  const user = await getCurrentUser();
  const dev = !!user && await getDevMode();
  const rights = permissions({ userId: user?.id ?? null, admin: dev, devMode: dev });
  const notes = rights.anyNotesPublic || rights.canUseAnyNotes;
  const ai = rights.anyAiPublic || rights.canUseAnyAi;
  const h2 = "mt-6 mb-2 text-title font-semibold text-blue-deep";
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
      <Card>
        <PageHeader title="隱私與資料" className="mb-4" />
        <div className="space-y-2 text-ui leading-relaxed text-ink-strong">
          <p>多保命護理測驗網只收集提供功能所需的最少資料，不要求填寫生日、電話等個人資料</p>

          <h2 className={h2}>我們收集什麼</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Google 帳號的名稱與 email：用來登入與辨識你的帳號</li>
            <li>作答紀錄：用來產生錯題本、正確率與學習統計</li>
            <li>收藏的題目、知識頁與比較表</li>
            <li>最近瀏覽的知識頁：登入後才會記錄，用來支援首頁與知識庫的「繼續閱讀」</li>
            <li>
              考試目標（日期、範圍）：登入後存在你的帳號資料庫，用來計算倒數天數與目標進度，可由下方「刪除我的所有紀錄」一併刪除或在目標頁封存；考試目標需要登入才能設定，未登入不會在這台裝置上建立或保存任何目標
            </li>
            <li>你送出的錯誤回報內容</li>
          </ul>

          <h2 className={h2}>怎麼使用</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>你的作答紀錄、收藏、最近瀏覽的知識頁與考試目標只有你自己看得到，其他使用者無法讀取</li>
            <li>
              站長只會看到<strong>全站彙總</strong>的統計（例如每天有多少人使用、哪些章節最常被練習、設定考試目標的人數），
              看不到個別使用者的帳號或 email，用途是調整網站內容與版面
            </li>
            <li>除了本頁列出的雲端服務外，資料不會提供或販售給任何第三方</li>
          </ul>

          <p>
            想一眼看哪些資料會跟著帳號、哪些只在這台裝置，見
            <Link href="/guide#data-location" className="text-blue-deep underline underline-offset-2">
              使用說明的「資料存在哪裡」
            </Link>
          </p>

          <h2 className={h2}>存在這台裝置的資料</h2>
          <p>
            除了帳號裡的紀錄外，網站也會在你的瀏覽器本機暫存以下項目，讓操作更順手。其中「作答暫存」會在恢復連線後自動補送到你的帳號；其餘項目只留在這台裝置，登出時會清除與個人活動相關的暫存（閱讀位置、最近測驗、搜尋與做題設定），清除瀏覽器網站資料則會全部刪掉：
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>作答暫存：網路不穩時先暫存在本機，恢復連線後自動補送到你的帳號</li>
            <li>閱讀與最近測驗：上次閱讀的章節位置與最近做過的章節或考卷，用來支援首頁「繼續」與繼續閱讀</li>
            <li>做題設定：刷題頁上次選過的科目、章節與出題條件，下次進來不用重選</li>
            <li>模擬考進度：國考模擬進行中的作答與標記，避免重新整理時遺失</li>
            <li>搜尋紀錄：最近的搜尋詞與返回搜尋結果的位置</li>
            <li>偏好設定：外觀模式、題目範圍與知識頁顯示方式等個人設定</li>
            <li>提示狀態：登入與操作提示的顯示次數與已讀狀態，避免重複出現</li>
          </ul>

          <h2 className={h2}>Cookie</h2>
          <p>本站只使用維持網站功能必要的 Cookie，不使用任何分析、追蹤或廣告 Cookie：</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>登入狀態（由 Supabase 管理）：讓你換頁或重新整理時保持登入</li>
            <li>外觀模式：記住你選擇的淺色、深色或跟隨系統設定，避免載入畫面時閃爍</li>
            <li>題目範圍：記住你設定的全站歷年梯次範圍，讓各頁直接套用</li>
          </ul>

          <h2 className={h2}>資料存放在哪裡</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              Supabase：存放你的帳號資料庫（作答紀錄、收藏、最近瀏覽的知識頁、考試目標與錯誤回報）並處理 Google 登入驗證
            </li>
            <li>
              Cloudflare：託管網站服務，並每日自動備份資料庫。備份檔案保留 30 天後自動刪除，因此按下「刪除我的所有紀錄」後，線上資料庫會立刻清除，歷史備份裡的舊資料最長會在 30 天後自然消失
            </li>
          </ul>

          {notes && (
            <>
              <h2 className={h2}>個人筆記{!rights.anyNotesPublic && "（僅 DEV 預覽）"}</h2>
              <p>
                筆記與知識頁螢光標記存在 Cloudflare D1，站內只有你能查看。若調整額度，會提前 30 天公告，舊筆記不會被刪除。
                超額時轉為唯讀，仍可匯出、刪除或改短筆記以釋出空間
              </p>
              <p>刪除我的所有紀錄會一併刪除筆記、螢光標記與用量。D1 的歷史備份（Time Travel）最長保留 30 天</p>
            </>
          )}
          {ai && (
            <>
              <h2 className={h2}>AI 問答{!rights.anyAiPublic && "（僅 DEV 預覽）"}</h2>
              <p>
                AI 問答可自行選用。金鑰只存在這台裝置的瀏覽器，登出或換帳號會清除。
                提問時，瀏覽器直接將金鑰、題目、選項、公布答案、詳解和你的問題傳給 Google，本站伺服器不接收金鑰
              </p>
              <p>
                Google 可能將免費服務的內容用於改善產品及人工審閱。請勿輸入病人資料、個資或機密。
                只有你主動儲存的內容才會進入帳號筆記，可匯出或刪除
              </p>
              <p>
                AI 預設模式、每月預算、提問次數、用量估價和提醒進度會存入帳號（Cloudflare D1），不含問答內容與金鑰。
                登出或換金鑰後仍保留，實際費用以 Google 帳單為準。用量同步失敗時會暫存在這台裝置，下次開啟設定、問答面板或提問時補送。
                刪除我的所有紀錄會清除帳號的 AI 設定與用量，以及這台裝置上該帳號的 AI 資料。其他裝置的暫存和 Google 端的資料需另行管理
              </p>
            </>
          )}

          <h2 className={h2}>題目留言</h2>
          <p>留言送出後即公開，預設使用每題各自的匿名代號。取消勾選「匿名」才會記錄並顯示當下的 Google 名稱，之後可將該則改為匿名。這台裝置會記住你上次的選擇。請勿在留言中填寫個人或病人資料</p>
          <p>留言、按讚、檢舉和回覆已讀狀態存放在 Cloudflare D1。其他同學只能看到按讚總數。命中敏感詞或收到三個不同帳號的檢舉時，留言會先隱藏，交由站長處理。站長可查看帳號編號與該則公開的名稱，留言功能不儲存信箱或其片段</p>
          <p>刪除所有紀錄會一併清除留言、雙向按讚與檢舉、檢舉額度及站長回覆。為防止濫用，留言停權紀錄（帳號編號、時間與站長備註）會保留，只有站長能恢復留言權</p>

          <h2 id="delete" className={`${h2} scroll-mt-20`}>刪除資料</h2>
          <p>
            你可以隨時按下方的「刪除我的所有紀錄」，永久刪除帳號裡的作答紀錄、錯題本、收藏、題目留言（含已公開的留言）、按讚與檢舉{notes && "、個人筆記、知識頁螢光"}{ai && "、AI 設定與用量"}、最近瀏覽的知識頁與考試目標，並同步清除該帳號留在本機的作答暫存、模擬考進度與未登入目標暫存。其他瀏覽器本機的偏好設定與暫存項目不會因此刪除，如需清空請清除瀏覽器網站資料
          </p>
          <p>
            刪除紀錄不會刪掉你的 Google 登入帳號本身（名稱與 email 仍會留在登入系統裡）。如果想連同登入帳號一併刪除，或希望刪除曾送出的錯誤回報，請透過
            <a
              href={GOOGLE_FORM_URL}
              target="_blank"
              rel="noreferrer"
              className="mx-1 font-medium text-blue-deep underline hover:opacity-80"
            >
              聯絡表單
            </a>
            告知站長協助處理
          </p>
          {user ? (
            <div className="pt-2">
              <DeleteMyData userId={user.id} />
            </div>
          ) : (
            <p className="text-ink-muted">登入後可以在這裡刪除自己的紀錄</p>
          )}
        </div>
      </Card>
    </main>
  );
}
