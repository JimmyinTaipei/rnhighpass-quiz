// 章節小節的編號，與知識頁目錄同一套：第一層「一、」、第二層「(一)」、第三層「1.」。
// 側邊目錄與內容區標題都用這裡，兩邊編號才會一致。

const DIGITS = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

function zh(n: number): string {
  if (n < 10) return DIGITS[n];
  if (n < 20) return `十${DIGITS[n % 10]}`;
  if (n < 100) return `${DIGITS[Math.floor(n / 10)]}十${DIGITS[n % 10]}`;
  return String(n);
}

/** depth 從 0 開始、index 從 0 開始 */
export function topicNumber(depth: number, index: number): string {
  if (depth === 0) return `${zh(index + 1)}、`;
  if (depth === 1) return `(${zh(index + 1)})`;
  return `${index + 1}.`;
}

/** 依樹的順序替每個節點編號(只算傳進來、也就是會顯示的節點) */
export function numberTopics<T extends { children: T[] }>(nodes: T[], idOf: (n: T) => number, depth = 0, out = new Map<number, string>()): Map<number, string> {
  nodes.forEach((n, i) => {
    out.set(idOf(n), topicNumber(depth, i));
    numberTopics(n.children, idOf, depth + 1, out);
  });
  return out;
}
