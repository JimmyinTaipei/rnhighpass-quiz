/**
 * A09／B16：三類收藏（題目／知識頁／表格）逐類查詢結果與同帳號快取合併規則。
 * 單一類別失敗時保留上一份同帳號快取，不以假空陣列覆蓋快取或誤判為「還沒有收藏」。
 */

/** question = 題目 id；knowledge = "slug" / "slug#段落id"；table = 持久 kb- 表格 id */
export type FavoriteKind = "question" | "knowledge" | "table";

export interface FavoriteCategoryResult<T> {
  ok: boolean;
  items: T[];
}

export interface FavoriteIdsCategoryResult {
  ok: boolean;
  ids: string[];
}

export interface PartialFavoriteSnapshot {
  /** undefined 表示該類本次查詢失敗（或未提供），不可覆蓋既有同帳號快取 */
  ids?: string[];
  knowledge?: string[];
  tables?: string[];
  /** 各類本次查詢是否失敗 */
  errors?: Partial<Record<FavoriteKind, boolean>>;
}

export type FavoriteFailedMap = Record<FavoriteKind, boolean>;

export const NO_FAVORITE_ERRORS: FavoriteFailedMap = {
  question: false,
  knowledge: false,
  table: false,
};

export const ALL_FAVORITE_ERRORS: FavoriteFailedMap = {
  question: true,
  knowledge: true,
  table: true,
};

export function favoriteKeyOf(id: string, kind: FavoriteKind): string {
  return `${kind}:${id}`;
}

/**
 * 合併新一輪部分／完整收藏快照至既有集合：
 * - snapshot 中有值的類別（包含成功查得的空陣列 []）以新結果取代該類別
 * - snapshot 中為 undefined 的類別（本次查詢失敗）保留 prev 既有同帳號快取
 * - 正在送出中的 pending 鍵維持本機樂觀狀態
 */
export function mergeFavoriteSets(
  prev: ReadonlySet<string>,
  snapshot: PartialFavoriteSnapshot,
  pending: ReadonlySet<string> = new Set(),
): Set<string> {
  const next = new Set<string>();
  const categories: Array<{ kind: FavoriteKind; values: string[] | undefined }> = [
    { kind: "question", values: snapshot.ids },
    { kind: "knowledge", values: snapshot.knowledge },
    { kind: "table", values: snapshot.tables },
  ];

  for (const { kind, values } of categories) {
    const prefix = `${kind}:`;
    if (values !== undefined) {
      for (const id of values) {
        next.add(favoriteKeyOf(id, kind));
      }
    } else {
      for (const existing of prev) {
        if (existing.startsWith(prefix)) {
          next.add(existing);
        }
      }
    }
  }

  if (pending.size > 0) {
    for (const key of pending) {
      if (prev.has(key)) next.add(key);
      else next.delete(key);
    }
  }

  return next;
}

/** 判斷一份部分快照是否至少有一個類別成功載入（全失敗時不重寫 sessionStorage） */
export function hasAnySuccessfulCategory(snapshot: PartialFavoriteSnapshot): boolean {
  return (
    snapshot.ids !== undefined ||
    snapshot.knowledge !== undefined ||
    snapshot.tables !== undefined
  );
}
