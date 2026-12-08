import { LearnSidebar } from "@/components/learn/LearnSidebar";
import { learnNavGroups } from "@/lib/knowledge/nav";

/**
 * 知識庫「瀏覽」頁(首頁、系統頁、速查頁)的外框：左側分類清單（含頂端返回鍵），各頁內容區在標題下方放 SearchBox。
 * 知識頁本身(/learn/[slug])不在這個 route group 裡，它的左欄是文章目錄。
 */
export default function LearnBrowseLayout({ children }: { children: React.ReactNode }) {
  return (
    // 版面與知識頁(ArticleShell)一致：lg 兩欄，xl 以上內文欄固定 54rem 放在畫面正中央、
    // 分類側欄靠在內文左邊，這樣從清單點進知識頁時內容不會左右跳動
    <div className="mx-auto grid w-full max-w-6xl flex-1 content-start gap-6 px-4 py-6 lg:grid-cols-[240px_minmax(0,1fr)] xl:max-w-none xl:grid-cols-[minmax(240px,1fr)_minmax(0,54rem)_minmax(0,1fr)]">
      <LearnSidebar groups={learnNavGroups()} />
      <div className="min-w-0 xl:col-start-2">
        {children}
      </div>
    </div>
  );
}
