"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { permissions } from "@/lib/notes/permissions";
import { Button, Checkbox, LinkButton, Textarea } from "@/components/ui/primitives";
import { lazyPart } from "@/components/ui/lazy-part";
import { Segmented } from "@/components/ui/controls";
import { Dialog, useToast } from "@/components/ui/overlays";
import { AI_MODELS, price, type AiScope, type Mode } from "@/lib/ai/config";
import { readReplyCache, removeReplyCache, writeReplyCache } from "@/lib/ai/draft-cache";
import { keyStatus, subscribeKey, skipNeonConfirm, rememberNeon } from "@/lib/ai/key-store";
import { maxQuestion } from "@/lib/ai/prompt";
import { useAiUsage } from "@/lib/ai/usage-sync";
import { AI_TIMEOUT_SECONDS, type Result } from "@/lib/ai/gemini";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { AnswerTransfer, type Destination } from "./AnswerTransfer";
import { QuotaExceededAlert } from "./DraftGuards";
import { NoteBody } from "./NoteBody";

export type AiAskPanelProps = {
  scope: AiScope;
  uid: string;
  cacheKey: string;
  destination: Destination;
  defaultQuestion: string;
  shortcuts: readonly string[];
  placeholder?: string;
  title?: string;
  contextPreview?: ReactNode;
  unitLabel?: string;
  request: (asked: string, mode: Mode, signal: AbortSignal) => Promise<Result>;
  busy: boolean;
  full: boolean;
  quotaError: boolean;
  max: number;
  save: (body: string) => Promise<boolean | undefined>;
  formatHeader?: (question: string) => string;
};

export function AiAskPanel(props: AiAskPanelProps) {
  const viewer = useViewer();
  const status = useSyncExternalStore(
    subscribeKey,
    () => keyStatus(props.uid),
    () => "",
  );
  // 依來源獨立檢查 AI 權限，並核對帳號擁有者。
  if (!permissions(viewer).canUseAiScope(props.scope) || viewer.userId !== props.uid) return null;
  return status ? (
    <Panel {...props} key={props.uid + ":" + status + ":" + props.cacheKey} status={status} />
  ) : (
    <div className="space-y-2 py-4 text-ui">
      <p className="text-ink-muted">先到設定頁貼上 Google AI Studio 金鑰</p>
      <div className="flex flex-wrap items-center gap-2">
        <LinkButton href="/guide/ai-key" variant="plain">怎麼申請金鑰</LinkButton>
        <LinkButton href="/settings#ai" variant="gray">前往設定</LinkButton>
      </div>
    </div>
  );
}

type ReplyState = Result & {
  question: string;
  mode: Mode;
  seconds?: number;
  cached?: boolean;
};

function secondsSince(start: number) {
  return Math.floor((performance.now() - start) / 1000);
}

function AnswerClock({ start, mode }: { start: number; mode: Mode }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds(secondsSince(start)), 1000);
    return () => clearInterval(timer);
  }, [start]);
  return <span aria-live="off" className="tabular-nums">回答中 {seconds} 秒（最多 {AI_TIMEOUT_SECONDS[mode]} 秒）</span>;
}

function Panel({
  uid,
  cacheKey,
  destination,
  defaultQuestion,
  shortcuts,
  placeholder,
  title = "問 AI",
  contextPreview,
  unitLabel = "題",
  request,
  busy,
  full,
  quotaError,
  max,
  save,
  formatHeader,
  status,
}: AiAskPanelProps & { status: string }) {
  const [reply, setReply] = useState<ReplyState | undefined>(() => {
    const cached = readReplyCache(uid, cacheKey);
    if (!cached) return undefined;
    return {
      answer: cached.answer,
      question: cached.question,
      mode: cached.mode,
      micro: cached.micro,
      simulated: cached.simulated,
      cached: true,
    };
  });
  const { data, notice, updateUsage } = useAiUsage(uid);
  const [choice, setMode] = useState<Mode | undefined>(reply?.mode);
  const mode = choice ?? data?.mode ?? "fast";
  const [text, setText] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [remember, setRemember] = useState(false);
  const [started, setStarted] = useState<number | null>(null);
  const pending = started !== null;
  const current = useRef<AbortController | null>(null);
  useEffect(() => () => current.current?.abort(), []);

  async function send(confirmed = false) {
    if (current.current || busy || status !== keyStatus(uid)) return;
    if (mode === "careful" && !confirmed && !skipNeonConfirm(uid)) {
      setRemember(false);
      setConfirm(true);
      return;
    }
    if (confirmed && remember) rememberNeon(uid);
    setConfirm(false);
    const controller = new AbortController();
    current.current = controller;
    setMode(mode);
    setReply(undefined);
    const asked = text.trim() || defaultQuestion;
    const start = performance.now();
    setStarted(start);
    let result: Result;
    try {
      result = await request(asked, mode, controller.signal);
    } catch {
      result = { error: controller.signal.aborted ? "已取消提問" : "提問失敗，請稍後再試" };
    }
    const seconds = secondsSince(start);
    current.current = null;
    setStarted(null);
    if (status !== keyStatus(uid)) return;
    if (result.answer) {
      writeReplyCache(uid, {
        questionId: cacheKey,
        question: asked,
        answer: result.answer,
        mode,
        micro: result.micro,
        simulated: result.simulated,
      });
    }
    setReply({ ...result, question: asked, mode, seconds, cached: Boolean(result.answer) });
    if (!result.simulated && (result.answer || result.micro !== undefined)) {
      void updateUsage(result.micro === undefined ? undefined : { kind: "add", mode, micro: result.micro });
    }
  }

  function close() {
    removeReplyCache(uid, cacheKey);
    setReply(undefined);
    setText("");
  }

  function reask() {
    if (!reply) return;
    setText(reply.question);
    setMode(reply.mode);
    setReply(undefined);
  }

  const choices: Mode[] = ["fast", "careful"];
  return (
    <section aria-label={title} className="space-y-3 py-4 text-ui" onKeyDown={(e) => e.stopPropagation()}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>{title}</strong>
        {!reply?.answer && !pending && (
          <Segmented
            label="這次回答模式"
            options={choices.map((value) => ({ value, label: AI_MODELS[value].label }))}
            value={mode}
            onChange={setMode}
          />
        )}
      </div>
      {contextPreview}
      {!reply?.answer && (
        <>
          <Textarea
            label="你的問題"
            hideLabel
            rows={2}
            disabled={pending}
            placeholder={placeholder ?? "輸入你想問的重點…"}
            value={text}
            maxLength={maxQuestion}
            onChange={(e) => setText(e.target.value)}
          />
          {shortcuts.length > 0 && (
            <div className="flex flex-wrap gap-x-2 gap-y-3 py-1">
              {shortcuts.map((item) => (
                <Button
                  key={item}
                  variant="gray"
                  className="px-2"
                  disabled={pending || text.length + item.length > maxQuestion}
                  onClick={() => setText((t) => t + item)}
                >
                  {item}
                </Button>
              ))}
            </div>
          )}
          <p className="text-meta text-ink-muted">
            留白時會問「{defaultQuestion}」。請勿輸入病人資料。{text.length}／{maxQuestion}
          </p>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <span className="mr-auto text-meta text-ink-muted tabular-nums">
              {AI_MODELS[mode].name} · 約 NT${price(mode)}／{unitLabel} · 約 {AI_MODELS[mode].estimatedSeconds} 秒
              {mode === "careful" ? "（需啟用付費）" : "（付費專案也會計費）"}
            </span>
            {pending && (
              <Button variant="plain" onClick={() => current.current?.abort()}>
                取消
              </Button>
            )}
            <Button
              variant="primary"
              loading={pending}
              disabled={busy || pending}
              onClick={() => void send()}
            >
              {pending ? <AnswerClock start={started} mode={mode} /> : "問 AI"}
            </Button>
          </div>
        </>
      )}
      <p role="status" className="sr-only">
        {reply?.seconds !== undefined && `${reply.error ?? "回答完成"}，本次 ${reply.seconds} 秒`}
      </p>
      {reply && (
        <div className="space-y-3">
          {reply.error && (
            <p className="text-incorrect-ink">
              {reply.error}
            </p>
          )}
          {reply.error && reply.mode === "careful" && mode === "careful" && (
            <Button variant="gray" onClick={() => setMode("fast")}>
              改用快速模式
            </Button>
          )}
          {reply.answer && (
            <>
              {reply.cached && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-btn bg-inset px-3 py-1.5 text-meta text-ink-muted">
                  <span>系統自動暫存 · 尚未存入帳號筆記</span>
                  <Button variant="plain" disabled={busy} onClick={close} className="-my-1 -mr-1">
                    清除暫存
                  </Button>
                </div>
              )}
              <p className="font-medium [overflow-wrap:anywhere]">{reply.question}</p>
              <Answer
                destination={destination}
                answer={reply.answer}
                question={reply.question}
                busy={busy}
                full={full}
                max={max}
                save={save}
                close={close}
                reask={reask}
                formatHeader={formatHeader}
              />
            </>
          )}
          {(reply.answer || reply.micro !== undefined) && (
            <p className="text-meta text-ink-muted">
              {AI_MODELS[reply.mode].name} ·{" "}
              {reply.micro === undefined
                ? "未取得用量，無法估價"
                : "本次估價 NT$" + (reply.micro / 1e6).toFixed(2) + "，未扣免費額度或抵用金"}
            </p>
          )}
          {reply.seconds !== undefined && (
            <p className="text-meta text-ink-muted tabular-nums">本次 {reply.seconds} 秒</p>
          )}
          {reply.answer && (full || quotaError) && (
            <QuotaExceededAlert getDraft={() => reply.answer!} draftLabel="回答" />
          )}
        </div>
      )}
      {notice && <p role="alert" className="text-warning-ink">{notice}</p>}
      <Dialog
        open={confirm}
        title="使用仔細模式？"
        onClose={() => setConfirm(false)}
        actions={
          <>
            <Button variant="plain" onClick={() => setConfirm(false)}>
              取消
            </Button>
            <Button variant="primary" disabled={pending} onClick={() => void send(true)}>
              確認並提問
            </Button>
          </>
        }
      >
        <p>
          Gemini Neon 需啟用 Google API 付費服務。每{unitLabel}預估約 NT$
          {(Math.round(Number(price("careful")) * 2) / 2).toFixed(1)}～{Math.ceil(Number(price("careful")))}
          ，實際費用可能更高，由 Google 依用量計收。
        </p>
        <Checkbox
          label="這台裝置下次不再提醒"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
        />
      </Dialog>
    </section>
  );
}

const Editor = lazyPart(() => import("./Editor").then((m) => m.default), <p>載入編輯器中…</p>);

function Answer({
  destination,
  answer,
  question,
  busy,
  full,
  max,
  save,
  close,
  reask,
  formatHeader,
}: Pick<AiAskPanelProps, "destination" | "busy" | "full" | "max" | "save" | "formatHeader"> & {
  answer: string;
  question: string;
  close: () => void;
  reask: () => void;
}) {
  const toast = useToast();
  const content = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState("");
  const [editing, setEditing] = useState(false);
  const header = formatHeader ? formatHeader(question) : "**問：**" + question + "\n\n";

  useEffect(() => {
    if (editing) return;
    function readSelection() {
      const selection = window.getSelection();
      const inside =
        selection?.rangeCount === 1 &&
        !selection.isCollapsed &&
        content.current?.contains(selection.getRangeAt(0).commonAncestorContainer);
      setSelected(inside ? selection.toString().trim() : "");
    }
    document.addEventListener("selectionchange", readSelection);
    return () => document.removeEventListener("selectionchange", readSelection);
  }, [editing]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(answer);
      toast("已複製回答");
    } catch {
      toast("無法自動複製，請選取回答後手動複製", { tone: "error" });
    }
  }

  async function store(body: string) {
    if (!busy && !full && (await save(body))) close();
  }

  if (editing) {
    return (
      <Editor
        initial={header + answer}
        max={max}
        busy={busy}
        cancel={() => setEditing(false)}
        onSave={store}
      />
    );
  }

  return (
    <>
      <div ref={content} data-answer className="select-text">
        <NoteBody body={answer} />
      </div>
      <div className="space-y-3 border-t border-line pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-meta text-ink-muted">操作這則回答</span>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="plain" disabled={busy} onClick={close}>關閉</Button>
            <Button variant="gray" disabled={busy} onClick={reask}>重新提問</Button>
            <Button variant="gray" onClick={copy}>複製全文</Button>
          </div>
        </div>
        <div className="space-y-2 border-t border-line pt-3">
          <span className="block text-meta text-ink-muted">存到筆記</span>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="gray"
              disabled={full || busy || !selected}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => void store(header + selected)}
            >
              儲存選取
            </Button>
            <Button
              variant="gray"
              disabled={full || busy}
              onClick={() => {
                setSelected("");
                setEditing(true);
              }}
            >
              編輯後儲存
            </Button>
            <AnswerTransfer
              destination={destination}
              disabled={busy || full}
              max={max}
              question={question}
              answer={header + answer}
              close={close}
            />
            <Button
              variant="primary"
              disabled={full || busy}
              loading={busy}
              onClick={() => void store(header + answer)}
            >
              存成新筆記
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
