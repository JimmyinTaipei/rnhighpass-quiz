"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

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
  refresh: () => Promise<void>;
};

const anonymous: Viewer = {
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

const ViewerContext = createContext<ViewerState>({ ...anonymous, loading: true, refresh: async () => {} });

async function fetchViewer(): Promise<Viewer | null> {
  try {
    const res = await fetch("/api/me", { cache: "no-store" });
    if (res.ok) return (await res.json()) as Viewer;
  } catch {
    // 網路失敗就維持目前狀態
  }
  return null;
}

const VISIBILITY_REFRESH_COOLDOWN_MS = 60_000;

/**
 * 目前使用者，在瀏覽器端讀 /api/me。
 * 知識頁是預先產生的靜態頁(伺服器端不知道是誰在看)，登入狀態、admin 與 dev mode 都從這裡拿。
 * 真正的授權仍在 server action 與 RLS 裡，這裡只決定要不要顯示按鈕。
 */
export function ViewerProvider({ children }: { children: React.ReactNode }) {
  const [viewer, setViewer] = useState<Viewer>(anonymous);
  const [loading, setLoading] = useState(true);
  const lastFetchAtRef = useRef(0);

  const refresh = useCallback(async () => {
    lastFetchAtRef.current = Date.now();
    const next = await fetchViewer();
    if (next) setViewer(next);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    lastFetchAtRef.current = Date.now();
    void fetchViewer().then((next) => {
      if (!active) return;
      if (next) setViewer(next);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  // 只有已登入時才載入 Supabase 客戶端監聽 auth 狀態變化，避免未登入首屏多載 250KB JS
  useEffect(() => {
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
  }, [viewer.loggedIn, refresh]);

  // 只在未登入時監聽切回分頁（接住在別的分頁登入的狀態），並節流 60 秒；已登入者由 onAuthStateChange 負責
  useEffect(() => {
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
  }, [loading, viewer.loggedIn, refresh]);

  return <ViewerContext.Provider value={{ ...viewer, loading, refresh }}>{children}</ViewerContext.Provider>;
}

export function useViewer() {
  return useContext(ViewerContext);
}
