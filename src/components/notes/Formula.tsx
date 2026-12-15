"use client";

import { useEffect, useRef } from "react";

export function Formula({ raw, tex, display }: { raw: string; tex: string; display: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let live = true;
    el.textContent = raw;
    import("./render-formula").then(({ renderFormula }) => {
      if (live) renderFormula(el, tex, display);
    }).catch(() => {
      if (live) el.textContent = raw;
    });
    return () => { live = false; };
  }, [raw, tex, display]);
  return (
    <span className={display ? "block max-w-full overflow-x-auto" : "no-scrollbar inline-block max-w-full overflow-x-auto px-0.5 align-middle"}>
      <span key={raw} ref={ref}>{raw}</span>
    </span>
  );
}
