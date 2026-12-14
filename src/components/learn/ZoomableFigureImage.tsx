"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, Maximize2, Minus, Plus, Shrink, X } from "lucide-react";
import { lockScroll, portalRoot } from "@/components/ui/overlays";
import { useIsClient } from "@/lib/use-is-client";

const ZOOMS = [1, 1.5, 2, 3, 4];
/** 拖曳超過這個距離就不算「點一下」 */
const DRAG_THRESHOLD = 4;

/**
 * 知識庫的圖:點縮圖開全螢幕檢視,可放大後拖曳/捲動查看細節。
 * 倍率 1 = 符合視窗;放大是以「符合視窗時的寬度」為基準。
 * overlay:疊在圖上的一層(標籤疊加元件用),縮圖與全螢幕各畫一次,跟著圖一起縮放;
 * toolbar:放在全螢幕工具列的額外按鈕。
 */
export function ZoomableFigureImage({
  src,
  alt,
  overlay,
  toolbar,
}: {
  src: string;
  alt: string;
  overlay?: (where: "inline" | "modal") => ReactNode;
  toolbar?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const isClient = useIsClient();
  const [zoomIndex, setZoomIndex] = useState(0);
  const [fitWidth, setFitWidth] = useState<number | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  // 換倍率前記下畫面中心落在圖的哪個比例位置,換完後捲回同一點
  const centerRatio = useRef<{ x: number; y: number } | null>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);

  const zoom = ZOOMS[zoomIndex];
  const hasOverlay = overlay !== undefined;

  const close = useCallback(() => {
    setOpen(false);
    setZoomIndex(0);
  }, []);

  const changeZoom = useCallback((next: number) => {
    const el = viewportRef.current;
    if (el) {
      centerRatio.current = {
        x: (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth,
        y: (el.scrollTop + el.clientHeight / 2) / el.scrollHeight,
      };
    }
    setZoomIndex(Math.max(0, Math.min(ZOOMS.length - 1, next)));
  }, []);

  // 符合視窗時量一次圖寬,作為放大的基準;視窗大小改變時回到符合並重量
  const measure = useCallback(() => {
    const img = imgRef.current;
    if (!img) return;
    if (!hasOverlay) {
      setFitWidth(img.clientWidth);
      return;
    }
    // 有疊加層時圖包在一個定寬的容器裡,max-h-full 量不到,改用原圖比例與視窗大小算出「符合視窗」的寬度
    const vp = viewportRef.current;
    if (!vp || !img.naturalWidth) return;
    const cs = getComputedStyle(vp);
    const w = vp.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const h = vp.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    setFitWidth(Math.min(w, (h * img.naturalWidth) / img.naturalHeight));
  }, [hasOverlay]);

  // 圖已在快取時 onLoad 可能早於掛上,開啟並 showModal 後補量一次
  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => {
      if (imgRef.current?.complete) measure();
    });
    return () => cancelAnimationFrame(raf);
  }, [open, measure]);

  useEffect(() => {
    if (!open) return;
    const onResize = () => {
      setZoomIndex(0);
      requestAnimationFrame(measure);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [open, measure]);

  useLayoutEffect(() => {
    const el = viewportRef.current;
    const ratio = centerRatio.current;
    if (!el || !ratio) return;
    centerRatio.current = null;
    el.scrollLeft = ratio.x * el.scrollWidth - el.clientWidth / 2;
    el.scrollTop = ratio.y * el.scrollHeight - el.clientHeight / 2;
  }, [zoomIndex]);

  // 原生 <dialog>.showModal()：焦點鎖定、Esc 關閉、計數鎖捲動與焦點還原（F-2）
  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const trigger = triggerRef.current;
    const prevActive = document.activeElement;
    if (!dialog.open) dialog.showModal();
    const unlock = lockScroll();
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      if (dialog.open) dialog.close();
      unlock();
      const target = trigger?.isConnected
        ? trigger
        : prevActive instanceof HTMLElement && prevActive.isConnected
          ? prevActive
          : null;
      target?.focus({ preventScroll: true });
    };
  }, [open]);

  // +/-/0 縮放快捷鍵（Esc 由原生 <dialog> 的 onCancel 處理）
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "+" || e.key === "=") changeZoom(zoomIndex + 1);
      else if (e.key === "-") changeZoom(zoomIndex - 1);
      else if (e.key === "0") changeZoom(0);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, zoomIndex, changeZoom]);

  const toolButton =
    "flex h-9 min-w-9 items-center justify-center rounded-btn px-2 text-lightbox-ink/90 transition-colors hover:bg-lightbox-ink/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lightbox-ink disabled:opacity-40 disabled:hover:bg-transparent";

  return (
    <>
      <div className="kb-figure-frame mx-auto w-fit max-w-full">
        <div className="relative mx-auto w-fit max-w-full">
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen(true)}
            aria-label={`放大檢視:${alt}`}
            className="group relative mx-auto block max-w-full cursor-zoom-in"
          >
            {/* 圖多為 SVG 圖解,next/image 對 SVG 沒有最佳化效果,直接用 img */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={alt} loading="lazy" className="mx-auto max-h-[480px] w-auto max-w-full rounded-btn border border-card-border bg-figure" />
            {/* 有疊加層時角落常有標籤,提示改放在圖下方的切換列 */}
            {!overlay && (
              <span className="pointer-events-none absolute right-2 bottom-2 flex items-center gap-1 rounded-btn bg-lightbox/85 px-2 py-1 text-meta text-lightbox-ink transition-colors group-hover:bg-lightbox">
                <Maximize2 size={13} />
                點擊放大
              </span>
            )}
          </button>
          {/* 疊加層放在按鈕外面:自我測驗的標記是按鈕,不能包在另一個按鈕裡 */}
          {overlay?.("inline")}
        </div>
      </div>

      {isClient &&
        open &&
        createPortal(
          <dialog
            ref={dialogRef}
            aria-label={alt}
            className="kb-lightbox-dialog"
            onCancel={(e) => {
              e.preventDefault();
              close();
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") e.stopPropagation();
            }}
          >
            <div className="flex h-full flex-col pt-(--chrome-top) pb-[env(safe-area-inset-bottom)]">
                <div className="flex shrink-0 items-center gap-1 px-2 py-2 sm:px-4">
                  <p className="mr-auto line-clamp-1 min-w-0 px-1 text-sm text-lightbox-ink/90">{alt}</p>
                  {/* 手機寬度放不下:額外按鈕改到下一列 */}
                  {toolbar && <div className="hidden sm:block">{toolbar}</div>}
                  <button type="button" className={toolButton} onClick={() => changeZoom(zoomIndex - 1)} disabled={zoomIndex === 0} aria-label="縮小">
                    <Minus size={18} />
                  </button>
                  <span className="w-12 text-center text-sm text-lightbox-ink/90 tabular-nums">{Math.round(zoom * 100)}%</span>
                  <button
                    type="button"
                    className={toolButton}
                    onClick={() => changeZoom(zoomIndex + 1)}
                    disabled={zoomIndex === ZOOMS.length - 1}
                    aria-label="放大"
                  >
                    <Plus size={18} />
                  </button>
                  <button type="button" className={toolButton} onClick={() => changeZoom(0)} disabled={zoomIndex === 0} aria-label="符合畫面">
                    <Shrink size={18} />
                  </button>
                  <a href={src} target="_blank" rel="noreferrer" className={toolButton} aria-label="在新分頁開啟原圖">
                    <ExternalLink size={18} />
                  </a>
                  <button ref={closeRef} type="button" className={toolButton} onClick={close} aria-label="關閉">
                    <X size={20} />
                  </button>
                </div>

                {toolbar && <div className="flex shrink-0 justify-center px-2 pb-2 sm:hidden">{toolbar}</div>}

                <div
                  ref={viewportRef}
                  className={`flex min-h-0 flex-1 overflow-auto p-2 sm:p-4 ${zoom > 1 ? "cursor-grab active:cursor-grabbing" : ""}`}
                  // 點背景關閉;用 e.target === e.currentTarget 避免點到圖也被關掉
                  onClick={(e) => {
                    if (e.target === e.currentTarget) close();
                  }}
                  onPointerDown={(e) => {
                    // 觸控用原生捲動平移;滑鼠才自己處理拖曳
                    if (e.pointerType !== "mouse" || zoom === 1) return;
                    const el = e.currentTarget;
                    drag.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop, moved: false };
                  }}
                  onPointerMove={(e) => {
                    const d = drag.current;
                    if (!d) return;
                    const dx = e.clientX - d.x;
                    const dy = e.clientY - d.y;
                    if (Math.abs(dx) + Math.abs(dy) > DRAG_THRESHOLD) d.moved = true;
                    e.currentTarget.scrollLeft = d.left - dx;
                    e.currentTarget.scrollTop = d.top - dy;
                  }}
                  onPointerUp={() => {
                    // moved 留到 click 事件判斷完才清掉
                    setTimeout(() => {
                      drag.current = null;
                    });
                  }}
                >
                  {/* m-auto:圖比視窗小時置中,放大後也不會被裁掉左上角 */}
                  {overlay ? (
                    // 有疊加層:圖與標籤包在同一個定寬容器裡一起放大
                    <div className="relative m-auto shrink-0" style={fitWidth ? { width: fitWidth * zoom } : { visibility: "hidden" }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        ref={imgRef}
                        src={src}
                        alt={alt}
                        draggable={false}
                        onLoad={measure}
                        onClick={() => {
                          if (drag.current?.moved) return;
                          changeZoom(zoom === 1 ? ZOOMS.indexOf(2) : 0);
                        }}
                        className={`block h-auto w-full rounded-btn bg-figure select-none ${zoom === 1 ? "cursor-zoom-in" : ""}`}
                      />
                      {overlay("modal")}
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      ref={imgRef}
                      src={src}
                      alt={alt}
                      draggable={false}
                      onLoad={measure}
                      onClick={() => {
                        if (drag.current?.moved) return;
                        changeZoom(zoom === 1 ? ZOOMS.indexOf(2) : 0);
                      }}
                      style={zoom > 1 && fitWidth ? { width: fitWidth * zoom, maxWidth: "none", maxHeight: "none" } : undefined}
                      className={`m-auto max-h-full max-w-full rounded-btn bg-figure select-none ${zoom === 1 ? "cursor-zoom-in" : ""}`}
                    />
                  )}
                </div>
            </div>
          </dialog>,
          portalRoot(),
        )}
    </>
  );
}
