"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { Ellipsis, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { permissions } from "@/lib/notes/permissions";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { Badge, Button, LinkButton } from "@/components/ui/primitives";
import { Menu, Dialog, useToast } from "@/components/ui/overlays";
import { deleteNote, saveNote } from "@/lib/notes/actions";
import type { Note } from "@/lib/notes/repo";
import type { Usage } from "@/lib/notes/quota";
import type { Store } from "./NotesProvider";
import { NoteBody, updatedAt } from "./NoteBody";
import type { Question } from "@/lib/types";
import { AskAI } from "./AskAI";
import { Quota } from "./Quota";

const Editor = dynamic(() => import("./Editor"), { ssr: false, loading: () => <p>載入編輯器中…</p> });

export default function QuestionNotes({
  store,
  id,
  question,
}: {
  store: Store;
  id: string;
  question?: Question;
}) {
  const viewer = useViewer();
  const canAsk = question && !store.preview && viewer.userId === store.owner &&
    permissions(viewer).canUseAiScope("question");
  // 首次展開才掛載，之後只隱藏，保留進行中的請求與未存回答。
  const [aiPanel, setAiPanel] = useState<"initial" | "open" | "closed">("initial");
  const guest = store.owner === "guest" || store.preview?.state === "guest";
  const [data, setData] = useState<{ notes: Note[]; usage: Usage }>();
  const [editing, setEditing] = useState<string | null>(store.preview?.state === "editing" ? "1" : null);
  const [deleting, setDeleting] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, retry] = useState(0);
  const toast = useToast();
  const version = useSyncExternalStore(store.subscribe, store.snapshot, store.snapshot);
  useEffect(() => {
    if (guest) return;
    let live = true;
    Promise.all([store.load(id), store.start()])
      .then(([notes, usage]) => {
        if (live) setData({ notes, usage });
      })
      .catch(() => {
        if (live) setError("讀不到筆記，請確認網路連線");
      });
    return () => {
      live = false;
    };
  }, [id, store, guest, version, attempt]);
  if (guest)
    return (
      <div className="flex flex-wrap items-center gap-3 py-4 text-ui">
        登入後可以寫筆記
        <GoogleLoginButton compact onBeforeLogin={() => location.pathname + location.search} />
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
    setEditing(value);
    setError("");
  }

  async function save(body: string, aiGenerated = false) {
    setBusy(true);
    setError("");
    try {
      const existing = aiGenerated ? undefined : notes.find((n) => n.id === editing);
      const now = Date.now();
      const result = store.preview
        ? {
            ok: true as const,
            note: {
              id: existing?.id ?? crypto.randomUUID(),
              target_id: id,
              subject: null,
              body,
              created_at: existing?.created_at ?? now,
              updated_at: now,
            },
            usage: { ...usage, count: usage.count + (existing ? 0 : 1) },
          }
        : await saveNote(id, body, existing?.id, aiGenerated);
      if (!result.ok) {
        if (result.reason === "quota") {
          store.update(id, notes, result.usage);
          setError("quota");
        } else
          setError(
            result.reason === "too_long"
              ? "筆記太長，請縮短後再儲存"
              : result.reason === "bad_target"
                ? "找不到這一題，請先複製筆記再重新整理"
                : result.reason === "missing"
                  ? "找不到這則筆記，請先複製內容再重新整理"
                  : "無法儲存，請確認登入狀態",
          );
        return;
      }
      store.update(
        id,
        existing ? notes.map((n) => (n.id === editing ? result.note : n)) : [...notes, result.note],
        result.usage,
      );
      edit(null);
      return true;
    } catch {
      setError("儲存失敗，請確認網路連線後再試一次");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    try {
      const result = store.preview
        ? { ok: true, usage: { ...usage, count: usage.count - 1, bytes: Math.max(0, usage.bytes - 250) } }
        : await deleteNote(deleting);
      if (!result.ok) throw Error();
      store.update(
        id,
        notes.filter((n) => n.id !== deleting),
        result.usage,
      );
      toast("已刪除筆記");
      setError("");
    } catch {
      setError("無法刪除，請確認登入和網路連線後再試");
    } finally {
      setBusy(false);
      setDeleting(undefined);
    }
  }

  const form = (note?: Note) => (
    <Editor initial={note?.body ?? ""} max={usage.max} busy={busy} onSave={save} cancel={() => edit(null)}>
      {usage.bytes >= usage.quota * 0.8 && <Quota usage={usage} />}
      {(error === "quota" || full) && (
        <div role="alert" className="text-ui text-incorrect-ink">
          筆記空間已滿，可以到收藏本匯出舊筆記後刪除
          <LinkButton href="/favorites?tab=notes" variant="plain">
            前往收藏本
          </LinkButton>
        </div>
      )}
    </Editor>
  );
  return (
    <div className="divide-y divide-line">
      {notes.map((note) => (
        <div className="py-4" key={note.id}>
          {editing === note.id ? (
            form(note)
          ) : (
            <>
              {!!note.ai_generated && <Badge className="mb-1">AI 產生</Badge>}
              <div className="flex items-start gap-2">
                <NoteBody body={note.body} />
                {editing === null && !busy && (
                  <Menu
                    label="筆記選單"
                    items={[
                      { label: "編輯", icon: Pencil, onSelect: () => edit(note.id) },
                      { label: "刪除", icon: Trash2, danger: true, onSelect: () => setDeleting(note.id) },
                    ]}
                  >
                    <Ellipsis size={20} />
                  </Menu>
                )}
              </div>
              <p className="mt-1 text-meta text-ink-muted">{updatedAt(note.updated_at)}</p>
            </>
          )}
        </div>
      ))}
      {editing === "" && <div className="py-3">{form()}</div>}
      {editing === null && (
        <div className="space-y-2 py-3">
          {!notes.length && <p className="text-ui text-ink-muted">這題還沒有筆記</p>}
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
              </Button>
            )}
          </div>
        </div>
      )}
      {canAsk && aiPanel !== "initial" && (
        <div hidden={editing !== null || aiPanel !== "open"}>
          <AskAI
            uid={store.owner}
            question={question}
            busy={busy}
            max={usage.max}
            full={full}
            quotaError={error === "quota"}
            save={(body) => save(body, true)}
          />
        </div>
      )}
      {error && error !== "quota" && (
        <p role="alert" className="py-2 text-ui text-incorrect-ink">
          {error}
        </p>
      )}
      <Dialog
        open={!!deleting}
        title="刪除這則筆記？"
        onClose={() => {
          if (!busy) setDeleting(undefined);
        }}
        actions={
          <>
            <Button variant="plain" disabled={busy} onClick={() => setDeleting(undefined)}>
              取消
            </Button>
            <Button variant="danger" loading={busy} onClick={remove}>
              刪除
            </Button>
          </>
        }
      >
        刪除後無法復原
      </Dialog>
    </div>
  );
}
