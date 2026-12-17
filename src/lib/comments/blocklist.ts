// 僅伺服器比對，不將原因或命中的詞送給作者。
const groups = {
  attacks: ["幹你娘", "幹您娘", "操你", "靠北", "靠杯", "雞掰", "機掰", "北七", "三小", "他媽的", "白癡", "白痴", "智障", "腦殘", "廢物", "去死", "垃圾人", "低能", "婊子"],
  promotion: ["加line", "加賴", "加我賴", "line id", "私訊我", "私我", "密我", "代考", "代寫", "代答", "販售", "出售", "收購", "團購", "優惠碼", "折扣碼", "推薦碼", "邀請碼", "蝦皮", "追蹤我", "訂閱我"],
  other: [],
};

const normalize = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{Cf}]/gu, "");
const terms = Object.values(groups).flat().map(normalize);
export function needsReview(text: string) {
  // 避免固定詞組的一部分被當作攻擊用語，仍檢查同一則的其餘文字。
  const value = normalize(text).replace(/三小時|低能量|代謝廢物/g, " ");
  return terms.some(term => value.includes(term));
}
