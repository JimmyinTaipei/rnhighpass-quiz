import { getCurrentUser } from "@/lib/data";
import { PageHeader } from "@/components/ui/page";
import { Card } from "@/components/ui/primitives";
import { DeleteMyData } from "@/components/ui/DeleteMyData";

export const metadata = {
  title: "隱私與資料",
  description: "說明多保命護理測驗收集與存在本機裝置的資料項目、用途與刪除方式",
};

export default async function PrivacyPage() {
  const user = await getCurrentUser();
  const h2 = "mt-6 mb-2 text-title font-semibold text-blue-deep";
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <Card>
        <PageHeader title="隱私與資料" className="mb-4" />
        <div className="space-y-2 text-ui leading-relaxed text-ink-strong">
          <p>多保命題庫只收集提供功能所需的最少資料，不要求填寫生日、電話等個人資料。</p>

          <h2 className={h2}>我們收集什麼</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Google 帳號的名稱與 email：用來登入與辨識你的帳號。</li>
            <li>作答紀錄：用來產生錯題本、正確率與學習統計。</li>
            <li>收藏的題目、知識頁與比較表。</li>
            <li>
              考試目標（日期、範圍）：登入後存在你的帳號資料庫，用來計算倒數天數與目標進度，可由下方「刪除我的所有紀錄」一併刪除或在目標頁封存；未登入時只存在這台裝置的瀏覽器（localStorage），登入後會自動同步到帳號並清除本機暫存，也可在目標頁封存或清除瀏覽器網站資料。
            </li>
            <li>你送出的錯誤回報內容。</li>
          </ul>

          <h2 className={h2}>怎麼使用</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>你的作答紀錄、收藏與考試目標只有你自己看得到，其他使用者無法讀取。</li>
            <li>
              站長只會看到<strong>全站彙總</strong>的統計（例如每天有多少人使用、哪些章節最常被練習），
              看不到個別使用者的帳號或 email，用途是調整網站內容與版面。
            </li>
            <li>資料不會提供或販售給任何第三方。</li>
          </ul>

          <h2 className={h2}>存在這台裝置的資料</h2>
          <p>
            除了帳號裡的紀錄外，網站也會在你的瀏覽器本機暫存以下項目，讓操作更順手。這些資料只留在這台裝置、不會上傳，清除瀏覽器網站資料就會刪掉：
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>作答暫存：網路不穩時先暫存作答，恢復連線後再補送。</li>
            <li>閱讀與最近測驗：上次閱讀的位置與最近做過的章節或考卷，用來支援首頁「繼續」與繼續閱讀。</li>
            <li>模擬考進度：國考模擬進行中的作答與標記，避免重新整理時遺失。</li>
            <li>搜尋紀錄：最近的搜尋詞與返回搜尋結果的位置。</li>
            <li>偏好設定：外觀模式、題目範圍與知識頁顯示方式等個人設定。</li>
            <li>提示狀態：登入與操作提示的顯示次數與已讀狀態，避免重複出現。</li>
            <li>未登入的考試目標：未登入時建立或封存的考試目標，登入後會同步到帳號並清除本機暫存。</li>
          </ul>

          <h2 className={h2}>刪除資料</h2>
          <p>
            你可以隨時刪除帳號裡的作答紀錄、收藏與考試目標。下方「刪除我的所有紀錄」不會清除上述瀏覽器本機的設定、搜尋與暫存項目，本機資料請清除瀏覽器網站資料。錯誤回報屬於給站長的訊息，如需刪除請透過回報頁告知。
          </p>
          {user ? (
            <div className="pt-2">
              <DeleteMyData userId={user.id} />
            </div>
          ) : (
            <p className="text-ink-muted">登入後可以在這裡刪除自己的紀錄。</p>
          )}
        </div>
      </Card>
    </main>
  );
}
