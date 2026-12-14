"use client";

import { permissions } from "@/lib/notes/permissions";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button, Checkbox, LinkButton, Textarea } from "@/components/ui/primitives";
import { Segmented } from "@/components/ui/controls";
import dynamic from "next/dynamic";
import { Dialog, useToast } from "@/components/ui/overlays";
import { AI_MODELS, price, type Mode } from "@/lib/ai/config";
import { readReplyCache, removeReplyCache, writeReplyCache } from "@/lib/ai/draft-cache";
import { keyStatus, subscribeKey, skipNeonConfirm, rememberNeon } from "@/lib/ai/key-store";
import { defaultQuestionFor, maxQuestion, shortcuts } from "@/lib/ai/prompt";
import { snapshot, summary, updateUsage } from "@/lib/ai/usage";
import { ask, type Result } from "@/lib/ai/gemini";
import type { Question } from "@/lib/types";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { AnswerTransfer, type Destination } from "./AnswerTransfer";
import { QuotaExceededAlert } from "./DraftGuards";
import { NoteBody } from "./NoteBody";

type Props = {
  uid: string;
  destination: Destination;
  question: Question;
  busy: boolean;
  full: boolean;
  quotaError: boolean;
  max: number;
  save: (body: string) => Promise<boolean | undefined>;
};
export function AskAI(props: Props) {
  const viewer = useViewer();
  const status = useSyncExternalStore(
    subscribeKey,
    () => keyStatus(props.uid),
    () => "",
  );
  // U1 若先開放給學生，AI 仍須等另行審核。
  if (!permissions(viewer).canUseAiScope("question") || viewer.userId !== props.uid) return null;
  return status ? (
    <Panel {...props} key={status} status={status} />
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
  warning: string;
  cached?: boolean;
};

function Panel({ destination, uid, question, busy, full, quotaError, max, save, status }: Props & { status: string }) {
  const defaultQuestion = defaultQuestionFor(question.answer);
  const [reply, setReply] = useState<ReplyState | undefined>(() => {
    const cached = readReplyCache(uid, question.id);
    if (!cached) return undefined;
    return {
      answer: cached.answer,
      question: cached.question,
      mode: cached.mode,
      micro: cached.micro,
      simulated: cached.simulated,
      warning: "",
      cached: true,
    };
  });
  const [mode, setMode] = useState<Mode>(() => reply?.mode ?? summary(snapshot(uid)).mode);
  const [text, setText] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [remember, setRemember] = useState(false);
  const [pending, setPending] = useState(false);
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
    setPending(true);
    setReply(undefined);
    const asked = text.trim() || defaultQuestion;
    const result = await ask(uid, question, asked, mode, controller.signal);
    current.current = null;
    setPending(false);
    if (status !== keyStatus(uid)) return;
    const warning =
      result.simulated || result.micro === undefined
        ? ""
        : updateUsage(uid, { used: mode, micro: result.micro });
    if (result.answer) {
      writeReplyCache(uid, {
        questionId: question.id,
        question: asked,
        answer: result.answer,
        mode,
        micro: result.micro,
        simulated: result.simulated,
      });
    }
    setReply({ ...result, question: asked, mode, warning, cached: Boolean(result.answer) });
  }

  function close() {
    removeReplyCache(uid, question.id);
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
    <section aria-label="問 AI" className="space-y-3 py-4 text-ui" onKeyDown={(e) => e.stopPropagation()}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>問 AI</strong>
        {!reply?.answer && !pending && (
          <Segmented
            label="這次回答模式"
            options={choices.map((value) => ({ value, label: AI_MODELS[value].label }))}
            value={mode}
            onChange={setMode}
          />
        )}
      </div>
      {!reply?.answer && (
        <>
          <Textarea
            label="你的問題"
            hideLabel
            rows={2}
            disabled={pending}
            placeholder="例如：為什麼不是（B）？"
            value={text}
            maxLength={maxQuestion}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="flex flex-wrap gap-x-2 gap-y-3 py-1">
            {shortcuts(question.answer).map((item) => (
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
          <p className="text-meta text-ink-muted">
            留白時會問「{defaultQuestion}」。請勿輸入病人資料。{text.length}／{maxQuestion}
          </p>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <span className="mr-auto text-meta text-ink-muted tabular-nums">
              {AI_MODELS[mode].name} · 約 NT${price(mode)}／題 · 約 {AI_MODELS[mode].estimatedSeconds} 秒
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
              {pending ? "回答中…" : "問 AI"}
            </Button>
          </div>
        </>
      )}
      {reply && (
        <div className="space-y-3" aria-live="polite">
          {reply.error && (
            <p role="alert" className="text-incorrect-ink">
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
          {reply.warning && (
            <p role="alert" className="text-warning-ink">
              {reply.warning}
            </p>
          )}
          {reply.answer && (full || quotaError) && (
            <QuotaExceededAlert getDraft={() => reply.answer!} draftLabel="回答" />
          )}
        </div>
      )}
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
          Gemini Neon 需啟用 Google API 付費服務。每題預估約 NT$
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

const Editor = dynamic(() => import("./Editor"), { ssr: false, loading: () => <p>載入編輯器中…</p> });

function Answer({
  destination, answer, question, busy, full, max, save, close, reask,
}: Pick<Props, "destination" | "busy" | "full" | "max" | "save"> & {
  answer: string;
  question: string;
  close: () => void;
  reask: () => void;
}) {
  const toast = useToast();
  const content = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState("");
  const [editing, setEditing] = useState(false);
  const header = "**問：**" + question + "\n\n";

  useEffect(() => {
    if (editing) return;
    function readSelection() {
      const selection = window.getSelection();
      const inside = selection?.rangeCount === 1 && !selection.isCollapsed &&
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
    if (!busy && !full && await save(body)) close();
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
            <AnswerTransfer destination={destination} disabled={busy || full} max={max}
              question={question} answer={header + answer} close={close} />
            <Button variant="primary" disabled={full || busy} loading={busy} onClick={() => void store(header + answer)}>
              存成新筆記
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
