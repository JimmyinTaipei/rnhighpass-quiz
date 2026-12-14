"use client";

import { useEffect } from "react";
import { useFavorites, type PartialFavoriteSnapshot } from "./FavoritesProvider";

/**
 * 37-1／A09／B16：收藏本頁把 server 剛查到的各類收藏清單交給全站快取，
 * 僅覆蓋本次查詢成功的類別；查詢失敗的類別傳 undefined，保留既有的同帳號快取，不寫入假空陣列。
 */
export function FavoritesSnapshotSync({
  userId,
  ids,
  knowledge,
  tables,
  errors,
}: { userId: string } & PartialFavoriteSnapshot) {
  const favorites = useFavorites();
  const hydrate = favorites?.hydrate;
  const signature = [
    ids !== undefined ? `q:${ids.join(",")}` : "q:err",
    knowledge !== undefined ? `k:${knowledge.join(",")}` : "k:err",
    tables !== undefined ? `t:${tables.join(",")}` : "t:err",
    `e:${errors?.question ? 1 : 0}${errors?.knowledge ? 1 : 0}${errors?.table ? 1 : 0}`,
  ].join("|");
  useEffect(() => {
    hydrate?.(userId, { ids, knowledge, tables, errors });
    // signature 代表內容；陣列與 errors 每次 render 都是新的，不能直接放進依賴
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrate, userId, signature]);
  return null;
}
