"use client";

import { createContext, useContext, useState } from "react";
import { usePathname } from "next/navigation";

const MockExamThemeContext = createContext<((followSiteTheme: boolean) => void) | null>(null);

/** 讓子元件（如 MockExamSession 在 phase === "result" 時）通知外框跟隨系統／站內深色模式（R6-02） */
export function useSetMockExamSiteTheme() {
  return useContext(MockExamThemeContext);
}

/**
 * 模擬考選單頁（/mock-exam、/mock-exam/select）與成績頁（phase === "result"）
 * 跟隨主站深色模式（[data-ui="apple"]）；作答階段維持仿真考場淺色介面（Muse #14、R6-02）。
 */
export function MockExamThemeShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isMenuPage = pathname === "/mock-exam" || pathname === "/mock-exam/select";
  const [resultTheme, setResultTheme] = useState(false);
  const followSiteTheme = isMenuPage || resultTheme;

  return (
    <MockExamThemeContext.Provider value={setResultTheme}>
      {followSiteTheme ? (
        <div data-ui="apple" className="flex flex-1 flex-col bg-page text-ink">
          {children}
        </div>
      ) : (
        <div className="flex flex-1 flex-col">{children}</div>
      )}
    </MockExamThemeContext.Provider>
  );
}
