"use client";

import { useChapterPaused } from "@/components/reading/ChapterBoundary";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  broadcastActiveUid,
  broadcastAuthUidChanged,
  dispatchBeforeAuthReload,
  dispatchViewerUidChanged,
  isPrivatePagePath,
  isUidSwitchOrLogout,
  subscribeAuthSync,
} from "@/lib/auth-sync";
import { reconcileKey } from "@/lib/ai/key-store";
import { clearTabActivityOnAccountChange } from "@/lib/logout-cleanup";
import {
  classifyApiMeHttpResponse,
  shouldReconcileAiKeyForStatus,
  type AuthStatus,
} from "@/lib/viewer-auth";

export type ViewerActivePlan = {
  id: string;
  title: string;
  examDate: string | null;
};

export type ViewerSchoolPlan = {
  id: string;
  title: string;
  examDate: string | null;
  subjectId: string;
  chapterIds: number[];
};

export type Viewer = {
  /** A08：authenticated（已登入）／unauthenticated（確認未登入）／unavailable（暫時無法驗證） */
  authStatus: AuthStatus;
  loggedIn: boolean;
  userId: string | null;
  displayName: string | null;
  admin: boolean;
  devMode: boolean;
  activePlan: ViewerActivePlan | null;
  activeSchoolPlans: ViewerSchoolPlan[];
  hasExpiredSchoolPlans: boolean;
  /** 是否曾建立過任何國考或期中期末目標（含進行中與已結束／已封存），供整體作答進度預設規則使用 */
  hasAnyPlan: boolean;
};

type ViewerState = Viewer & {
  /** 還沒問到 /api/me(第一次載入) */
  loading: boolean;
  /** 登入登出、切換 dev mode 之後重新讀取 */
  refresh: (options?: { broadcast?: boolean }) => Promise<void>;
};

const anonymous: Viewer = {
  authStatus: "unauthenticated",
  loggedIn: false,
  userId: null,
  displayName: null,
  admin: false,
  devMode: false,
  activePlan: null,
  activeSchoolPlans: [],
  hasExpiredSchoolPlans: false,
  hasAnyPlan: false,
};

const unavailableViewer: Viewer = {
  ...anonymous,
  authStatus: "unavailable",
};

const ViewerContext = createContext<ViewerState>({ ...anonymous, loading: true, refresh: async () => {} });

async function fetchViewer(): Promise<Viewer | null> {
  try {
    const res = await fetch("/api/me", { cache: "no-store" });
    let data: Partial<Viewer> | null = null;
    try {
      data = (await res.json()) as Partial<Viewer>;
    } catch {
      data = null;
    }
    const status = classifyApiMeHttpResponse(res.ok, data);
    if (status === "unavailable" || !data) return null;
    return {
      ...anonymous,
      ...data,
      authStatus: status,
      loggedIn: status === "authenticated",
      userId: status === "authenticated" ? (data.userId ?? null) : null,
    };
  } catch {
    // 網路失敗就視為暫時無法驗證
  }
  return null;
}

const VISIBILITY_REFRESH_COOLDOWN_MS = 60_000;

/**
 * 目前使用者，在瀏覽器端讀 /api/me。
 * 知識頁是預先產生的靜態頁(伺服器端不知道是誰在看)，登入狀態、admin 與 dev mode 都從這裡拿。
 * 真正的授權仍在 server action 與 RLS 裡，這裡只決定要不要顯示按鈕。
 *
 * 跨分頁保護（16a #5）：
 * - 偵測到 UID 變更（A → 未登入，或 A → B）時發出全站事件，並以 BroadcastChannel（退回 storage event）通知其他分頁
 * - 私人頁收到通知時先派發 BEFORE_AUTH_RELOAD_EVENT（讓作答頁先存入原帳號 outbox），再整頁重載
 * - 非私人頁清除本分頁搜尋記憶體／返回狀態，並讓收藏、進度等 client 狀態重讀
 * - 私人頁監聽 pageshow（event.persisted），從 bfcache 回到頁面時核對 /api/me，UID 不符即重載
 */
export function ViewerProvider({ children }: { children: React.ReactNode }) {
  const paused = useChapterPaused();
  const [viewer, setViewer] = useState<Viewer>(anonymous);
  const [loading, setLoading] = useState(true);
  const lastFetchAtRef = useRef(0);
  const currentUidRef = useRef<string | null>(null);
  const loadingRef = useRef(true);
  const reloadingRef = useRef(false);

  const handleUidTransition = useCallback(
    (
      prevUserId: string | null,
      nextUserId: string | null,
      source: "local" | "remote",
      shouldBroadcast: boolean,
    ): boolean => {
      if (!isUidSwitchOrLogout(prevUserId, nextUserId)) return false;

      reconcileKey(nextUserId, prevUserId ?? undefined);
      if (source === "local" && shouldBroadcast) {
        broadcastAuthUidChanged(prevUserId, nextUserId);
      }

      const detail = { prevUserId, nextUserId, source };
      const pathname = typeof window !== "undefined" ? window.location.pathname : "";

      if (isPrivatePagePath(pathname)) {
        if (!reloadingRef.current) {
          reloadingRef.current = true;
          dispatchBeforeAuthReload(detail);
          clearTabActivityOnAccountChange();
          dispatchViewerUidChanged(detail);
          window.location.reload();
        }
        return true;
      }

      clearTabActivityOnAccountChange();
      dispatchViewerUidChanged(detail);
      return false;
    },
    [],
  );

  const applyFetchedViewer = useCallback(
    (next: Viewer, options?: { broadcast?: boolean; initial?: boolean }) => {
      const prevUid = currentUidRef.current;
      const nextUid = next.authStatus === "authenticated" ? next.userId : null;
      const shouldBroadcast = options?.broadcast ?? true;

      // A08：只有在確認已登入或確認未登入時才校對 AI 金鑰；暫時無法驗證絕不清金鑰
      if (shouldReconcileAiKeyForStatus(next.authStatus)) {
        reconcileKey(nextUid);
      }
      currentUidRef.current = nextUid;
      loadingRef.current = false;
      setViewer(next);
      setLoading(false);

      if (options?.initial) {
        // 首次載入取得已登入帳號時，通知仍停在前一帳號的舊分頁偵測 A → B 換帳號
        if (nextUid) broadcastActiveUid(nextUid);
        return;
      }

      handleUidTransition(prevUid, nextUid, "local", shouldBroadcast);
    },
    [handleUidTransition],
  );

  const applyUnavailableViewer = useCallback(() => {
    // A08：Auth 暫時失敗時不呼叫 reconcileKey(null)，保留有效 AI 金鑰；暫停個人操作待恢復後重試
    loadingRef.current = false;
    setViewer(unavailableViewer);
    setLoading(false);
  }, []);

  const refresh = useCallback(
    async (options?: { broadcast?: boolean }) => {
      lastFetchAtRef.current = Date.now();
      const next = await fetchViewer();
      if (next) {
        applyFetchedViewer(next, { broadcast: options?.broadcast ?? true });
      } else {
        applyUnavailableViewer();
      }
    },
    [applyFetchedViewer, applyUnavailableViewer],
  );

  useEffect(() => {
    if (paused) return;
    let active = true;
    lastFetchAtRef.current = Date.now();
    void fetchViewer().then((next) => {
      if (!active) return;
      if (next) {
        applyFetchedViewer(next, { initial: true });
      } else {
        applyUnavailableViewer();
      }
    });
    return () => {
      active = false;
    };
  }, [paused, applyFetchedViewer, applyUnavailableViewer]);

  // 監聽其他分頁的登出／換帳號通知（BroadcastChannel，不支援時退回 storage event）
  useEffect(() => {
    if (paused) return;
    return subscribeAuthSync((msg) => {
      const prevUid = currentUidRef.current;
      const pathname = window.location.pathname;

      if (msg.type === "uid-active") {
        // 僅在目前分頁原本已登入為不同帳號（A → B）時觸發
        if (!prevUid || prevUid === msg.userId) return;
        const reloading = handleUidTransition(prevUid, msg.userId, "remote", false);
        if (!reloading) {
          void refresh({ broadcast: false });
        }
        return;
      }

      // msg.type === "uid-changed"
      const effectivePrev =
        prevUid ?? (loadingRef.current && isPrivatePagePath(pathname) ? msg.prevUserId : null);

      if (isUidSwitchOrLogout(effectivePrev, msg.nextUserId)) {
        const reloading = handleUidTransition(effectivePrev, msg.nextUserId, "remote", false);
        if (reloading) return;

        if (msg.nextUserId === null) {
          currentUidRef.current = null;
          loadingRef.current = false;
          setViewer(anonymous);
          setLoading(false);
        } else {
          void refresh({ broadcast: false });
        }
        return;
      }

      // 即使本分頁原先未登入（如 /search 公開頁），另一分頁登出時仍一併清掉本分頁記憶體中的近期搜尋與返回狀態
      if (msg.prevUserId && msg.nextUserId === null) {
        clearTabActivityOnAccountChange();
      }
    });
  }, [paused, handleUidTransition, refresh]);

  // 私人頁從瀏覽器上一頁快取（bfcache）回復時核對 /api/me，UID 不一致立即重載
  useEffect(() => {
    if (paused) return;
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      if (!isPrivatePagePath(window.location.pathname)) return;
      const expectedUid = currentUidRef.current;
      void fetchViewer().then((next) => {
        if (!next || !shouldReconcileAiKeyForStatus(next.authStatus)) return;
        const nextUid = next.authStatus === "authenticated" ? next.userId : null;
        reconcileKey(nextUid);
        if (nextUid !== expectedUid && !reloadingRef.current) {
          reloadingRef.current = true;
          if (expectedUid) {
            dispatchBeforeAuthReload({ prevUserId: expectedUid, nextUserId: nextUid, source: "remote" });
          }
          clearTabActivityOnAccountChange();
          window.location.reload();
        }
      });
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [paused]);

  // 只有已登入時才載入 Supabase 客戶端監聽 auth 狀態變化，避免未登入首屏多載 250KB JS
  useEffect(() => {
    if (paused) return;
    if (!viewer.loggedIn) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void import("@/lib/supabase").then(({ createClient }) => {
      if (!active) return;
      const { data } = createClient().auth.onAuthStateChange((event) => {
        if (event === "SIGNED_IN" || event === "SIGNED_OUT") void refresh();
      });
      unsubscribe = () => data.subscription.unsubscribe();
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [paused, viewer.loggedIn, refresh]);

  // 只在未登入時監聽切回分頁（接住在別的分頁登入的狀態），並節流 60 秒；已登入者由 onAuthStateChange 負責
  useEffect(() => {
    if (paused) return;
    if (loading || viewer.loggedIn) return;
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastFetchAtRef.current < VISIBILITY_REFRESH_COOLDOWN_MS) return;
      void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [paused, loading, viewer.loggedIn, refresh]);

  return <ViewerContext.Provider value={paused ? { ...anonymous, loading: true, refresh: async () => {} } : { ...viewer, loading, refresh }}>{children}</ViewerContext.Provider>;
}

export function useViewer() {
  return useContext(ViewerContext);
}
