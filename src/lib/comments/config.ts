export const COMMENTS_PUBLIC = false;
export const COMMENT_LIMIT = 300;
export const PAGE_SIZE = 30;
export const statuses = { hidden: "待處理", approved: "已公開", deleted: "已刪除", history: "處理紀錄", banned: "已停用帳號" };
export type Status = keyof typeof statuses;
export const kinds = { supplement: "補充", question: "疑問" };
export type Kind = keyof typeof kinds;
export const subkinds = { mnemonic: "口訣", related: "相關考點", clinical: "臨床經驗" };
export type Subkind = keyof typeof subkinds;
export const reasons = { incorrect: "不正確", inappropriate: "不當內容", other: "其他" };
export type Reason = keyof typeof reasons;

type Comment = {
  id: string;
  body: string;
  kind: Kind;
  subkind: Subkind | null;
  pinned: number;
  status: "approved" | "hidden" | "deleted";
  created_at: number;
  reply_body: string | null;
};
export function kindLabel({ kind, subkind }: Pick<Comment, "kind" | "subkind">) {
  return kinds[kind] + (subkind ? "・" + subkinds[subkind] : "");
}
export type QuestionComment = Comment & {
  mine: boolean; votes: number; voted: boolean; flagged: boolean; author: string; named: boolean;
};
export const actions = {
  restore: "恢復公開", hide: "自動隱藏", admin: "站長刪除", author: "作者自刪", purge: "停用時一併刪除",
  unknown: "刪除（來源未知）", ban: "停用留言", unban: "恢復留言權", pin: "置頂", unpin: "取消置頂", reply: "儲存回覆",
};
export type ReviewEvent = {
  id: number; action: keyof typeof actions; happened_at: number; target_id: string | null;
  account: string | null; reason: "words" | "flags" | null;
};
export type ReviewComment = Comment & {
  delete_source: "admin" | "author" | "purge" | null; deleted_at: number | null;
  target_id: string; account: string; posts: number; nameFlagged: boolean; banned: number;
  hidden_reason: "words" | "flags" | null; flags: Partial<Record<Reason, number>>;
};
export type Ban = { id: string; account: string; created_at: number; note: string | null };
export type ReviewPage = { items: ReviewComment[]; bans: Ban[]; events?: ReviewEvent[]; all?: number; deleted?: number; total: number };
export type ReplyNotice = { id: string; target_id: string; summary: string; reply_at: number };
