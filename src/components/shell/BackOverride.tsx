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
}

const BackOverrideContext = createContext<BackOverrideValue>({ override: null, setOverride: () => {} });

export function BackOverrideProvider({ children }: { children: React.ReactNode }) {
  const [override, setOverride] = useState<ParentLink | null>(null);
  const value = useMemo(() => ({ override, setOverride }), [override]);
  return <BackOverrideContext.Provider value={value}>{children}</BackOverrideContext.Provider>;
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
