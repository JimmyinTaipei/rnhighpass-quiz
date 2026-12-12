export const PAGED_PAGE_SIZES = [10, 20, 50] as const;
export type PagedPageSize = (typeof PAGED_PAGE_SIZES)[number];

export const DEFAULT_PAGED_PAGE_SIZE = 20;
export const PAGED_PAGE_SIZE_KEY = "rnh:pagedPageSize";

export function groupForQuestionIndex(index: number, pageSize: number): number {
  return Math.floor(index / pageSize) + 1;
}

/** 換每頁題數後，原本這組的第一題仍在新組裡。 */
export function groupAfterPageSizeChange(
  group: number,
  previousSize: number,
  nextSize: number,
): number {
  return groupForQuestionIndex((group - 1) * previousSize, nextSize);
}
