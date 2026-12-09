"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SystemDropdown, type SystemDropdownOption } from "@/components/tables/SystemDropdown";

/**
 * 知識庫速查頁、兒科專區上方的系統篩選（長清單規則第 3 點）。
 * 選擇寫進網址 `?sys=`（replace，不增加瀏覽紀錄項目），所以離開再按返回會回到同一個系統；其他網址參數保留。
 */
export function OrganSystemSelect({
  value,
  totalCount,
  options,
  paramName = "sys",
}: {
  value: string;
  totalCount: number;
  options: readonly SystemDropdownOption[];
  paramName?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const onChange = (key: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (key) params.set(paramName, key);
    else params.delete(paramName);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return <SystemDropdown value={value} onChange={onChange} totalCount={totalCount} options={options} unit="篇" />;
}
