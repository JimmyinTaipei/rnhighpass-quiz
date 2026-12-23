"use client";

import { useLinkStatus } from "next/link";
import { Spinner } from "./primitives";

/** 放在 <Link> 裡：按下後、下一頁還沒出現前顯示轉圈。已預先載入的頁面會直接換過去，不會出現 */
export function LinkPending({ size = 15 }: { size?: number }) {
  const { pending } = useLinkStatus();
  return pending ? <Spinner size={size} label="載入中" /> : null;
}
