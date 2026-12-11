import { LearnMobileMenu } from "@/components/learn/LearnSidebar";
import { learnNavGroups } from "@/lib/knowledge/nav";

/** 手機「瀏覽分類」（server 包裝）：放在知識庫各瀏覽頁的搜尋框正上方，lg 以上不顯示（有左欄） */
export function LearnBrowseMenu() {
  return <LearnMobileMenu groups={learnNavGroups()} className="mb-3" />;
}
