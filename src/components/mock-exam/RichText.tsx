// 題目文字裡少數選項用 markdown 圖片語法內嵌考卷掃描圖，例如
// '![105-2_PC_011_A|2.5cm](images/105-2_PC_011_A.png)表示離婚'。
// 題組承上題的題幹亦可能含 '[承上題（106-1-基護行政-15）](#106-1_FA_015)'。
// 這裡把內嵌圖片拆成 <img>，並將承上題連結轉成純文字，不露出原始語法與內部題號 ID。

const IMAGE_PATTERN = /!\[([^\]|]*)(?:\|([\d.]+)cm)?\]\((?:images\/)?([^)]+)\)/g;
const QUESTION_LINK_PATTERN = /\[([^\]]+)\]\(#[\w-]+\)/g;
/** 原始題本的 1cm 大約等於畫面上 38px */
const PX_PER_CM = 38;

export function examImageSrc(filename: string) {
  return `/exam-images/${encodeURIComponent(filename)}`;
}

/** 去除題組承上題的原始 Markdown 連結語法，僅保留可讀文字 */
export function stripQuestionLinks(text: string): string {
  return text.replace(QUESTION_LINK_PATTERN, "$1");
}

export function RichText({ text }: { text: string }) {
  const cleaned = stripQuestionLinks(text);
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const m of cleaned.matchAll(IMAGE_PATTERN)) {
    const start = m.index ?? 0;
    if (start > last) parts.push(cleaned.slice(last, start));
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
    last = start + m[0].length;
  }
  if (last < cleaned.length) parts.push(cleaned.slice(last));
  return <span className="whitespace-pre-wrap">{parts}</span>;
}
