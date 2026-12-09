// 題目文字裡少數選項用 markdown 圖片語法內嵌考卷掃描圖，例如
// '![105-2_PC_011_A|2.5cm](images/105-2_PC_011_A.png)表示離婚'。
// 題組承上題的題幹亦可能含 '[承上題（106-1-基護行政-15）](#106-1_FA_015)'。
// 這裡把內嵌圖片拆成 <img>；承上題連結轉成 ChainLink 小標籤（批次 25：點開預覽上一題、可跳過去再跳回來），
// 在沒有題目脈絡的地方（列印、成績回顧）ChainLink 自己退回純文字，不露出原始語法與內部題號 ID。

import { ChainLink } from "@/components/chain/ChainLink";

const IMAGE_SOURCE = String.raw`!\[([^\]|]*)(?:\|([\d.]+)cm)?\]\((?:images\/)?([^)]+)\)`;
const LINK_SOURCE = String.raw`\[([^\]]+)\]\(#([\w-]+)\)`;
const QUESTION_LINK_PATTERN = new RegExp(LINK_SOURCE, "g");
/** 原始題本的 1cm 大約等於畫面上 38px */
const PX_PER_CM = 38;

export function examImageSrc(filename: string) {
  return `/exam-images/${encodeURIComponent(filename)}`;
}

/** 去除題組承上題的原始 Markdown 連結語法，僅保留可讀文字 */
export function stripQuestionLinks(text: string): string {
  return text.replace(QUESTION_LINK_PATTERN, "$1");
}

/**
 * @param chain 承上題連結要不要做成可點的小標籤（預覽卡裡面再放標籤會一層疊一層，所以關掉）
 */
export function RichText({ text, chain = true }: { text: string; chain?: boolean }) {
  const source = chain ? text : stripQuestionLinks(text);
  const pattern = new RegExp(`${IMAGE_SOURCE}|${LINK_SOURCE}`, "g");
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const m of source.matchAll(pattern)) {
    const start = m.index ?? 0;
    if (start > last) parts.push(source.slice(last, start));
    if (m[5] !== undefined) {
      // 承上題連結：[顯示文字](#題號)
      parts.push(<ChainLink key={start} label={m[4]} targetId={m[5]} />);
    } else {
      const widthCm = m[2] ? Number(m[2]) : null;
      parts.push(
        // eslint-disable-next-line @next/next/no-img-element -- 靜態掃描圖，尺寸不固定，不需要 next/image 的最佳化
        <img
          key={start}
          src={examImageSrc(m[3])}
          alt={m[1] || "題目附圖"}
          className="exam-inline-img mx-1 inline-block max-w-full align-middle"
          style={widthCm ? { width: `${widthCm * PX_PER_CM}px` } : undefined}
        />,
      );
    }
    last = start + m[0].length;
  }
  if (last < source.length) parts.push(source.slice(last));
  return <span className="whitespace-pre-wrap">{parts}</span>;
}
