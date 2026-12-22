"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Pin, Plus } from "lucide-react";
import { Badge, Button, Chip, Disclosure, LinkButton, SearchField, Select, TextField } from "@/components/ui/primitives";
import { lazyPart } from "@/components/ui/lazy-part";
import { useToast } from "@/components/ui/overlays";
import { CurrentPageLogin } from "@/components/auth/CurrentPageLogin";
import { useNotesDraftGuard } from "@/components/favorites/FavoritesTabShell";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { ACCOUNT_UNKNOWN_NOTE_COPY } from "@/lib/account-guard";
import { backgroundClass } from "@/lib/notes/contrast";
import { groupSubjects } from "@/lib/subject-groups";
import { isNoteType, noteTypes, sourceLabels, type NoteType } from "@/lib/notes/sources";
import type { Subject } from "@/lib/types";
import { getNoteUsage, deleteNote, downloadNotes, getNotePage, restoreNote, updateNoteMeta, saveFreeNote, saveNote } from "@/lib/notes/actions";
import { notePage, updateNotePage, withNoteTitles, type NoteOrigin, type Filter } from "@/lib/notes/collection";
import type { Usage } from "@/lib/notes/quota";
import type { FreeMeta, MetaChange, Note } from "@/lib/notes/repo";
import { DiscardDraftDialog, DraftRescueAlert, QuotaExceededAlert, type DraftAlertKind } from "./DraftGuards";
import { ConfirmDialog, SavedNote } from "./SavedNote";
import { useNotesStore } from "./NotesProvider";
import { updatedAt } from "./NoteBody";
import { SpaceManager } from "./SpaceManager";
import { Quota } from "./Quota";

const Editor = lazyPart(() => import("./Editor").then((m) => m.default), <p>載入編輯器中…</p>);

type Demo = {
  notes: Note[];
  sources: ReadonlyMap<string, NoteOrigin>;
  file: { filename: string; markdown: string };
};
type Result = ReturnType<typeof withNoteTitles>;

function originLink(href: string, filter: Filter) {
  const params = new URLSearchParams({ tab: "notes" });
  if (filter.source) params.set("noteSource", filter.source);
  if (filter.subject) params.set("subject", filter.subject);
  if (!filter.text && filter.page > 1) params.set("g", String(filter.page));
  const [path, hash] = href.split("#");
  const separator = path.includes("?") ? "&" : "?";
  return path + separator + "returnTo=" + encodeURIComponent("/favorites?" + params) + (hash ? "#" + hash : "");
}

export function BookSummary({ summary, ...props }: {
  summary: Awaited<ReturnType<typeof getNoteUsage>> | null;
  subjects: Subject[];
  initial: Filter;
}) {
  const [retry, setRetry] = useState<typeof summary>();
  const [busy, setBusy] = useState(false);
  const data = summary?.ok ? summary : retry ?? summary;
  if (data?.ok) return <NotesBook {...props} owner={data.owner} usage={data.usage} editable={data.editable} />;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-2">
      無法讀取筆記，請確認登入狀態與網路連線
      <Button loading={busy} onClick={async () => {
        setBusy(true);
        setRetry(await getNoteUsage().catch(() => null));
        setBusy(false);
      }}>重新讀取</Button>
      {data?.reason === "not_allowed" && <CurrentPageLogin compact />}
    </div>
  );
}

export function NotesBook({
  owner,
  subjects,
  usage: initialUsage,
  editable = [],
  initial,
  demo,
}: {
  owner?: string;
  subjects: Subject[];
  usage: Usage;
  editable?: NoteType[];
  initial: Filter;
  demo?: Demo;
}) {
  const viewer = useViewer();
  const router = useRouter();
  const draftGuard = useNotesDraftGuard();
  const store = useNotesStore();
  const [usage, setUsage] = useState(initialUsage);
  const [editing, setEditing] = useState<string>();
  const [draftOwner, setDraftOwner] = useState<string | null>(null);
  const [draftDirty, setDraftDirty] = useState(false);
  const [deleting, setDeleting] = useState<Note>();
  const [confirmReload, setConfirmReload] = useState(false);
  const [pendingLeave, setPendingLeave] = useState<{ description: string; proceed: () => void } | null>(null);
  const [loadAccountChanged, setLoadAccountChanged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const draftRef = useRef("");
  const mountedRef = useRef(true);
  const viewerRef = useRef(viewer);
  useEffect(() => {
    viewerRef.current = viewer;
  }, [viewer]);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  const locked = !!editing || !!deleting || busy;
  const [filter, setFilter] = useState<Filter>(() => {
    // 返回時 Next 可能重用首次進頁的伺服器 props，優先還原 replaceState 留下的條件。
    if (typeof window === "undefined" || demo) return initial;
    const params = new URLSearchParams(window.location.search);
    const source = params.get("noteSource");
    const subject = params.get("subject");
    const page = Number(params.get("g"));
    return {
      source: isNoteType(source) ? source : "",
      subject: subject && (subject === "none" || subjects.some(s => s.id === subject)) ? subject : "",
      text: "",
      page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    };
  });
  const [loaded, setLoaded] = useState<{ filter: Filter; result?: Result }>();
  const [downloading, setDownloading] = useState(false);
  const toast = useToast();
  const top = useRef<HTMLDivElement>(null);
  const moved = useRef<{ id: string; message: string } | null>(null);
  const focusId = useRef<string | null>(null);
  const activeFilter = useRef(filter);
  const blocked = useRef(false);
  useEffect(() => {
    activeFilter.current = filter;
    blocked.current = locked;
  }, [filter, locked]);
  const current = loaded?.filter === filter;
  const result = loaded?.result;
  const { text, subject, source } = filter;
  const visible = noteTypes.filter(type => editable.includes(type) || result?.sourceCounts[type]);
  const readOnly = visible.filter(type => !editable.includes(type));

  useEffect(() => {
    draftGuard?.setDraftState({ dirty: draftDirty, busy });
  }, [draftGuard, draftDirty, busy]);
  useEffect(() => () => {
    draftGuard?.setDraftState({ dirty: false, busy: false });
  }, [draftGuard]);

  function openEditor(nextEditing: string) {
    setEditing(nextEditing);
    setDraftOwner(owner ?? (!viewer.loading ? viewer.userId : null));
    setDraftDirty(false);
    setConfirmReload(false);
    setError("");
  }

  function closeEditor() {
    setEditing(undefined);
    setDraftOwner(null);
    setDraftDirty(false);
    setConfirmReload(false);
    setError("");
  }

  function requestLeave(proceed: () => void, description: string) {
    if (busy) return;
    if (!draftDirty) {
      proceed();
      return;
    }
    if (draftGuard) draftGuard.requestLeave(proceed, description);
    else setPendingLeave({ description, proceed });
  }

  function checkOwner(fixedOwner?: string | null): string | "account_unknown" | "account_changed" {
    if (viewer.loading) return "account_unknown";
    const expected = fixedOwner ?? owner;
    if (!expected || viewer.userId !== expected) return "account_changed";
    return expected;
  }

  const change = useCallback((next: Partial<Filter>, focus?: string) => {
    moved.current = null;
    focusId.current = focus ?? null;
    const updated = { ...filter, page: 1, ...next };
    setFilter(updated);
    // 私人筆記關鍵字不進網址，只記住來源、科目與頁碼
    const url = new URL(location.href);
    if (updated.source) url.searchParams.set("noteSource", updated.source);
    else url.searchParams.delete("noteSource");
    if (updated.subject) url.searchParams.set("subject", updated.subject);
    else url.searchParams.delete("subject");
    if (updated.page > 1 && !updated.text) url.searchParams.set("g", String(updated.page));
    else url.searchParams.delete("g");
    history.replaceState(history.state, "", url);
    if (next.page) top.current?.scrollIntoView({ block: "start" });
  }, [filter]);

  const archivedEmpty = !demo && !editable.length && !usage.count;
  useEffect(() => {
    let live = true;
    async function load() {
      try {
        if (archivedEmpty) {
          if (live) {
            setLoadAccountChanged(false);
            setLoaded({ filter, result: withNoteTitles(notePage([], filter), new Map()) });
          }
          return;
        }
        const response = demo
          ? { ok: true as const, owner: "demo", result: withNoteTitles(notePage(demo.notes, filter), demo.sources) }
          : await getNotePage(filter, owner, moved.current?.id);
        if (!live) return;
        if (!response.ok) {
          setLoadAccountChanged(response.reason === "account_changed");
          setLoaded({ filter });
          return;
        }
        if (!demo && owner && response.owner !== owner) {
          setLoadAccountChanged(true);
          setLoaded({ filter });
          return;
        }
        setLoadAccountChanged(false);
        setLoaded({ filter, result: response.result });
        const move = moved.current;
        const page = response.result.locatedPage;
        moved.current = null;
        if (move && page && page !== response.result.page) {
          toast(move.message + "，筆記已移至第 " + page + " 頁", {
            action: {
              label: "查看這則",
              run: () => {
                if (!mountedRef.current || blocked.current || activeFilter.current !== filter) return;
                change({ page }, move.id);
              },
            },
          });
        } else if (move) toast(move.message);
      } catch {
        if (live) {
          setLoadAccountChanged(false);
          setLoaded({ filter });
        }
      }
    }
    const timer = setTimeout(load, filter.text ? 280 : 0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [filter, demo, archivedEmpty, owner, toast, change]);

  // 只綁定離開的這筆瀏覽紀錄，不在網址留下筆記 ID 或搜尋詞。
  function rememberOrigin(id: string) {
    const note = document.getElementById("book-note-" + id);
    if (!note || filter.text) return;
    history.replaceState({
      ...history.state,
      notesReturn: { id, top: note.getBoundingClientRect().top, url: location.href },
    }, "");
  }

  useLayoutEffect(() => {
    if (!current || !result) return;
    const saved = history.state?.notesReturn;
    if (saved) {
      history.replaceState({ ...history.state, notesReturn: null }, "");
      if (saved.url === location.href) focusId.current ??= saved.id;
    }
    if (!focusId.current) return;
    const note = document.getElementById("book-note-" + focusId.current);
    focusId.current = null;
    if (!note) return;
    const details = note.closest("details");
    if (details) details.open = true;
    note.focus({ preventScroll: true });
    // 資料就緒的同一幀展開並還原相對位置，避免載入中的短頁面限制捲動。
    if (saved && note.id === "book-note-" + saved.id && saved.top >= 0 && saved.top < innerHeight - 120) {
      window.scrollBy({ top: note.getBoundingClientRect().top - saved.top, behavior: "instant" });
    } else {
      note.scrollIntoView({ block: "center", behavior: "instant" });
    }
  }, [current, result]);

  async function mutate(note: Note, body?: string, meta?: FreeMeta, changeOnly?: MetaChange) {
    if (!current || !result || busy || demo || ((body !== undefined || changeOnly) && !editable.includes(note.target_type))) return;
    const row = result.rows.find((item) => item.items.some(n => n.id === note.id));
    if (!row) return;

    const checked = checkOwner(body !== undefined ? draftOwner : owner);
    if (checked === "account_unknown" || checked === "account_changed") {
      if (body !== undefined) {
        setError(checked);
      } else {
        toast(checked === "account_unknown" ? ACCOUNT_UNKNOWN_NOTE_COPY : "登入帳號已變更，請重新整理後再操作", { tone: "error" });
        setDeleting(undefined);
      }
      return;
    }

    setBusy(true);
    setError("");
    try {
      let items: Note[];
      let summary: Usage;
      if (meta && meta.title.trim() === (note.title ?? "") && body === note.body)
        changeOnly = { field: "subject", value: meta.subject };
      if (changeOnly) {
        const response = await updateNoteMeta(note.target_type, note.id, changeOnly, {
          expectedUserId: checked,
          expectedUpdatedAt: meta ? note.updated_at : undefined,
        });
        if (!response.ok) {
          if (meta) {
            if (response.reason === "conflict" || response.reason === "account_changed") {
              setError(response.reason);
            } else {
              setError("找不到這則筆記或來源，請先複製內容再重新整理");
            }
            return;
          }
          if (response.reason === "account_changed") {
            toast("登入帳號已變更，請重新整理後再操作", { tone: "error" });
            return;
          }
          throw Error();
        }
        items = row.items.map(item => item.id === note.id ? { ...item, ...response.meta } : item);
        summary = usage;
      } else if (body === undefined) {
        const response = await deleteNote(note.target_type, note.id, checked);
        if (!response.ok) {
          if (response.reason === "account_changed") {
            toast("登入帳號已變更，請重新整理後再操作", { tone: "error" });
            return;
          }
          throw Error();
        }
        items = row.items.filter((item) => item.id !== note.id);
        summary = response.usage;
      } else {
        const guard = { expectedUserId: checked, expectedUpdatedAt: note.updated_at };
        const response = meta
          ? await saveFreeNote(meta, body, note.id, guard)
          : await saveNote(note.target_type, row.id, body, note.id, false, guard);
        if (!response.ok) {
          if (response.reason === "quota") {
            setUsage(response.usage);
            setError("quota");
          } else if (response.reason === "conflict" || response.reason === "account_changed") {
            setError(response.reason);
          } else if (response.reason === "too_long") {
            setError("筆記太長，請縮短後再儲存");
          } else if (response.reason === "missing" || response.reason === "bad_target") {
            setError("找不到這則筆記或來源，請先複製內容再重新整理");
          } else {
            setError("無法儲存，請確認登入狀態");
          }
          return;
        }
        items = row.items.map((item) => item.id === note.id ? response.note : item);
        summary = response.usage;
      }

      const next = updateNotePage(result, filter, row, items);
      setLoaded({ filter, result: next });
      setUsage(summary);
      if (row.type === "question") store?.syncBook(row.id, items, summary);
      closeEditor();
      if (!changeOnly && body === undefined) {
        requestAnimationFrame(() => top.current?.focus({ preventScroll: true }));
        if (editable.includes(note.target_type)) {
          const snapshot = {
            target_type: note.target_type,
            target_id: note.target_id,
            body: note.body,
            title: note.title ?? null,
            subject: note.subject,
            pinned: note.pinned,
            bg_color: note.bg_color ?? null,
            ai_generated: note.ai_generated,
          };
          const deletedOwner = checked;
          let restoredOnce = false;
          toast("已刪除筆記", {
            action: {
              label: "復原",
              run: () => {
                if (restoredOnce) return;
                restoredOnce = true;
                const currentViewer = viewerRef.current;
                if (currentViewer.loading) {
                  toast(ACCOUNT_UNKNOWN_NOTE_COPY, { tone: "error" });
                  return;
                }
                if (currentViewer.userId !== deletedOwner) {
                  toast("登入帳號已變更，無法復原筆記", { tone: "error" });
                  return;
                }
                void restoreNote(snapshot, deletedOwner)
                  .then((res) => {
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
                    store?.invalidateBook();
                    if (mountedRef.current) {
                      setUsage(res.usage);
                      setFilter((prev) => ({ ...prev }));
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
      } else if (changeOnly && changeOnly.field !== "subject") {
        const message = changeOnly.field === "bg_color" ? "已更換背景色" : changeOnly.value ? "已置頂" : "已取消置頂";
        // 多頁本來就要重讀，利用同一批資料定位，不另查 D1。
        if (result.pages > 1) moved.current = { id: note.id, message };
        else toast(message);
      } else {
        toast("已儲存筆記");
      }

      // 跨頁排序或補上下一頁的列才需重讀，單頁編刪不再查 D1。
      if (source && !editable.includes(source) && !next.sourceCounts[source]) {
        change({ source: "" });
      } else if (result.pages > 1) {
        if (next.page !== result.page) change({ page: next.page });
        else setFilter({ ...filter });
      }
    } catch {
      if (changeOnly) toast("無法更新，請確認登入和網路連線後再試", { tone: "error" });
      else if (body === undefined) toast("無法刪除，請確認登入和網路連線後再試", { tone: "error" });
      else setError("儲存失敗，請確認網路連線後再試一次");
    } finally {
      setBusy(false);
      setDeleting(undefined);
    }
  }

  async function create(meta: FreeMeta, body: string) {
    if (busy || demo || !editable.includes("free")) return;
    const checked = checkOwner(draftOwner);
    if (checked === "account_unknown" || checked === "account_changed") {
      setError(checked);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await saveFreeNote(meta, body, undefined, { expectedUserId: checked });
      if (!response.ok) {
        if (response.reason === "quota") {
          setUsage(response.usage);
          setError("quota");
        } else if (response.reason === "account_changed") {
          setError("account_changed");
        } else if (response.reason === "too_long") {
          setError("筆記太長，請縮短後再儲存");
        } else {
          setError("無法儲存，請檢查標題、科目與登入狀態");
        }
        return;
      }
      setUsage(response.usage);
      closeEditor();
      change({ source: "free", subject: "", text: "" });
      toast("已新增自由筆記");
    } catch {
      setError("儲存失敗，請確認網路連線後再試一次");
    } finally {
      setBusy(false);
    }
  }

  async function download() {
    setDownloading(true);
    try {
      const file = demo ? { ok: true as const, owner: "demo", ...demo.file } : await downloadNotes(owner);
      if (!file.ok || (!demo && owner && file.owner !== owner)) {
        if (!file.ok && file.reason === "account_changed") {
          toast("登入帳號已變更，請重新整理後再匯出", { tone: "error" });
          return false;
        }
        throw Error();
      }
      const url = URL.createObjectURL(new Blob([file.markdown], { type: "text/markdown;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = file.filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      toast("已下載 Markdown 筆記");
      return true;
    } catch {
      toast("匯出失敗，請確認登入和網路連線後再試", { tone: "error" });
      return false;
    } finally {
      setDownloading(false);
    }
  }

  const rescueKind: DraftAlertKind | null =
    error === "conflict" || error === "account_changed" || error === "account_unknown" ? error : null;

  const pager = result && result.pages > 1 && (
    <div className="flex flex-wrap items-center justify-between gap-1 py-2">
      <Button disabled={locked || !current || result.page <= 1} onClick={() => change({ page: result.page - 1 })}>
        上一頁
      </Button>
      <span className="text-ui text-ink-muted tabular-nums">
        第 {result.page} / {result.pages} 頁
      </span>
      <Button
        disabled={locked || !current || result.page >= result.pages}
        onClick={() => change({ page: result.page + 1 })}
      >
        下一頁
      </Button>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-btn bg-inset p-4">
        <div className="min-w-0 flex-auto">
          <Quota usage={usage} />
        </div>
        {!demo && <SpaceManager owner={owner} usage={usage} disabled={locked || !current || downloading || archivedEmpty}
          visible={visible} download={download} onDeleted={summary => {
            setUsage(summary);
            store?.invalidateBook();
            change({ source: "", subject: "", text: "" });
          }} />}
        <Button
          icon={Download}
          loading={downloading}
          variant="gray"
          onClick={download}
          disabled={!usage.count || busy}
        >
          匯出 Markdown
        </Button>
      </div>
      {editing === "new" ? (
        <FreeEditor
          subjects={subjects}
          busy={busy}
          max={usage.max}
          error={error}
          onDirtyChange={setDraftDirty}
          cancel={closeEditor}
          save={create}
        />
      ) : editable.includes("free") && (
        <div className="flex justify-end">
          <Button variant={editing ? "gray" : "primary"} icon={Plus} disabled={locked || usage.bytes >= usage.quota}
            onClick={() => openEditor("new")}>新增自由筆記</Button>
        </div>
      )}
      {!!readOnly.length && !demo && (
        <p className="text-ui text-ink-muted">{readOnly.map(type => sourceLabels[type]).join("、")}目前未開放，已存的內容仍可查看、匯出或刪除</p>
      )}
      <div ref={top} tabIndex={-1} role="region" aria-label="筆記清單" className="scroll-mt-20 space-y-2">
        <fieldset disabled={locked} className="flex flex-wrap gap-x-2 gap-y-3 py-1.5 disabled:opacity-50">
          <legend className="sr-only">來源</legend>
          <Chip selected={!source} onToggle={() => change({ source: "" })}>全部來源</Chip>
          {visible.map(type => (
            <Chip key={type} selected={source === type} onToggle={() => change({ source: type })}>
              {sourceLabels[type]}
            </Chip>
          ))}
        </fieldset>
        <fieldset disabled={locked} className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start">
          <Select
            label="科目"
            hideLabel
            className="sm:w-52"
            value={subject}
            onChange={(e) => change({ subject: e.target.value })}
          >
            <option value="">全部科目</option>
            {groupSubjects(subjects).map((g) => (
              <optgroup key={g.id} label={g.label}>
                {g.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}{current && result ? "（" + (result.counts[s.id] ?? 0) + " 組）" : ""}
                  </option>
                ))}
              </optgroup>
            ))}
            {(subject === "none" || !!result?.counts.none) && (
              <option value="none">未分類{current && result ? "（" + (result.counts.none ?? 0) + " 組）" : ""}</option>
            )}
          </Select>
          <SearchField
            className="flex-1"
            hideLabel
            label="篩選筆記"
            placeholder="篩選標題或筆記內容"
            value={text}
            onChange={(e) => change({ text: e.target.value })}
            onClear={() => change({ text: "" })}
            countText={
              current && result
                ? "共 " + result.total + " 組，置頂優先，再按最近更新排序"
                : current
                  ? undefined
                  : "讀取筆記中…"
            }
          />
        </fieldset>
        {current && !result ? (
          <div role="alert" className="text-ui text-incorrect-ink">
            {loadAccountChanged ? (
              "登入帳號已變更，請重新整理頁面"
            ) : (
              <>
                讀不到筆記，請確認網路連線
                <Button onClick={() => setFilter({ ...filter })}>再試一次</Button>
              </>
            )}
          </div>
        ) : (
          result && (
            <div aria-busy={!current}>
              {pager}
              {!result.rows.length ? (
                <p className="py-6 text-ui text-ink-muted">
                  {subject || text || source ? (
                    <>
                      找不到符合的筆記
                      <Button variant="plain" onClick={() => change({ source: "", subject: "", text: "" })}>
                        清除篩選
                      </Button>
                    </>
                  ) : (
                    editable.length || demo ? "還沒有筆記。在閱讀或複習時按「筆記」就能寫" : "已沒有儲存的筆記"
                  )}
                </p>
              ) : (
                <div className="divide-y divide-line border-y border-line">
                  {result.rows.map((row) => {
                    const href = row.href && originLink(row.href, filter);
                    return (
                      <Disclosure
                        key={row.key}
                        className="py-2"
                        title={
                          <>
                            <span className="flex flex-wrap items-center gap-2">
                              {!!row.items[0].pinned && <Pin size={16} aria-label="已置頂" />}
                              <span className="min-w-0 [overflow-wrap:anywhere]">{row.title}</span>
                              {row.type === "free" && <Badge tone="blue">自由筆記</Badge>}
                              <Badge>{subjects.find((s) => s.id === row.subject)?.name ?? "未分類"}</Badge>
                              <span className="text-meta font-normal text-ink-muted">
                                {row.items.length} 則
                              </span>
                            </span>
                            <span className={"mt-1 line-clamp-2 whitespace-pre-line font-normal text-ink [overflow-wrap:anywhere] group-open:hidden " + backgroundClass(row.previewBg)}>
                              {row.previewAI && <Badge>AI 產生</Badge>} {row.preview}
                            </span>
                            <span className="mt-1 block text-meta font-normal text-ink-muted group-open:hidden">
                              {updatedAt(row.updated)}
                            </span>
                          </>
                        }
                      >
                        <div className="divide-y divide-line">
                          {row.items.map((n) => (
                            <div id={"book-note-" + n.id} tabIndex={-1} className="space-y-1 py-3" key={n.id}>
                              {editing === n.id && row.type === "free" ? (
                                <FreeEditor
                                  note={n}
                                  subjects={subjects}
                                  busy={busy}
                                  max={usage.max}
                                  error={error}
                                  onDirtyChange={setDraftDirty}
                                  onReload={() => setConfirmReload(true)}
                                  cancel={closeEditor}
                                  save={(meta, body) => mutate(n, body, meta)}
                                />
                              ) : editing === n.id ? (
                                <Editor
                                  initial={n.body}
                                  max={usage.max}
                                  busy={busy}
                                  draftRef={draftRef}
                                  onDirtyChange={setDraftDirty}
                                  cancel={closeEditor}
                                  onSave={(body) => void mutate(n, body)}
                                >
                                  {error === "quota" ? (
                                    <QuotaExceededAlert getDraft={() => draftRef.current} inBook />
                                  ) : rescueKind ? (
                                    <DraftRescueAlert
                                      kind={rescueKind}
                                      getDraft={() => draftRef.current}
                                      busy={busy}
                                      onReload={rescueKind === "conflict" ? () => setConfirmReload(true) : undefined}
                                    />
                                  ) : (
                                    error && <p role="alert" className="text-ui text-incorrect-ink">{error}</p>
                                  )}
                                </Editor>
                              ) : (
                                <SavedNote
                                  note={n}
                                  disabled={!!demo || locked || !current}
                                  edit={!editable.includes(row.type) ? undefined : () => openEditor(n.id)}
                                  change={editable.includes(row.type) ? patch => void mutate(n, undefined, undefined, patch) : undefined}
                                  remove={() => setDeleting(n)}
                                />
                              )}
                            </div>
                          ))}
                        </div>
                        {href && (
                          <LinkButton
                            variant="plain"
                            href={href}
                            data-draft-guarded=""
                            onClick={(e) => {
                              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                              if (busy) {
                                e.preventDefault();
                                return;
                              }
                              if (draftDirty) {
                                e.preventDefault();
                                requestLeave(() => {
                                  rememberOrigin(row.items[0].id);
                                  router.push(href);
                                }, "離開目前頁面後，剛才編輯的內容將會遺失");
                              } else rememberOrigin(row.items[0].id);
                            }}
                          >
                            {row.type === "kb" ? "看原文" : row.type === "table" ? "看表格" : "看題目"}
                          </LinkButton>
                        )}
                      </Disclosure>
                    );
                  })}
                </div>
              )}
              {pager}
            </div>
          )
        )}
      </div>
      <ConfirmDialog
        open={!!deleting}
        busy={busy}
        cancel={() => setDeleting(undefined)}
        remove={() => { if (deleting) void mutate(deleting); }}
      />
      <DiscardDraftDialog
        open={confirmReload}
        description="重新載入最新內容後，剛才編輯的草稿將會遺失。建議先按「複製草稿」再繼續"
        onKeep={() => setConfirmReload(false)}
        onDiscard={() => {
          closeEditor();
          setFilter({ ...filter });
        }}
      />
      <DiscardDraftDialog
        open={pendingLeave !== null}
        description={pendingLeave?.description ?? "離開目前頁面後，剛才編輯的內容將會遺失"}
        onKeep={() => setPendingLeave(null)}
        onDiscard={() => {
          const action = pendingLeave;
          setPendingLeave(null);
          closeEditor();
          action?.proceed();
        }}
      />
    </div>
  );
}

function FreeEditor({
  note,
  subjects,
  busy,
  max,
  error,
  onDirtyChange,
  onReload,
  cancel,
  save,
}: {
  note?: Note;
  subjects: Subject[];
  busy: boolean;
  max: number;
  error: string;
  onDirtyChange?: (dirty: boolean) => void;
  onReload?: () => void;
  cancel: () => void;
  save: (meta: FreeMeta, body: string) => void;
}) {
  const initialTitle = note?.title ?? "";
  const initialSubject = note?.subject ?? null;
  const [title, setTitle] = useState(initialTitle);
  const [subject, setSubject] = useState(initialSubject);
  const bodyRef = useRef(note?.body ?? "");
  const metaDirty = title !== initialTitle || subject !== initialSubject;
  const rescueKind: DraftAlertKind | null =
    error === "conflict" || error === "account_changed" || error === "account_unknown" ? error : null;
  const getDraft = () => (title.trim() ? title.trim() + "\n\n" + bodyRef.current : bodyRef.current);

  return (
    <section className="space-y-3">
      <h3 className="font-semibold">{note ? "編輯自由筆記" : "新增自由筆記"}</h3>
      <fieldset disabled={busy} className="grid gap-2 sm:grid-cols-3">
        <TextField className="sm:col-span-2" label="標題（選填，最多 80 字）" value={title}
          placeholder="留空會顯示內文首行前 30 字"
          onChange={e => setTitle(Array.from(e.target.value).slice(0, 80).join(""))} />
        <Select label="科目" value={subject ?? ""} onChange={e => setSubject(e.target.value || null)}>
          <option value="">不分類</option>
          {groupSubjects(subjects).map(g => (
            <optgroup key={g.id} label={g.label}>
              {g.subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </optgroup>
          ))}
        </Select>
      </fieldset>
      <Editor
        initial={note?.body ?? ""}
        max={max - new TextEncoder().encode(title.trim()).length}
        busy={busy}
        extraDirty={metaDirty}
        draftRef={bodyRef}
        onDirtyChange={onDirtyChange}
        cancel={cancel}
        onSave={body => save({ title, subject }, body)}
      >
        {error === "quota" ? (
          <QuotaExceededAlert getDraft={getDraft} inBook />
        ) : rescueKind ? (
          <DraftRescueAlert
            kind={rescueKind}
            getDraft={getDraft}
            busy={busy}
            onReload={rescueKind === "conflict" ? onReload : undefined}
          />
        ) : (
          error && <p role="alert" className="text-ui text-incorrect-ink">{error}</p>
        )}
      </Editor>
    </section>
  );
}
