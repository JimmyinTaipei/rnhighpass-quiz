import { DiseaseSidebar } from "@/components/reading/DiseaseSidebar";
import { ReadingFrame } from "@/components/reading/ReadingFrame";
import { getDiseaseTagSample } from "@/lib/data";

/**
 * 疾病軸的外框：和章節頁、知識頁同一套欄位（ReadingFrame：240 目錄＋54rem 內容，夠寬時三欄置中），
 * 所以從章節、知識頁切到疾病頁時左欄位置不跳。內容不包白色面板（bare），題目卡直接放在背景上。
 *
 * 標籤清單放在這一層(沒有動態參數的共用段)，切標籤時 Next 不會重繪它，
 * 只有右側的 page 被換掉。
 */
export default async function DiseasesLayout(props: LayoutProps<"/diseases">) {
  const tags = await getDiseaseTagSample();

  return (
    <ReadingFrame bare sidebar={<DiseaseSidebar tags={tags} />}>
      {props.children}
    </ReadingFrame>
  );
}
