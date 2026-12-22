import { SearchApp } from "@/components/search/SearchApp";
import { taxonomy } from "@/lib/knowledge";
import { CATEGORY_LABELS } from "@/lib/knowledge/types";

export const metadata = {
  title: "搜尋",
  description: "一次搜尋護理師國考歷屆考古題、知識庫重點與比較表，支援科目、梯次與章節篩選",
};

// 搜尋在瀏覽器裡跑(本機索引＋Web Worker，src/lib/local-search/)，條件由畫面自己讀網址
export default async function SearchPage(props: PageProps<"/search">) {
  // 讀一次參數讓這頁維持動態產生，第一次畫面就帶著關鍵字與篩選
  await props.searchParams;
  const domains = Object.fromEntries(taxonomy.domains.map((d) => [d.id, d.name]));
  return <SearchApp domains={domains} categories={CATEGORY_LABELS} />;
}
