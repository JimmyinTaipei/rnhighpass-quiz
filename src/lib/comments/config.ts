export const COMMENTS_PUBLIC = false;
export const COMMENT_LIMIT = 500;
export const PAGE_SIZE = 30;
export const statuses = { pending: "待審", approved: "已公開", rejected: "已退回" };
export type Status = keyof typeof statuses;

type Comment = {
  id: string;
  body: string;
  status: Status;
  created_at: number;
  reply_body: string | null;
};
export type QuestionComment = Comment & { mine: number };
export type ReviewComment = Comment & { target_id: string; email_mask: string };
export type ReviewPage = { items: ReviewComment[]; pending: number; total: number };
