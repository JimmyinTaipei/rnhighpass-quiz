"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { listFavoriteIds, setFavorite, setKnowledgeFavorite, setTableFavorite } from "@/lib/actions";
import { useViewer } from "@/components/viewer/ViewerProvider";

/** question = 題目 id；knowledge = "slug" / "slug#段落id"；table = 持久 kb- 表格 id */
export type FavoriteKind = "question" | "knowledge" | "table";

interface FavoritesContextValue {
  /** null = 還在載入 */
  loggedIn: boolean | null;
  isFavorite: (id: string, kind?: FavoriteKind) => boolean;
  isPending: (id: string, kind?: FavoriteKind) => boolean;
  count: (kind: FavoriteKind) => number;
  /** 成功回傳 null；失敗回傳原因(狀態已自動退回) */
  toggle: (
    id: string,
    kind?: FavoriteKind,
    /** 指定要變成的狀態（復原用）；不給就是反轉目前狀態 */
    to?: boolean,
  ) => Promise<"not_logged_in" | "favorites_limit" | "failed" | null>;
  /** 重新抓取目前帳號的收藏狀態（供「刪除我的所有紀錄」等情境立即同步） */
  refresh: () => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

/**
 * 收藏狀態的 client 端快取。
 *
 * 刻意在掛載後才用 action 抓，而不是在 (site)/layout 裡 server 端查：
 * layout 讀 cookies 會讓各頁的 loading.tsx 失效(見 NavBar 的註解)。
 * 收藏清單通常只有幾十到幾百個 id，抓一次整站共用。題目與知識頁分兩組存，key 加上前綴。
 * 跟著 ViewerProvider 的 viewer.userId 變動自動同步：登出立即清空、換帳號重新載入。
 */
const keyOf = (id: string, kind: FavoriteKind) => `${kind}:${id}`;

function buildIdSet(res: { ids: string[]; knowledge: string[]; tables: string[] }): Set<string> {
  return new Set([
    ...res.ids.map((id) => keyOf(id, "question")),
    ...res.knowledge.map((t) => keyOf(t, "knowledge")),
    ...res.tables.map((t) => keyOf(t, "table")),
  ]);
}

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const viewer = useViewer();
  const viewerKey = viewer.loading ? "loading" : viewer.loggedIn && viewer.userId ? viewer.userId : "anon";
  const [prevViewerKey, setPrevViewerKey] = useState(viewerKey);
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [ids, setIds] = useState<Set<string>>(() => new Set());
  const pendingRef = useRef(new Set<string>());
  const [pending, setPending] = useState<Set<string>>(() => new Set());
  const requestSeqRef = useRef(0);
  const activeKeyRef = useRef(viewerKey);

  // 帳號切換或登出時在同一次 render 立即清空，不殘留前一個帳號的星號畫面
  if (prevViewerKey !== viewerKey) {
    setPrevViewerKey(viewerKey);
    setIds(new Set());
    setPending(new Set());
    setLoggedIn(viewerKey === "anon" ? false : null);
  }

  const fetchAndApply = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    try {
      const res = await listFavoriteIds();
      if (seq !== requestSeqRef.current) return;
      setLoggedIn(res.loggedIn);
      setIds(res.loggedIn ? buildIdSet(res) : new Set());
    } catch {
      if (seq !== requestSeqRef.current) return;
      setLoggedIn(false);
      setIds(new Set());
    }
  }, []);

  useEffect(() => {
    activeKeyRef.current = viewerKey;
    pendingRef.current.clear();

    if (viewerKey === "loading" || viewerKey === "anon") {
      // 讓進行中的舊請求失效（未登入或登出時 0 次 Supabase 查詢）
      requestSeqRef.current += 1;
      return;
    }

    let cancelled = false;
    const seq = ++requestSeqRef.current;
    listFavoriteIds()
      .then((res) => {
        if (cancelled || seq !== requestSeqRef.current) return;
        setLoggedIn(res.loggedIn);
        setIds(res.loggedIn ? buildIdSet(res) : new Set());
      })
      .catch(() => {
        if (cancelled || seq !== requestSeqRef.current) return;
        setLoggedIn(false);
        setIds(new Set());
      });
    return () => {
      cancelled = true;
    };
  }, [viewerKey]);

  const refresh = useCallback(async () => {
    pendingRef.current.clear();
    setPending(new Set());
    if (activeKeyRef.current === "anon") {
      requestSeqRef.current += 1;
      setLoggedIn(false);
      setIds(new Set());
      return;
    }
    await fetchAndApply();
  }, [fetchAndApply]);

  const isFavorite = useCallback(
    (id: string, kind: FavoriteKind = "question") => ids.has(keyOf(id, kind)),
    [ids],
  );

  const toggle = useCallback(
    async (id: string, kind: FavoriteKind = "question", to?: boolean) => {
      if (loggedIn === false) return "not_logged_in" as const;
      const key = keyOf(id, kind);
      if (pendingRef.current.has(key)) return null;
      const capturedViewerKey = activeKeyRef.current;
      pendingRef.current.add(key);
      setPending(new Set(pendingRef.current));
      const next = to ?? !ids.has(key);
      const apply = (on: boolean) =>
        setIds((prev) => {
          const copy = new Set(prev);
          if (on) copy.add(key);
          else copy.delete(key);
          return copy;
        });
      apply(next); // optimistic
      try {
        const res = kind === "table"
          ? await setTableFavorite(id, next)
          : kind === "knowledge" ? await setKnowledgeFavorite(id, next) : await setFavorite(id, next);
        if (activeKeyRef.current !== capturedViewerKey) return null;
        if (!res.ok) {
          apply(!next);
          if (res.reason === "not_logged_in") {
            setLoggedIn(false);
            return "not_logged_in" as const;
          }
          if (res.reason === "favorites_limit") {
            return "favorites_limit" as const;
          }
          return "failed" as const;
        }
        return null;
      } catch {
        if (activeKeyRef.current !== capturedViewerKey) return null;
        apply(!next);
        return "failed" as const;
      } finally {
        if (activeKeyRef.current === capturedViewerKey) {
          pendingRef.current.delete(key);
          setPending(new Set(pendingRef.current));
        }
      }
    },
    [ids, loggedIn],
  );

  return (
    <FavoritesContext.Provider value={{
      loggedIn,
      isFavorite,
      isPending: (id, kind = "question") => pending.has(keyOf(id, kind)),
      count: (kind) => [...ids].filter((key) => key.startsWith(`${kind}:`)).length,
      toggle,
      refresh,
    }}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesContextValue | null {
  return useContext(FavoritesContext);
}
