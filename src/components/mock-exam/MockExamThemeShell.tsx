"use client";

import { usePathname } from "next/navigation";

/**
 * 模擬考選單頁（/mock-exam、/mock-exam/select）跟隨主站深色模式（[data-ui="apple"]），
 * 作答頁（/mock-exam/[paper]/[group]）維持仿真考場淺色介面（Muse #14）。
 */
export function MockExamThemeShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isMenuPage = pathname === "/mock-exam" || pathname === "/mock-exam/select";
  if (isMenuPage) {
    return (
      <div data-ui="apple" className="flex flex-1 flex-col bg-page text-ink">
        {children}
      </div>
    );
  }
  return <div className="flex flex-1 flex-col">{children}</div>;
}
