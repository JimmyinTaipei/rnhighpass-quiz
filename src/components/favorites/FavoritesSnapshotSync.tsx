"use client";

import { useEffect } from "react";
import { useFavorites, type FavoriteSnapshot } from "./FavoritesProvider";

/**
 * 37-1：收藏本頁把 server 剛查到的完整收藏清單交給全站快取，讓頁上的數字（FavoriteCount、各科小計）
 * 跟清單同一個來源。原本數字來自進站時抓一次的 client 快取，別台裝置取消收藏後清單變了、數字卻沒變。
 * 不新增查詢：資料是頁面本來就查的
 */
export function FavoritesSnapshotSync({ userId, ids, knowledge, tables }: { userId: string } & FavoriteSnapshot) {
  const favorites = useFavorites();
  const hydrate = favorites?.hydrate;
  const signature = `${ids.join(",")}|${knowledge.join(",")}|${tables.join(",")}`;
  useEffect(() => {
    hydrate?.(userId, { ids, knowledge, tables });
    // signature 代表內容；陣列每次 render 都是新的，不能直接放進依賴
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrate, userId, signature]);
  return null;
}
