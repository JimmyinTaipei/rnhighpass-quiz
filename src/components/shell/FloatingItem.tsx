"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

// 保留來源容器的斷點判斷，只有來源可見時才把按鈕移到共用欄。
export function FloatingItem({ children, hide, hostId = "site-floats" }: { children: ReactNode; hide?: string; hostId?: string }) {
  const marker = useRef<HTMLSpanElement>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const el = marker.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      setHost(el.getClientRects().length ? document.getElementById(hostId) : null);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [hostId]);
  return <>
    <span aria-hidden ref={marker} className={`absolute h-px w-px pointer-events-none ${hide ?? ""}`} />
    {host && createPortal(children, host)}
  </>;
}
