"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ParentLink } from "@/lib/nav-items";

// 返回鍵「沒有站內上一頁時」的去處（批次 27d 原為固定去處；12-10 改成只當退路）。
// 返回鍵一律先回瀏覽紀錄的上一頁（useBackLink）；直接打網址進來、沒有上一頁時才去這裡。
// 目前只有章節閱讀頁登記（去該科的科目頁）；換章改用取代，不會累積紀錄。
// 去處需要資料（這章屬於哪一科），純函式 parentOf 拿不到，所以由有資料的頁面元件（ReadingSidebar）登記，
// 手機頂欄與電腦版返回鍵都讀這裡。登記的元件卸載時自動清掉。

interface BackOverrideValue {
  source: ParentLink | null;
  setSource: (link: ParentLink | null) => void;
  override: ParentLink | null;
  setOverride: (link: ParentLink | null) => void;
  /** 作答中隱藏手機頂欄（批次 30）：作答列已有「‹ 離開」，兩個返回意思一樣 */
  hideMobileBar: boolean;
  setHideMobileBar: (hide: boolean) => void;
}

const BackOverrideContext = createContext<BackOverrideValue>({
  source: null,
  setSource: () => {},
  override: null,
  setOverride: () => {},
  hideMobileBar: false,
  setHideMobileBar: () => {},
});

export function BackOverrideProvider({ children }: { children: React.ReactNode }) {
  const [source, setSource] = useState<ParentLink | null>(null);
  const [override, setOverride] = useState<ParentLink | null>(null);
  const [hideMobileBar, setHideMobileBar] = useState(false);
  const value = useMemo(() => ({ override, setOverride, hideMobileBar, setHideMobileBar, source, setSource }), [override, hideMobileBar, source]);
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

/** 目前登記的退路去處；沒有時 null（退路用 parentOf） */
export function useBackOverride(): ParentLink | null {
  return useContext(BackOverrideContext).override;
}

/** 掛在需要指定退路的頁面元件裡：href、label 變了就更新，卸載時清掉 */
export function useRegisterBackOverride(link: ParentLink | null) {
  const { setOverride } = useContext(BackOverrideContext);
  const href = link?.href;
  const label = link?.label;
  useEffect(() => {
    setOverride(href && label ? { href, label } : null);
    return () => setOverride(null);
  }, [href, label, setOverride]);
}


// 看考題從已驗證的小節進入時，共用返回鍵直接回原章位置。
export function ChapterSource({ href }: { href: string }) {
  const { setSource } = useContext(BackOverrideContext);
  useEffect(() => {
    setSource({ href, label: "回到本節考題" });
    return () => setSource(null);
  }, [href, setSource]);
  return null;
}

export function useChapterSource() {
  return useContext(BackOverrideContext).source;
}
