import { COMMENT_LIMIT } from "./config";

export const tooFrequent = "留言太頻繁，請稍後再試";
const contact = "請勿留下聯絡方式或個人資料";
const link = "留言不能包含網址或連結，請把重點直接寫出來";
const domain = /(?:[a-z0-9]\s*[.。]|點\s*|dot\s*)(?:com|net|org|tw|io|cc|me|ly|gl|app|xyz|edu|gov|co|info|biz|dev|cn|jp|uk|us)(?![a-z0-9])/i;
const phone = /(?:^|\D)(?:09\d{8}|\(?0[2-8]\)?\d{7,8})(?!\d)/;
const thanks = /^(?:謝謝|感謝|感恩|謝啦|推|\+1|有幫助|讚|受教了|學到了|懂了|原來如此|多謝|謝謝你|謝謝您)+$/u;

export function contactError(value: string) {
  const text = value.normalize("NFKC").replace(/\p{Cf}/gu, "");
  if (/[^\s@]\s*@\s*[^\s@]+[.。][^\s@]+/.test(text) || phone.test(text.replace(/[\s-]/g, ""))) return contact;
  if (/https?:\/\/|www\./i.test(text) || domain.test(text)) return link;
  return "";
}

export function commentError(body: string) {
  if (typeof body !== "string" || !body.trim() || Array.from(body).length > COMMENT_LIMIT) {
    return "請輸入 1 至 300 字的留言";
  }
  const error = contactError(body);
  if (error) return error;
  const plain = body.normalize("NFKC").replace(/[\s\p{P}\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\p{Cf}\uFE0F]/gu, "");
  if (Array.from(plain).length <= 15 && thanks.test(plain)) return "想感謝留言的同學，按「有幫助」就可以了";
  return "";
}

// 僅接受登入身分的名稱欄位，先檢查完整值，以免截短後留下聯絡方式。
export function googleName(meta?: Record<string, unknown>): string | null {
  for (const raw of [meta?.full_name, meta?.name]) {
    if (typeof raw !== "string" || !raw.trim() || /[@＠]/.test(raw) || contactError(raw)) continue;
    return Array.from(raw.trim()).slice(0, 50).join("");
  }
  return null;
}
