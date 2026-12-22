"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { noteLoginPath } from "./login-return";
import { ChevronDown, Plus, Sparkles } from "lucide-react";
import { ACCOUNT_CHANGED_NOTE_COPY, ACCOUNT_UNKNOWN_NOTE_COPY } from "@/lib/account-guard";
import { permissions } from "@/lib/notes/permissions";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { Button, LinkButton } from "@/components/ui/primitives";
import { lazyPart } from "@/components/ui/lazy-part";
import { useToast } from "@/components/ui/overlays";
import { deleteNote, restoreNote, saveNote, updateNoteMeta } from "@/lib/notes/actions";
import type { NoteType } from "@/lib/notes/sources";
import { byPriority } from "@/lib/notes/collection";
import type { MetaChange, Note } from "@/lib/notes/repo";
import type { Usage } from "@/lib/notes/quota";
import type { Store } from "./NotesProvider";
import { DiscardDraftDialog, DraftRescueAlert, QuotaExceededAlert, type DraftAlertKind } from "./DraftGuards";
import { ConfirmDialog, SavedNote } from "./SavedNote";
import type { KbPromptInput } from "@/lib/ai/kb-prompt";
import type { Question } from "@/lib/types";
import { AskAI } from "./AskAI";
import { Quota } from "./Quota";

const Editor = lazyPart(() => import("./Editor").then((m) => m.default), <p>載入編輯器中…</p>);

export default function QuestionNotes({
  store,
  id,
  type = "question",
  question,
  aiInput,
  openAiSignal = 0,
  initialQuote,
  onDirtyChange,
  onBusyChange,
}: {
  store: Store;
  id: string;
  type?: NoteType;
  question?: Question;
  aiInput?: KbPromptInput;
  openAiSignal?: number;
  initialQuote?: string;
  onDirtyChange?: (dirty: boolean) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const viewer = useViewer();
  const source = type === "question" && question ? { question }
    : type === "kb" && id.includes("#") && (aiInput?.kind === "kb_section" || aiInput?.kind === "kb_selection") ? { input: aiInput }
    : type === "table" && aiInput?.kind === "table" ? { input: aiInput }
    : null;
  const canAsk = source && type !== "free" && !store.preview && !viewer.loading &&
    viewer.userId === store.owner && permissions(viewer).canUseAiScope(type);
  // 首次展開才掛載，之後只隱藏，保留進行中的請求與未存回答。
  const [aiPanel, setAiPanel] = useState<"initial" | "open" | "closed">(() =>
    openAiSignal > 0 ? "open" : "initial",
  );
  const [prevAiSignal, setPrevAiSignal] = useState(openAiSignal);
  const guest = store.owner === "guest" || store.preview?.state === "guest";
  const [data, setData] = useState<{ notes: Note[]; usage: Usage }>();
  const [quote, setQuote] = useState(initialQuote);
  const [editing, setEditing] = useState<string | null>(initialQuote ? "" : store.preview?.state === "editing" ? "1" : null);
  if (openAiSignal > prevAiSignal) {
    setPrevAiSignal(openAiSignal);
    setAiPanel("open");
    setEditing(null);
  }
  const [draftOwner, setDraftOwner] = useState<string | null>(initialQuote || store.preview?.state === "editing" ? store.owner : null);
  const [deleting, setDeleting] = useState<string>();
  const [confirmReload, setConfirmReload] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, retry] = useState(0);
  const draftRef = useRef("");
  const viewerRef = useRef(viewer);
  useEffect(() => {
    viewerRef.current = viewer;
  }, [viewer]);
  const toast = useToast();
  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);
  useEffect(() => {
    if (editing === null) onDirtyChange?.(false);
  }, [editing, onDirtyChange]);
  useEffect(() => () => {
    onDirtyChange?.(false);
    onBusyChange?.(false);
  }, [onDirtyChange, onBusyChange]);
  const version = useSyncExternalStore(store.subscribe, store.snapshot, store.snapshot);
  useEffect(() => {
    if (guest) return;
    let live = true;
    Promise.all([store.load(id, type), store.start()])
      .then(([notes, usage]) => {
        if (live) setData({ notes, usage });
      })
      .catch((err: unknown) => {
        if (live) {
          setError(
            err instanceof Error && err.message === "account_changed"
              ? "登入帳號已變更，請重新整理頁面"
              : "讀不到筆記，請確認網路連線",
          );
        }
      });
    return () => {
      live = false;
    };
  }, [id, type, store, guest, version, attempt]);
  if (guest)
    return (
      <div className="flex flex-wrap items-center gap-3 py-4 text-ui">
        登入後可以寫筆記
        <GoogleLoginButton compact onBeforeLogin={() => noteLoginPath(type, id)} />
      </div>
    );
  if (!data)
    return (
      <div className="py-4 text-ui">
        {error ? (
          <>
            {error}
            <Button
              onClick={() => {
                setError("");
                store.retrySummary();
                retry((n) => n + 1);
              }}
            >
              再試一次
            </Button>
          </>
        ) : (
          "讀取筆記中…"
        )}
      </div>
    );
  const { notes, usage } = data;
  const full = usage.bytes >= usage.quota;
  function edit(value: string | null) {
    if (value !== null && aiPanel === "open") setAiPanel("closed");
    setQuote(undefined);
    setEditing(value);
    setDraftOwner(value === null ? null : store.owner);
    setConfirmReload(false);
    setError("");
  }

  async function save(body: string, aiGenerated = false) {
    const expectedOwner = aiGenerated ? store.owner : (draftOwner ?? store.owner);
    if (!store.preview) {
      if (viewer.loading) {
        setError("account_unknown");
        return;
      }
      if (!expectedOwner || expectedOwner === "guest" || viewer.userId !== expectedOwner) {
        setError("account_changed");
        return;
      }
    }
    setBusy(true);
    setError("");
    try {
      const existing = aiGenerated ? undefined : notes.find((n) => n.id === editing);
      if (!aiGenerated && editing && !existing) {
        setError("找不到這則筆記，請先複製內容再重新整理");
        return;
      }
      const now = Date.now();
      const result = store.preview
        ? {
            ok: true as const,
            note: {
              id: existing?.id ?? crypto.randomUUID(),
              target_type: type,
              target_id: id,
              subject: null,
              body,
              ai_generated: existing?.ai_generated ?? (aiGenerated ? 1 as const : 0 as const),
              created_at: existing?.created_at ?? now,
              updated_at: now,
            },
            usage: { ...usage, count: usage.count + (existing ? 0 : 1) },
          }
        : await saveNote(type, id, body, existing?.id, aiGenerated, {
            expectedUserId: expectedOwner,
            expectedUpdatedAt: existing?.updated_at,
          });
      if (!result.ok) {
        if (result.reason === "quota") {
          store.update(id, notes, result.usage, type);
          setError("quota");
        } else if (result.reason === "conflict" || result.reason === "account_changed") {
          setError(result.reason);
        } else {
          setError(
            result.reason === "too_long"
              ? "筆記太長，請縮短後再儲存"
              : result.reason === "bad_target"
                ? "找不到原始內容，請先複製筆記再重新整理"
                : result.reason === "missing"
                  ? "找不到這則筆記，請先複製內容再重新整理"
                  : "無法儲存，請確認登入狀態",
          );
        }
        return;
      }
      store.update(
        id,
        existing ? notes.map((n) => (n.id === editing ? result.note : n)) : [...notes, result.note],
        result.usage,
        type,
      );
      edit(null);
      return true;
    } catch {
      setError("儲存失敗，請確認網路連線後再試一次");
    } finally {
      setBusy(false);
    }
  }

  async function changeMeta(note: Note, change: MetaChange) {
    if (busy || store.preview) return;
    if (viewer.loading) {
      setError(ACCOUNT_UNKNOWN_NOTE_COPY);
      return;
    }
    if (!store.owner || viewer.userId !== store.owner) {
      setError("登入帳號已變更，請重新整理後再操作");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await updateNoteMeta(type, note.id, change, { expectedUserId: store.owner });
      if (!result.ok) {
        if (result.reason === "account_changed") {
          setError("登入帳號已變更，請重新整理後再操作");
          return;
        }
        throw Error();
      }
      store.update(id, notes.map(n => n.id === note.id ? { ...n, ...result.meta } : n), usage, type);
    } catch {
      setError("無法更新，請確認登入和網路連線後再試");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!deleting || busy) return;
    if (!store.preview && viewer.loading) {
      setError(ACCOUNT_UNKNOWN_NOTE_COPY);
      setDeleting(undefined);
      return;
    }
    if (!store.preview && (!store.owner || viewer.userId !== store.owner)) {
      setError("登入帳號已變更，請重新整理後再操作");
      setDeleting(undefined);
      return;
    }
    setBusy(true);
    try {
      const deletedNote = notes.find((n) => n.id === deleting);
      const result = store.preview
        ? { ok: true as const, usage: { ...usage, count: usage.count - 1, bytes: Math.max(0, usage.bytes - 250) } }
        : await deleteNote(type, deleting, store.owner);
      if (!result.ok) {
        if (result.reason === "account_changed") {
          setError("登入帳號已變更，請重新整理後再操作");
          return;
        }
        throw Error();
      }
      store.update(
        id,
        notes.filter((n) => n.id !== deleting),
        result.usage,
        type,
      );
      if (deletedNote) {
        const deletedOwner = store.owner;
        const snapshot = {
          target_type: deletedNote.target_type,
          target_id: deletedNote.target_id,
          body: deletedNote.body,
          title: deletedNote.title ?? null,
          subject: deletedNote.subject,
          pinned: deletedNote.pinned,
          bg_color: deletedNote.bg_color ?? null,
          ai_generated: deletedNote.ai_generated,
        };
        let restoredOnce = false;
        toast("已刪除筆記", {
          action: {
            label: "復原",
            run: () => {
              if (restoredOnce) return;
              restoredOnce = true;
              if (store.preview) {
                void store.load(id, type).then((latest) => {
                  const merged = latest.some((n) => n.id === deletedNote.id) ? latest : [...latest, deletedNote];
                  store.update(id, merged, usage, type);
                  toast("已復原筆記");
                });
                return;
              }
              const currentViewer = viewerRef.current;
              if (currentViewer.loading) {
                toast(ACCOUNT_UNKNOWN_NOTE_COPY, { tone: "error" });
                return;
              }
              if (!deletedOwner || deletedOwner === "guest" || currentViewer.userId !== deletedOwner) {
                toast("登入帳號已變更，無法復原筆記", { tone: "error" });
                return;
              }
              void restoreNote(snapshot, deletedOwner)
                .then(async (res) => {
                  if (!res.ok) {
                    if (res.reason === "account_changed") {
                      toast("登入帳號已變更，無法復原筆記", { tone: "error" });
                    } else if (res.reason === "quota") {
                      toast("筆記空間已滿，無法復原", { tone: "error" });
                    } else {
                      toast("無法復原筆記，請稍後再試", { tone: "error" });
                    }
                    return;
                  }
                  try {
                    const latest = await store.load(id, type);
                    const merged = latest.some((n) => n.id === res.note.id) ? latest : [...latest, res.note];
                    store.update(id, merged, res.usage, type);
                  } catch {
                    store.reload(id, type);
                  }
                  toast("已復原筆記");
                })
                .catch(() => {
                  toast("無法復原筆記，請確認網路連線後再試", { tone: "error" });
                });
            },
          },
        });
      } else {
        toast("已刪除筆記");
      }
      setError("");
    } catch {
      setError("無法刪除，請確認登入和網路連線後再試");
    } finally {
      setBusy(false);
      setDeleting(undefined);
    }
  }

  const rescueKind: DraftAlertKind | null =
    error === "conflict" || error === "account_changed" || error === "account_unknown" ? error : null;

  const form = (note?: Note) => (
    <Editor
      initial={note?.body ?? quote ?? ""}
      extraDirty={!!quote}
      startAtEnd={!!quote}
      max={usage.max}
      busy={busy}
      draftRef={draftRef}
      onSave={save}
      cancel={() => edit(null)}
      onDirtyChange={onDirtyChange}
    >
      {usage.bytes >= usage.quota * 0.8 && <Quota usage={usage} />}
      {(error === "quota" || full) && (
        <QuotaExceededAlert getDraft={() => draftRef.current} />
      )}
      {rescueKind && (
        <DraftRescueAlert
          kind={rescueKind}
          getDraft={() => draftRef.current}
          busy={busy}
          onReload={rescueKind === "conflict" ? () => setConfirmReload(true) : undefined}
        />
      )}
    </Editor>
  );
  const selectionOpen = aiInput?.kind === "kb_selection" && aiPanel === "open";
  const savedNotes = [...notes].sort(byPriority).map((note) => (
    <div className="py-4" key={note.id}>
      {editing === note.id ? (
        form(note)
      ) : (
        <SavedNote
          note={note}
          disabled={editing !== null || busy}
          edit={() => edit(note.id)}
          change={store.preview ? undefined : patch => void changeMeta(note, patch)}
          remove={() => setDeleting(note.id)}
        />
      )}
    </div>
  ));
  return (
    <div className="divide-y divide-line">
      {quote && editing === "" && <div className="py-3">{form()}</div>}
      {!selectionOpen && savedNotes}
      {!quote && editing === "" && <div className="py-3">{form()}</div>}
      {editing === null && (
        <div className="space-y-2 py-3">
          {!notes.length && <p className="text-ui text-ink-muted">{type === "question" ? "這題還沒有筆記" : "還沒有筆記，按下方按鈕開始寫"}</p>}
          {full && (
            <>
              <Quota usage={usage} />
              <LinkButton href="/favorites?tab=notes" variant="plain">
                前往收藏本匯出筆記
              </LinkButton>
            </>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="gray" size="lg" className="px-4" icon={Plus} disabled={full || busy} onClick={() => edit("")}>
              新增筆記
            </Button>
            {canAsk && (
              <Button
                variant="gray"
                size="lg"
                className="px-4"
                icon={Sparkles}
                aria-expanded={aiPanel === "open"}
                onClick={() => setAiPanel(aiPanel === "open" ? "closed" : "open")}
              >
                {aiPanel === "open" ? "收合 AI" : "問 AI"}
                <ChevronDown
                  size={16}
                  aria-hidden
                  className={`transition-transform duration-(--dur-fast) motion-reduce:transition-none ${
                    aiPanel === "open" ? "rotate-180" : ""
                  }`}
                />
              </Button>
            )}
          </div>
        </div>
      )}
      {canAsk && aiPanel !== "initial" && (
        <div hidden={editing !== null || aiPanel !== "open"}>
          <AskAI
            uid={store.owner}
            destination={{
              owner: store.owner,
              type, target: id, notes, allowFree: permissions(viewer).canUseNotesScope("free"),
              saved: (note, nextUsage) => store.update(id, note.target_type === "free" ? notes : notes.map(n => n.id === note.id ? note : n), nextUsage, type),
            }}
            {...source}
            busy={busy}
            max={usage.max}
            full={full}
            quotaError={error === "quota"}
            save={(body) => save(body, true)}
          />
        </div>
      )}
      {selectionOpen && savedNotes}
      {error && error !== "quota" && !(editing !== null && rescueKind) && (
        <p role="alert" className="py-2 text-ui text-incorrect-ink">
          {error === "account_changed"
            ? ACCOUNT_CHANGED_NOTE_COPY
            : error === "account_unknown"
              ? ACCOUNT_UNKNOWN_NOTE_COPY
              : error === "conflict"
                ? "這則筆記已在其他分頁或裝置更新，請重新載入最新內容"
                : error}
        </p>
      )}
      <ConfirmDialog
        open={!!deleting}
        busy={busy}
        cancel={() => setDeleting(undefined)}
        remove={remove}
      />
      <DiscardDraftDialog
        open={confirmReload}
        description="重新載入最新內容後，剛才編輯的草稿將會遺失。建議先按「複製草稿」再繼續"
        onKeep={() => setConfirmReload(false)}
        onDiscard={() => {
          setConfirmReload(false);
          edit(null);
          store.reload(id, type);
        }}
      />
    </div>
  );
}
