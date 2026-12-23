"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  listFavoriteIds,
  setFavorite,
  setKnowledgeFavorite,
  setTableFavorite,
  type ListFavoriteIdsResult,
} from "@/lib/actions";
import {
  ALL_FAVORITE_ERRORS,
  NO_FAVORITE_ERRORS,
  favoriteKeyOf,
  hasAnySuccessfulCategory,
  mergeFavoriteSets,
  type FavoriteFailedMap,
  type FavoriteKind,
  type PartialFavoriteSnapshot,
} from "@/lib/favorites-state";
import { AUTH_UNAVAILABLE_COPY } from "@/lib/account-guard";
import { useViewer } from "@/components/viewer/ViewerProvider";

export type { FavoriteKind, PartialFavoriteSnapshot };

export type FavoriteSnapshot = PartialFavoriteSnapshot;

interface FavoritesContextValue {
  /** null = 還在載入 */
  loggedIn: boolean | null;
  isFavorite: (id: string, kind?: FavoriteKind) => boolean;
  isPending: (id: string, kind?: FavoriteKind) => boolean;
  count: (kind: FavoriteKind) => number;
  /** A09／B16：各類收藏最近一次查詢是否失敗（失敗的類別仍保留上一份同帳號快取） */
  failedKinds: FavoriteFailedMap;
  /** 成功回傳 null；失敗回傳原因(狀態已自動退回) */
  toggle: (
    id: string,
    kind?: FavoriteKind,
    /** 指定要變成的狀態（復原用）；不給就是反轉目前狀態 */
    to?: boolean,
  ) => Promise<"not_logged_in" | "favorites_limit" | "account_changed" | "auth_unavailable" | "failed" | null>;
  /** 重新抓取目前帳號的收藏狀態（供「刪除我的所有紀錄」與讀取失敗重試等情境立即同步） */
  refresh: () => Promise<void>;
  /**
   * 用伺服器剛查到的收藏清單逐類更新快取（37-1／A09／B16：
   * 只覆蓋本次查詢成功的類別；失敗的類別保留上一份同帳號快取。
   * userId 跟目前登入者不同就忽略；送出中的那幾個保留本機狀態）
   */
  hydrate: (userId: string, snapshot: PartialFavoriteSnapshot) => void;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

/** 分頁藏在背景超過這麼久，回到前景時重新抓一次（37-1：另一台裝置改過收藏，這台的星號與數字才會對上） */
const STALE_AFTER_HIDDEN_MS = 30 * 60 * 1000;
const SESSION_CACHE_PREFIX = "favorites:cache:v1:";

function readSessionCache(userId: string): Set<string> | null {
  try {
    const raw = sessionStorage.getItem(`${SESSION_CACHE_PREFIX}${userId}`);
    if (!raw) return null;
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return null;
    return new Set(arr.filter((v): v is string => typeof v === "string"));
  } catch {
    return null;
  }
}

function writeSessionCache(userId: string, nextIds: Set<string>) {
  try {
    sessionStorage.setItem(`${SESSION_CACHE_PREFIX}${userId}`, JSON.stringify([...nextIds]));
  } catch {
    // 略過私密模式或容量不足
  }
}

function clearSessionCache(userId: string) {
  try {
    sessionStorage.removeItem(`${SESSION_CACHE_PREFIX}${userId}`);
  } catch {
    // ignore
  }
}

function isUserScopeKey(key: string): boolean {
  return key !== "loading" && key !== "anon" && key !== "unavailable";
}

function toPartialSnapshot(res: ListFavoriteIdsResult): PartialFavoriteSnapshot {
  return {
    ...(res.questions.ok ? { ids: res.questions.ids } : {}),
    ...(res.knowledge.ok ? { knowledge: res.knowledge.ids } : {}),
    ...(res.tables.ok ? { tables: res.tables.ids } : {}),
    errors: {
      question: !res.questions.ok,
      knowledge: !res.knowledge.ok,
      table: !res.tables.ok,
    },
  };
}

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const viewer = useViewer();
  const viewerKey = viewer.loading
    ? "loading"
    : viewer.authStatus === "unavailable"
      ? "unavailable"
      : viewer.loggedIn && viewer.userId
        ? viewer.userId
        : "anon";
  const [prevViewerKey, setPrevViewerKey] = useState(viewerKey);
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [ids, setIds] = useState<Set<string>>(() => new Set());
  const [failedKinds, setFailedKinds] = useState<FavoriteFailedMap>(NO_FAVORITE_ERRORS);
  const pendingRef = useRef(new Set<string>());
  const [pending, setPending] = useState<Set<string>>(() => new Set());
  const requestSeqRef = useRef(0);
  const activeKeyRef = useRef(viewerKey);

  // 帳號切換或確認登出時立即清空，不殘留前一個帳號的星號畫面；
  // A08／A09：暫時無法驗證（unavailable）時保留原同帳號快取，不誤清 sessionStorage；
  // 同一分頁重整且 sessionStorage 有同帳號快取時先帶入，消除星號初幀閃爍（Muse #7）
  if (prevViewerKey !== viewerKey) {
    setPrevViewerKey(viewerKey);
    setPending(new Set());
    if (viewerKey === "anon") {
      if (isUserScopeKey(prevViewerKey)) clearSessionCache(prevViewerKey);
      setIds(new Set());
      setLoggedIn(false);
      setFailedKinds(NO_FAVORITE_ERRORS);
    } else if (viewerKey === "loading") {
      setIds(new Set());
      setLoggedIn(null);
      setFailedKinds(NO_FAVORITE_ERRORS);
    } else if (viewerKey === "unavailable") {
      setFailedKinds(ALL_FAVORITE_ERRORS);
    } else {
      const cached = typeof window !== "undefined" ? readSessionCache(viewerKey) : null;
      setIds(cached ?? new Set());
      setLoggedIn(cached ? true : null);
      setFailedKinds(NO_FAVORITE_ERRORS);
    }
  }

  /** A09／B16：逐類覆蓋快取，失敗類別保留既有同帳號快取；送出中的收藏保留本機（樂觀）狀態 */
  const applyPartial = useCallback((targetUserId: string, snapshot: PartialFavoriteSnapshot) => {
    setIds((prev) => {
      const merged = mergeFavoriteSets(prev, snapshot, pendingRef.current);
      if (isUserScopeKey(targetUserId) && hasAnySuccessfulCategory(snapshot)) {
        writeSessionCache(targetUserId, merged);
      }
      return merged;
    });
    if (snapshot.errors) {
      setFailedKinds((prev) => ({
        question: snapshot.errors?.question ?? prev.question,
        knowledge: snapshot.errors?.knowledge ?? prev.knowledge,
        table: snapshot.errors?.table ?? prev.table,
      }));
    }
  }, []);

  const applyServerResult = useCallback(
    (targetUserId: string, res: ListFavoriteIdsResult) => {
      if (res.status === "unavailable") {
        // A08／A09：暫時無法驗證身分，不切回訪客、不清空快取
        setFailedKinds(ALL_FAVORITE_ERRORS);
        return;
      }
      if (res.status === "unauthenticated") {
        if (isUserScopeKey(targetUserId)) clearSessionCache(targetUserId);
        setLoggedIn(false);
        setIds(new Set());
        setFailedKinds(NO_FAVORITE_ERRORS);
        return;
      }
      if (res.userId && isUserScopeKey(targetUserId) && res.userId !== targetUserId) {
        return;
      }
      const ownerId = res.userId ?? targetUserId;
      setLoggedIn(true);
      applyPartial(ownerId, toPartialSnapshot(res));
    },
    [applyPartial],
  );

  const fetchAndApply = useCallback(async () => {
    const targetKey = activeKeyRef.current;
    if (!isUserScopeKey(targetKey)) return;
    const seq = ++requestSeqRef.current;
    try {
      const res = await listFavoriteIds();
      if (seq !== requestSeqRef.current) return;
      applyServerResult(targetKey, res);
    } catch {
      if (seq !== requestSeqRef.current) return;
      // A09：暫時網路或伺服器例外時保留既有同帳號快取，不誤判為未登入
      setFailedKinds(ALL_FAVORITE_ERRORS);
    }
  }, [applyServerResult]);

  useEffect(() => {
    activeKeyRef.current = viewerKey;
    pendingRef.current.clear();

    if (!isUserScopeKey(viewerKey)) {
      // 讓進行中的舊請求失效（未登入、登出或暫時無法驗證時 0 次 Supabase 查詢）
      requestSeqRef.current += 1;
      return;
    }

    let cancelled = false;
    const seq = ++requestSeqRef.current;
    listFavoriteIds()
      .then((res) => {
        if (cancelled || seq !== requestSeqRef.current) return;
        applyServerResult(viewerKey, res);
      })
      .catch(() => {
        if (cancelled || seq !== requestSeqRef.current) return;
        // A09：保留上一份同帳號快取並標記讀取失敗
        setFailedKinds(ALL_FAVORITE_ERRORS);
      });
    return () => {
      cancelled = true;
    };
  }, [viewerKey, applyServerResult]);

  // 37-1：分頁在背景放很久（例：手機取消收藏時電腦開著），回到前景時重新抓一次。
  // 只有藏超過 30 分鐘才抓，3,000 人一天約數千次輕量查詢（3 個 select，只回 id）
  useEffect(() => {
    if (!isUserScopeKey(viewerKey)) return;
    let hiddenAt: number | null = null;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt !== null && Date.now() - hiddenAt >= STALE_AFTER_HIDDEN_MS) void fetchAndApply();
      hiddenAt = null;
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [viewerKey, fetchAndApply]);

  const hydrate = useCallback(
    (userId: string, snapshot: PartialFavoriteSnapshot) => {
      if (activeKeyRef.current !== userId) return;
      // 讓還在路上的舊 listFavoriteIds 結果失效，以伺服器這份逐類結果為準
      requestSeqRef.current += 1;
      setLoggedIn(true);
      applyPartial(userId, snapshot);
    },
    [applyPartial],
  );

  const refresh = useCallback(async () => {
    pendingRef.current.clear();
    setPending(new Set());
    if (activeKeyRef.current === "anon") {
      requestSeqRef.current += 1;
      setLoggedIn(false);
      setIds(new Set());
      setFailedKinds(NO_FAVORITE_ERRORS);
      return;
    }
    if (!isUserScopeKey(activeKeyRef.current)) return;
    await fetchAndApply();
  }, [fetchAndApply]);

  const isFavorite = useCallback(
    (id: string, kind: FavoriteKind = "question") => ids.has(favoriteKeyOf(id, kind)),
    [ids],
  );

  const toggle = useCallback(
    async (id: string, kind: FavoriteKind = "question", to?: boolean) => {
      if (loggedIn === false) return "not_logged_in" as const;
      const key = favoriteKeyOf(id, kind);
      if (pendingRef.current.has(key)) return null;
      const capturedViewerKey = activeKeyRef.current;
      if (capturedViewerKey === "unavailable") return "auth_unavailable" as const;
      if (!isUserScopeKey(capturedViewerKey)) return "failed" as const;
      pendingRef.current.add(key);
      setPending(new Set(pendingRef.current));
      const next = to ?? !ids.has(key);
      const apply = (on: boolean) =>
        setIds((prev) => {
          const copy = new Set(prev);
          if (on) copy.add(key);
          else copy.delete(key);
          if (isUserScopeKey(capturedViewerKey)) {
            writeSessionCache(capturedViewerKey, copy);
          }
          return copy;
        });
      apply(next); // optimistic
      try {
        const res = kind === "table"
          ? await setTableFavorite(id, next, capturedViewerKey)
          : kind === "knowledge" ? await setKnowledgeFavorite(id, next, capturedViewerKey) : await setFavorite(id, next, capturedViewerKey);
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
          if (res.reason === "account_changed") {
            return "account_changed" as const;
          }
          if (res.reason === AUTH_UNAVAILABLE_COPY) return "auth_unavailable" as const;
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
      isPending: (id, kind = "question") => pending.has(favoriteKeyOf(id, kind)),
      count: (kind) => [...ids].filter((key) => key.startsWith(`${kind}:`)).length,
      failedKinds,
      toggle,
      refresh,
      hydrate,
    }}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesContextValue | null {
  return useContext(FavoritesContext);
}

/** DEV 預覽專用：記憶體內收藏狀態，與正式站共用同一顆 FavoriteButton，不寫 Supabase 或 sessionStorage */
export function PreviewFavoritesProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<Set<string>>(() => new Set());
  const isFavorite = useCallback(
    (id: string, kind: FavoriteKind = "question") => ids.has(favoriteKeyOf(id, kind)),
    [ids],
  );
  const toggle = useCallback(
    async (id: string, kind: FavoriteKind = "question", to?: boolean) => {
      const key = favoriteKeyOf(id, kind);
      setIds((prev) => {
        const copy = new Set(prev);
        const next = to ?? !copy.has(key);
        if (next) copy.add(key);
        else copy.delete(key);
        return copy;
      });
      return null;
    },
    [],
  );
  const noopRefresh = useCallback(async () => {}, []);
  const noopHydrate = useCallback(() => {}, []);

  return (
    <FavoritesContext.Provider
      value={{
        loggedIn: true,
        isFavorite,
        isPending: () => false,
        count: (kind) => [...ids].filter((key) => key.startsWith(`${kind}:`)).length,
        failedKinds: NO_FAVORITE_ERRORS,
        toggle,
        refresh: noopRefresh,
        hydrate: noopHydrate,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}
