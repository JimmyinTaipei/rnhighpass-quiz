"use client";

import { useEffect, useState } from "react";

const SLOW_MS = 8000;

/** 等待超過 8 秒才出現的一句說明，讓使用者知道還在載入、不是沒反應 */
export function SlowHint({ className }: { className?: string }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(timer);
  }, []);
  return <p role="status" className={className}>{slow ? "網路較慢，仍在載入" : ""}</p>;
}
