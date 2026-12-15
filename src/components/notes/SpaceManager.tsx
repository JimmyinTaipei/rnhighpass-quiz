"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Download } from "lucide-react";
import { Dialog, Sheet, useToast } from "@/components/ui/overlays";
import { Button, Checkbox, ProgressBar, Select } from "@/components/ui/primitives";
import { deleteSelectedNotes, getLargestNotes, getNoteCategories } from "@/lib/notes/actions";
import { noteTypes, sourceLabels, isNoteType, type NoteType } from "@/lib/notes/sources";
import type { Usage } from "@/lib/notes/quota";
import type { Category, largestNotes } from "@/lib/notes/repo";
import { updatedAt } from "./NoteBody";
import { Quota } from "./Quota";

type Page = Awaited<ReturnType<typeof largestNotes>>;

function Breakdown({ owner }: { owner?: string }) {
  const [rows, setRows] = useState<Category[] | null | undefined>();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => getNoteCategories(owner).then(result => {
      if (live) setRows(result.ok && (!owner || result.owner === owner) ? result.rows : null);
    }).catch(() => { if (live) setRows(null); }), 0);
    return () => { live = false; clearTimeout(timer); };
  }, [attempt, owner]);
  if (rows === undefined) return <p role="status">讀取空間用量中…</p>;
  if (!rows) return <p role="alert">無法讀取用量，請確認網路連線
    <Button onClick={() => { setRows(undefined); retry(n => n + 1); }}>再試一次</Button>
  </p>;
  const total = rows.reduce((sum, row) => sum + row.bytes, 0);
  return (
    <div className="space-y-3 text-ui">
      <h3 className="font-semibold">各類筆記占全部筆記用量的比例</h3>
      {noteTypes.map(type => {
        const row = rows.find(r => r.target_type === type);
        const portion = total && row ? 100 * row.bytes / total : 0;
        return (
          <div className="space-y-1" key={type}>
            <div className="flex justify-between gap-2">
              <span>{sourceLabels[type]}</span>
              <span className="tabular-nums">{row?.count ?? 0} 則 · {portion > 0 && portion < 0.1 ? "少於 0.1" : +portion.toFixed(1)}%</span>
            </div>
            <ProgressBar label={sourceLabels[type]} value={portion} max={100} />
          </div>
        );
      })}
    </div>
  );
}

export function QuotaDetails({ owner }: { owner?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-2 space-y-2">
      <Button variant="plain" iconEnd={ChevronDown} aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "收合" : "查看"}空間明細
      </Button>
      {open && <Breakdown owner={owner} />}
    </div>
  );
}

export function SpaceManager({ owner, usage, disabled, download, onDeleted, visible }: {
  owner?: string;
  usage: Usage;
  disabled: boolean;
  visible: NoteType[];
  download: () => Promise<boolean>;
  onDeleted: (usage: Usage) => void;
}) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [source, setSource] = useState<NoteType | "">("");
  const [page, setPage] = useState(0);
  const [list, setList] = useState<Page>();
  const [checked, setChecked] = useState<string[]>([]);
  const [confirm, setConfirm] = useState(false);

  function dismiss() {
    if (busy) return;
    setOpen(false);
    setList(undefined);
    setChecked([]);
    setError("");
  }

  async function load(type: NoteType | "", index: number, backup = false) {
    setBusy(true);
    setError("");
    try {
      if (backup && !await download()) {
        setError("匯出失敗，尚未進入清理。請確認登入與網路連線後重試");
        return;
      }
      const result = await getLargestNotes(type, index, owner);
      if (!result.ok || (owner && result.owner !== owner)) {
        if (!result.ok && result.reason === "account_changed") {
          setError("登入帳號已變更，請重新整理後再操作");
          return;
        }
        throw Error();
      }
      setSource(type);
      setPage(index);
      setList(result);
      setChecked([]);
    } catch {
      setError("無法讀取筆記，請確認網路連線後再試");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!list || !checked.length || busy) return;
    setBusy(true);
    setError("");
    try {
      const selected = list.items.filter(n => checked.includes(n.id)).map(({ id, updated_at }) => ({ id, updated_at }));
      const result = await deleteSelectedNotes(selected, owner);
      if (!result.ok) {
        if (result.reason === "account_changed") {
          setError("登入帳號已變更，請重新整理後再操作");
          return;
        }
        throw Error();
      }
      onDeleted(result.usage);
      toast("已刪除 " + selected.length + " 則筆記");
      setOpen(false);
      setList(undefined);
      setChecked([]);
    } catch {
      setError("無法確認刪除結果，請重新整理並核對筆記後再試");
    } finally {
      setConfirm(false);
      setBusy(false);
    }
  }

  return (
    <>
      <Button disabled={disabled} onClick={() => setOpen(true)}>空間管理</Button>
      <Sheet open={open} title="空間管理" onClose={dismiss}
        footer={list && <>
          <Button variant="plain" disabled={busy} onClick={() => { setList(undefined); setChecked([]); setError(""); }}>返回明細</Button>
          <Button variant="danger" disabled={!checked.length || busy} onClick={() => setConfirm(true)}>刪除所選 {checked.length} 則</Button>
        </>}>
        <div className="space-y-5 p-4 text-ui">
          {error && <p role="alert" className="text-incorrect-ink">{error}</p>}
          <div hidden={!!list} className="space-y-5">
              <Quota usage={usage} />
              {open && <Breakdown owner={owner} />}
              <div className="space-y-3 border-t border-line pt-4">
                <p>建議先匯出全部筆記，確認檔案已下載，再勾選要刪除的筆記</p>
                <Button block icon={Download} variant="primary" size="lg" loading={busy}
                  disabled={!usage.count} onClick={() => load("", 0, true)}>{error ? "重新匯出全部 Markdown 再清理" : "先匯出全部 Markdown 再清理"}</Button>
                <Button block variant="plain" disabled={busy || !usage.count}
                  onClick={() => load("", 0)}>查看佔最多空間的筆記</Button>
              </div>
          </div>
          {list && (
            <>
              <Select label="依來源篩選" disabled={busy || !!checked.length} value={source}
                onChange={e => load(isNoteType(e.target.value) ? e.target.value : "", 0)}>
                <option value="">全部來源</option>
                {visible.map(t => <option key={t} value={t}>{sourceLabels[t]}</option>)}
              </Select>
              <p className="text-meta text-ink-muted">按壓縮後大小排列，每次最多勾選 20 則。切換頁面或來源前請先取消勾選</p>
              <div className="divide-y divide-line">
                {!list.items.length && <p>這類還沒有筆記，請切換來源</p>}
                {list.items.map(n => (
                  <Checkbox key={n.id} disabled={busy} checked={checked.includes(n.id)}
                    label={<span className="line-clamp-3 [overflow-wrap:anywhere]">{n.title && <strong>{n.title} · </strong>}{n.preview}</span>}
                    hint={sourceLabels[n.type] + " · " + updatedAt(n.updated_at) + " · " + n.bytes.toLocaleString() + " 位元組"}
                    onChange={e => setChecked(e.target.checked ? [...checked, n.id] : checked.filter(id => id !== n.id))} />
                ))}
              </div>
              {(page > 0 || list.more) && <div className="flex items-center justify-between">
                <Button disabled={busy || !!checked.length || !page} onClick={() => load(source, page - 1)}>上一頁</Button>
                第 {page + 1} 頁
                <Button disabled={busy || !!checked.length || !list.more} onClick={() => load(source, page + 1)}>下一頁</Button>
              </div>}
            </>
          )}
        </div>
      </Sheet>
      <Dialog open={confirm} title={"確定刪除所選 " + checked.length + " 則筆記？"}
        onClose={() => { if (!busy) setConfirm(false); }}
        actions={<>
          <Button variant="plain" disabled={busy} onClick={() => setConfirm(false)}>取消</Button>
          <Button variant="danger" loading={busy} onClick={remove}>刪除</Button>
        </>}>
        刪除後無法復原
      </Dialog>
    </>
  );
}
