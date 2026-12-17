export const COMMENTS_PUBLIC = false;
export const COMMENT_LIMIT = 300;
export const PAGE_SIZE = 30;
export const statuses = { hidden: "待處理", approved: "已公開", banned: "已停用帳號" };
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
  status: Exclude<Status, "banned">;
  created_at: number;
  reply_body: string | null;
};
export function kindLabel({ kind, subkind }: Pick<Comment, "kind" | "subkind">) {
  return kinds[kind] + (subkind ? "・" + subkinds[subkind] : "");
}
export type QuestionComment = Comment & {
  mine: boolean; votes: number; voted: boolean; flagged: boolean; author: string; named: boolean;
};
export type ReviewComment = Comment & {
  target_id: string; account: string; posts: number; display_name: string | null; banned: number;
  hidden_reason: "words" | "flags" | null; flags: Partial<Record<Reason, number>>;
};
export type Ban = { id: string; account: string; created_at: number; note: string | null };
export type ReviewPage = { items: ReviewComment[]; bans: Ban[]; all?: number; total: number };
export type ReplyNotice = { id: string; target_id: string; summary: string; reply_at: number };
