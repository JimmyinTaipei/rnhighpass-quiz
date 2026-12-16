export const COMMENTS_PUBLIC = false;
export const COMMENT_LIMIT = 500;
export const PAGE_SIZE = 30;
export const statuses = { pending: "待審", approved: "已公開", flagged: "被檢舉", rejected: "已退回" };
export type Status = keyof typeof statuses;
export const kinds = { question: "疑問", supplement: "補充", erratum: "勘誤" };
export type Kind = keyof typeof kinds;
export const reasons = { incorrect: "不正確", inappropriate: "不當內容", other: "其他" };
export type Reason = keyof typeof reasons;

type Comment = {
  id: string;
  body: string;
  kind: Kind;
  pinned: number;
  status: Exclude<Status, "flagged">;
  created_at: number;
  reply_body: string | null;
};
export type QuestionComment = Comment & { mine: boolean; votes: number; voted: boolean; flagged: boolean };
export type ReviewComment = Comment & { target_id: string; email_mask: string; flags?: Record<Reason, number> };
export type ReviewPage = { items: ReviewComment[]; pending: number; total: number };
export type ReplyNotice = { id: string; target_id: string; summary: string; reply_at: number };
