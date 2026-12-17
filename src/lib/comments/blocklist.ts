// 僅伺服器比對，不將原因或命中的詞送給作者。
const groups = {
  attacks: ["幹你娘", "幹您娘", "操你", "靠北", "靠杯", "雞掰", "機掰", "北七", "三小", "他媽的", "白癡", "白痴", "腦殘", "垃圾人", "婊子"],
  promotion: ["加line", "加賴", "加我賴", "line id", "私訊我", "私我", "密我", "代考", "代寫", "代答", "販售", "出售", "收購", "團購", "優惠碼", "折扣碼", "推薦碼", "邀請碼", "蝦皮", "追蹤我", "訂閱我"],
  other: [],
};

const normalize = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{Cf}]/gu, "");
const terms = Object.values(groups).flat().map(normalize);
export function needsReview(text: string) {
  // 避免固定詞組的一部分被當作攻擊用語，仍檢查同一則的其餘文字。
  // 12-17 A：廢物（含氮廢物）、去死（精神科「叫我去死的聲音」）、低能（甲狀腺低能症）、智障（題目舊用詞）在題庫常見，不列入，靠檢舉處理
  const value = normalize(text).replace(/三小時|三小節/g, " ");
  return terms.some(term => value.includes(term));
}
