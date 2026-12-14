"use client";

// 題組題幹裡的「承上題（…）」小標籤（批次 25）：點開或滑過預覽上一題，可以「跳到這題」。
// 規則與跳回來的做法見 src/lib/chain-store.ts。沒有 ChainOriginContext 的地方（列印、成績回顧）維持純文字。

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { CornerDownRight } from "lucide-react";
import { RichText, examImageSrc } from "@/components/mock-exam/RichText";
import { Sheet, portalRoot } from "@/components/ui/overlays";
import { Button, OptionRow, type OptionState } from "@/components/ui/primitives";
import {
  chainCorrectKeys,
  chainJump,
  chainModeFor,
  chainOrderFor,
  chainStateFor,
  loadChainQuestion,
  peekChainQuestion,
  type ChainQuestion,
} from "@/lib/chain-store";
import { OPTION_KEYS, type OptionKey } from "@/lib/quiz-utils";
import { cn } from "@/lib/utils";

/** 這段題幹屬於哪一題（QuestionCard、模擬考的 QuestionView 提供）。沒有就不做成可點的標籤 */
export const ChainOriginContext = createContext<string | null>(null);

const HOVER_DELAY_MS = 300;
const LEAVE_DELAY_MS = 180;

const subscribeMedia = (cb: () => void) => {
  const mq = window.matchMedia("(hover: hover) and (min-width: 768px)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
/** 電腦（能滑過、夠寬）用浮出卡，手機與平板用底部面板 */
function useCanHover() {
  return useSyncExternalStore(
    subscribeMedia,
    () => window.matchMedia("(hover: hover) and (min-width: 768px)").matches,
    () => false,
  );
}

type Loaded = { status: "loading" } | { status: "missing" } | { status: "ready"; q: ChainQuestion };

function usePreviewQuestion(targetId: string, enabled: boolean): Loaded {
  const [loaded, setLoaded] = useState<Loaded>(() => {
    const q = peekChainQuestion(targetId);
    return q ? { status: "ready", q } : { status: "loading" };
  });
  useEffect(() => {
    if (!enabled || loaded.status === "ready") return;
    let alive = true;
    void loadChainQuestion(targetId).then((q) => {
      if (alive) setLoaded(q ? { status: "ready", q } : { status: "missing" });
    });
    return () => {
      alive = false;
    };
  }, [enabled, targetId, loaded.status]);
  return loaded;
}

function optionStateFor(
  key: OptionKey,
  q: ChainQuestion,
  state: { selected: OptionKey | null; revealed: boolean },
): OptionState {
  const isKey = chainCorrectKeys(q.answer).includes(key);
  if (!state.revealed) return state.selected === key ? "selected" : "idle";
  if (state.selected === null) return isKey ? "missed" : "idle";
  if (isKey) return state.selected === key ? "correct" : "missed";
  return state.selected === key ? "incorrect" : "dimmed";
}

/** 預覽內容：Source、題幹（含圖）、四個選項。沒作答過不標正解；模擬考只標你選了哪個 */
function PreviewBody({ originId, targetId }: { originId: string; targetId: string }) {
  const loaded = usePreviewQuestion(targetId, true);
  if (loaded.status === "loading") {
    return <p className="p-4 text-ui text-ink-muted">載入上一題…</p>;
  }
  if (loaded.status === "missing") {
    return <p className="p-4 text-ui text-ink-muted">找不到這一題的內容</p>;
  }
  const q = loaded.q;
  const mock = chainModeFor(originId) === "mock";
  const raw = chainStateFor(targetId);
  // 模擬考是考試情境：不揭曉對錯，只讓你確認自己選了哪個
  const state = mock ? { selected: raw.selected, revealed: false } : raw;
  const order = chainOrderFor(targetId) ?? OPTION_KEYS;
  const hasOptions = OPTION_KEYS.some((k) => q.options[k]);
  return (
    <div className="p-4">
      {q.source && (
        <span className="mr-2 inline-block rounded-full bg-fill px-2.5 py-0.5 text-meta font-medium text-ink">{q.source}</span>
      )}
      <p className={cn("mb-3 text-ui leading-relaxed font-medium text-ink-strong [overflow-wrap:anywhere]", q.source && "mt-3")}>
        <RichText text={q.stem} chain={false} />
      </p>
      {q.images.length > 0 && (
        <div className="mb-3 space-y-2">
          {q.images.map((filename) => (
            // eslint-disable-next-line @next/next/no-img-element -- 考卷掃描圖，尺寸不一
            <img
              key={filename}
              src={examImageSrc(filename)}
              alt="題目附圖"
              className="exam-figure-img max-h-60 max-w-full rounded-btn border border-line bg-figure"
            />
          ))}
        </div>
      )}
      {hasOptions && (
        <div
          role="radiogroup"
          aria-label="選項"
          onKeyDown={(e) => {
            if ((e.key !== "ArrowDown" && e.key !== "ArrowUp") || e.altKey || e.ctrlKey || e.metaKey) return;
            const radios = Array.from(
              e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"], [role="checkbox"]'),
            ).filter((el) => !el.disabled);
            if (radios.length === 0) return;
            const currentIdx = radios.indexOf(document.activeElement as HTMLButtonElement);
            if (currentIdx === -1) return;
            e.preventDefault();
            const delta = e.key === "ArrowDown" ? 1 : -1;
            const nextIdx = (currentIdx + delta + radios.length) % radios.length;
            radios[nextIdx]?.focus();
          }}
          className="space-y-2"
        >
          {order.map((key, position) => {
            if (!q.options[key]) return null;
            return (
              <OptionRow
                key={key}
                letter={state.revealed ? key : OPTION_KEYS[position]}
                state={optionStateFor(key, q, state)}
                locked
              >
                <RichText text={q.options[key]} chain={false} inlineImages={{ externalRetry: true }} />
              </OptionRow>
            );
          })}
        </div>
      )}
      <p className="mt-3 text-meta text-ink-muted">
        {!state.revealed
          ? state.selected
            ? mock
              ? "藍框是你目前選的答案（考試中不顯示對錯）"
              : "藍框是你目前選的答案（還不顯示對錯）"
            : mock
              ? "你還沒作答這一題（考試中不顯示對錯）"
              : "還沒作答這題，所以不顯示答案"
          : raw.knownOnly
            ? `你之前${raw.knownOnly === "correct" ? "答對" : "答錯"}這題`
            : state.selected
              ? "已標出正解與你的答案"
              : "已標出正解"}
      </p>
    </div>
  );
}

export function ChainLink({ label, targetId }: { label: string; targetId: string }) {
  const originId = useContext(ChainOriginContext);
  if (!originId) return <>{label}</>;
  return <ChainChip label={label} targetId={targetId} originId={originId} />;
}

function ChainChip({ label, targetId, originId }: { label: string; targetId: string; originId: string }) {
  const router = useRouter();
  const canHover = useCanHover();
  const panelId = useId();
  const [open, setOpen] = useState<false | "hover" | "pinned">(false);
  const chipRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const enterTimer = useRef<number | null>(null);
  const leaveTimer = useRef<number | null>(null);
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number; maxHeight: number } | null>(null);
  const [viaKeyboard, setViaKeyboard] = useState(false);

  const clearTimers = () => {
    if (enterTimer.current) window.clearTimeout(enterTimer.current);
    if (leaveTimer.current) window.clearTimeout(leaveTimer.current);
    enterTimer.current = null;
    leaveTimer.current = null;
  };
  useEffect(() => clearTimers, []);

  const close = useCallback(() => {
    clearTimers();
    setOpen(false);
  }, []);

  // 電腦版浮出卡的位置：貼著標籤下方，空間不夠就改放上方；跟著捲動與縮放更新
  useEffect(() => {
    if (!open || !canHover) return;
    const place = () => {
      const chip = chipRef.current;
      if (!chip) return;
      const r = chip.getBoundingClientRect();
      const width = Math.min(448, window.innerWidth - 24);
      const left = Math.min(Math.max(12, r.left), window.innerWidth - width - 12);
      const below = window.innerHeight - r.bottom - 18;
      const above = r.top - 18;
      if (below >= 280 || below >= above) setPos({ left, width, top: r.bottom + 6, maxHeight: Math.max(160, below) });
      else setPos({ left, width, bottom: window.innerHeight - r.top + 6, maxHeight: Math.max(160, above) });
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open, canHover]);

  // Esc、點外面關閉（固定住時）
  useEffect(() => {
    if (!open || !canHover) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      close();
      chipRef.current?.focus({ preventScroll: true });
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (cardRef.current?.contains(t) || chipRef.current?.contains(t)) return;
      if (open === "pinned") close();
    };
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onDown, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onDown, true);
    };
  }, [open, canHover, close]);

  // 鍵盤打開時把焦點移進浮出卡（它掛在頁面最後面，不移的話 Tab 到不了「跳到這題」）
  useEffect(() => {
    if (open !== "pinned" || !canHover || !viaKeyboard || !pos) return;
    cardRef.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
  }, [open, canHover, viaKeyboard, pos]);

  const jump = () => {
    close();
    const res = chainJump(originId, targetId);
    if (res.kind === "navigate") router.push(res.href);
  };

  const onChipClick = (e: React.MouseEvent) => {
    setViaKeyboard(e.detail === 0);
    clearTimers();
    setOpen((cur) => (cur === "pinned" ? false : "pinned"));
  };
  const onChipEnter = () => {
    if (!canHover || open) return;
    if (leaveTimer.current) window.clearTimeout(leaveTimer.current);
    enterTimer.current = window.setTimeout(() => setOpen("hover"), HOVER_DELAY_MS);
  };
  const scheduleLeave = () => {
    if (!canHover) return;
    if (enterTimer.current) window.clearTimeout(enterTimer.current);
    leaveTimer.current = window.setTimeout(() => setOpen((cur) => (cur === "hover" ? false : cur)), LEAVE_DELAY_MS);
  };
  const cancelLeave = () => {
    if (leaveTimer.current) window.clearTimeout(leaveTimer.current);
  };

  const footer = (
    <>
      <Button variant="gray" onClick={close}>
        關閉
      </Button>
      <Button variant="primary" onClick={jump}>
        跳到這題
      </Button>
    </>
  );

  return (
    <>
      <button
        ref={chipRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open !== false}
        aria-controls={open ? panelId : undefined}
        onClick={onChipClick}
        onMouseEnter={onChipEnter}
        onMouseLeave={scheduleLeave}
        className={cn(
          "relative inline-flex items-center gap-1 rounded-chip bg-blue-light px-2 py-0.5 align-baseline text-meta font-medium whitespace-normal text-blue-ink",
          "transition-colors duration-(--dur-fast) hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-accent",
          "after:absolute after:-inset-y-2 after:inset-x-0 after:content-['']",
        )}
      >
        <CornerDownRight size={13} aria-hidden className="shrink-0" />
        <span>{label}</span>
      </button>

      {open && canHover && pos && typeof document !== "undefined" &&
        createPortal(
          <div
            ref={cardRef}
            id={panelId}
            role="dialog"
            aria-label={label}
            onMouseEnter={cancelLeave}
            onMouseLeave={scheduleLeave}
            style={{ left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxHeight }}
            className="on-white fixed z-50 flex flex-col overflow-hidden rounded-card border border-line bg-card text-ink shadow-pop"
          >
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <PreviewBody originId={originId} targetId={targetId} />
            </div>
            <div className="flex shrink-0 justify-end gap-2 border-t border-line p-3">{footer}</div>
          </div>,
          portalRoot(),
        )}

      {!canHover && (
        <Sheet open={open !== false} onClose={close} title={label} footer={footer}>
          {open !== false && <PreviewBody originId={originId} targetId={targetId} />}
        </Sheet>
      )}
    </>
  );
}
