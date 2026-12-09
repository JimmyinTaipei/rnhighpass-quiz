"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ParentLink } from "@/lib/nav-items";

// 返回鍵的「固定去處」（批次 27d）。
// 一般頁面的返回鍵回瀏覽紀錄的上一頁（useBackLink）；少數頁面例外，一律回固定的一頁。
// 目前只有章節閱讀頁：用下拉換章會累積很多歷史，回上一頁只會在章之間來回，所以固定回該科的科目頁。
// 固定去處需要資料（這章屬於哪一科），純函式 parentOf 拿不到，所以由有資料的頁面元件（ReadingSidebar）登記，
// 手機頂欄與電腦版返回鍵都讀這裡。登記的元件卸載時自動清掉。

interface BackOverrideValue {
  override: ParentLink | null;
  setOverride: (link: ParentLink | null) => void;
  /** 作答中隱藏手機頂欄（批次 30）：作答列已有「‹ 離開」，兩個返回意思一樣 */
  hideMobileBar: boolean;
  setHideMobileBar: (hide: boolean) => void;
}

const BackOverrideContext = createContext<BackOverrideValue>({
  override: null,
  setOverride: () => {},
  hideMobileBar: false,
  setHideMobileBar: () => {},
});

export function BackOverrideProvider({ children }: { children: React.ReactNode }) {
  const [override, setOverride] = useState<ParentLink | null>(null);
  const [hideMobileBar, setHideMobileBar] = useState(false);
  const value = useMemo(() => ({ override, setOverride, hideMobileBar, setHideMobileBar }), [override, hideMobileBar]);
  return <BackOverrideContext.Provider value={value}>{children}</BackOverrideContext.Provider>;
}

/** 手機頂欄要不要隱藏（MobileTopBar 讀；電腦版沒有這條頂欄） */
export function useMobileBarHidden(): boolean {
  return useContext(BackOverrideContext).hideMobileBar;
}

/** 掛在作答中的元件：hide 為 true 時手機頂欄隱藏，卸載或 hide 變 false 時恢復 */
export function useHideMobileTopBar(hide: boolean) {
  const { setHideMobileBar } = useContext(BackOverrideContext);
  useEffect(() => {
    if (!hide) return;
    setHideMobileBar(true);
    return () => setHideMobileBar(false);
  }, [hide, setHideMobileBar]);
}

/** 目前登記的固定返回去處；沒有時 null（照一般規則回上一頁） */
export function useBackOverride(): ParentLink | null {
  return useContext(BackOverrideContext).override;
}

/** 掛在有固定去處的頁面元件裡：href、label 變了就更新，卸載時清掉 */
export function useRegisterBackOverride(link: ParentLink | null) {
  const { setOverride } = useContext(BackOverrideContext);
  const href = link?.href;
  const label = link?.label;
  useEffect(() => {
    setOverride(href && label ? { href, label } : null);
    return () => setOverride(null);
  }, [href, label, setOverride]);
}
