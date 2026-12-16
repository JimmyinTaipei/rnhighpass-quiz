"use client";

import { useEffect, useState } from "react";
import { refreshReviewCounts } from "@/components/admin/review-counts";
import { PageHeader } from "@/components/ui/page";
import { Badge, Button, Card, Checkbox, Chip, EmptyState, LinkButton, SearchField, Select, Spinner, Textarea } from "@/components/ui/primitives";
import { Dialog } from "@/components/ui/overlays";
import { chainPaperHref } from "@/lib/chain-store";
import { PAGE_SIZE, kinds, reasons, statuses, type Reason, type ReviewPage, type Status } from "@/lib/comments/config";

const endpoint = "/api/admin/comments";
type Action = "approved" | "rejected" | "deleted" | "reply" | "keep" | "pin" | "unpin";

export function CommentReview() {
  const [status, setStatus] = useState<Status>("pending");
  const [kind, setKind] = useState("");
  const [unanswered, setUnanswered] = useState(false);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<ReviewPage | null>(null);
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState("");
  const [body, setBody] = useState("");
  const [removing, setRemoving] = useState("");

  function reset(nextPage = 0) {
    setPage(nextPage);
    setSelected([]);
    setEditing("");
    setError("");
    setMessage("");
    setData(null);
    setRevision(n => n + 1);
  }

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ status, kind, q: query.trim(), page: String(page) });
        if (status === "approved" && unanswered) params.set("unanswered", "1");
        const response = await fetch(`${endpoint}?${params}`, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw Error();
        const result: ReviewPage = await response.json();
        if (controller.signal.aborted) return;
        if (!result.items.length && page > 0) setPage(Math.max(0, Math.ceil(result.total / PAGE_SIZE) - 1));
        else setData(result);
      } catch {
        if (!controller.signal.aborted) setError("讀不到留言，請確認 DEV 模式與網路連線後再試");
      }
    }, query ? 250 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [status, kind, unanswered, query, page, revision]);

  async function act(action: Action, ids: string[]) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ids, body: action === "reply" ? body : undefined }),
      });
      if (!res.ok) throw Error();
      const { changed } = await res.json();
      refreshReviewCounts();
      reset(page);
      setMessage(changed === ids.length ? (action === "reply" ? "已儲存回覆" : `已更新 ${changed} 則留言`)
        : `已更新 ${changed} 則，其他留言狀態已變更，請重新確認`);
    } catch {
      setError("無法確認更新結果，請重新讀取後再試");
    } finally {
      setBusy(false);
    }
  }

  function decisions(ids: string[], batch = false) {
    return (
      <div className="ml-auto flex gap-2">
        <Button variant="gray" disabled={busy || !ids.length} onClick={() => act("rejected", ids)}>{batch ? "退回所選" : "退回"}</Button>
        <Button variant={batch ? "primary" : "soft"} disabled={busy || !ids.length}
          onClick={() => act("approved", ids)}>{batch ? "公開所選" : "公開"}</Button>
      </div>
    );
  }

  const filtered = query || kind || unanswered;
  return (
    <>
      <PageHeader title="留言管理" actions={data && <Badge tone="blue">待審 {data.pending} 則</Badge>} />
      <div className="mb-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(statuses) as Status[]).map(key => (
            <Chip key={key} selected={key === status} onToggle={() => {
              if (!busy && key !== status) { setStatus(key); setUnanswered(false); reset(); }
            }}>{statuses[key]}</Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Select label="留言類型" hideLabel value={kind} disabled={busy}
            onChange={e => { setKind(e.target.value); reset(); }}
            options={[{ value: "", label: "全部類型" }, ...Object.entries(kinds).map(([value, label]) => ({ value, label }))]} />
          {status === "approved" && <Checkbox label="只看尚未回覆" disabled={busy} checked={unanswered}
            onChange={e => { setUnanswered(e.target.checked); reset(); }} />}
        </div>
        <SearchField label="篩選題號" placeholder="篩選題號，例如 115-2_MS_050" value={query}
          maxLength={80} disabled={busy} countText={data && `共 ${data.total} 則`}
          onChange={e => { setQuery(e.target.value); reset(); }}
          onClear={() => { if (!busy) { setQuery(""); reset(); } }} />
      </div>
      {message && <p role="status" className="mb-3 text-ui text-blue-ink">{message}</p>}
      {error && <p role="alert" className="mb-3 flex flex-wrap items-center gap-2 text-ui text-warning-ink">
        {error}<Button variant="gray" onClick={() => reset(page)}>重新讀取</Button>
      </p>}
      {!data && !error && <Spinner label="讀取留言中" />}
      {data && (data.items.length === 0 ? (
        <EmptyState title={filtered ? "沒有符合的留言" : `目前沒有${statuses[status]}的留言`}
          action={<Button variant="gray" onClick={() => { setQuery(""); setKind(""); setUnanswered(false); reset(); }}>{filtered ? "清除篩選" : "重新整理"}</Button>} />
      ) : (
        <>
          {status === "pending" && (
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Checkbox label={`全選本頁（已選 ${selected.length} 則）`} disabled={busy}
                checked={selected.length === data.items.length}
                onChange={e => setSelected(e.target.checked ? data.items.map(item => item.id) : [])} />
              {decisions(selected, true)}
            </div>
          )}
          <ul className="space-y-3">
            {data.items.map(item => {
              const href = chainPaperHref(item.target_id);
              return (
                <li key={item.id}>
                  <Card padding="sm" className="space-y-2">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-ink-muted">
                      {status === "pending" && <Checkbox label={<span className="sr-only">選取 {item.target_id} 留言</span>}
                        checked={selected.includes(item.id)} disabled={busy} onChange={e => setSelected(e.target.checked
                          ? [...selected, item.id] : selected.filter(id => id !== item.id))} />}
                      {href ? <LinkButton variant="plain" href={href} prefetch={false}>{item.target_id}</LinkButton> : item.target_id}
                      <Badge tone={item.kind === "erratum" ? "warning" : "neutral"}>{kinds[item.kind]}</Badge>
                      {!!item.pinned && <Badge tone="blue">站長精選</Badge>}
                      <span>{item.email_mask}</span>
                      <time className="ml-auto" dateTime={new Date(item.created_at).toISOString()}>
                        {new Date(item.created_at).toLocaleString("zh-TW", { timeZone: "Asia/Taipei", hour12: false })}
                      </time>
                    </div>
                    <p className="text-body whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">{item.body}</p>
                    {status === "pending" && <div className="flex">{decisions([item.id])}</div>}
                    {status === "flagged" && item.flags && <>
                      <p className="text-ui font-medium text-warning-ink">
                        {Object.entries(item.flags).map(([key, count]) => reasons[key as Reason] + " " + count + " 次").join("、")}
                      </p>
                      {item.reply_body && <p className="border-l-2 border-blue-mid pl-3 text-ui [overflow-wrap:anywhere]">{item.reply_body}</p>}
                      <div className="flex justify-end gap-2">
                        <Button variant="gray" disabled={busy} onClick={() => act("keep", [item.id])}>維持公開</Button>
                        <Button variant="danger" disabled={busy} onClick={() => setRemoving(item.id)}>下架</Button>
                      </div>
                    </>}
                    {status === "approved" && (editing === item.id ? (
                      <>
                        <Textarea label="站長回覆" value={body} maxLength={2000} disabled={busy} onChange={e => setBody(e.target.value)} />
                        <div className="flex justify-end gap-2">
                          <Button variant="plain" disabled={busy} onClick={() => setEditing("")}>取消</Button>
                          <Button variant="primary" disabled={busy || !body.trim()} onClick={() => act("reply", [item.id])}>儲存回覆</Button>
                        </div>
                      </>
                    ) : (
                      <>
                        {item.reply_body && <p className="border-l-2 border-blue-mid pl-3 text-ui whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">{item.reply_body}</p>}
                        <div className="flex flex-wrap items-center gap-2">
                          <Button variant="danger" disabled={busy} onClick={() => setRemoving(item.id)}>下架</Button>
                          <Button className="ml-auto" variant="gray" disabled={busy}
                            onClick={() => act(item.pinned ? "unpin" : "pin", [item.id])}>{item.pinned ? "取消置頂" : "置頂"}</Button>
                          <Button variant="soft" disabled={busy} onClick={() => { setEditing(item.id); setBody(item.reply_body ?? ""); }}>
                            {item.reply_body ? "改回覆" : "寫回覆"}
                          </Button>
                        </div>
                      </>
                    ))}
                  </Card>
                </li>
              );
            })}
          </ul>
          {data.total > PAGE_SIZE && <div className="mt-4 flex items-center justify-between gap-2 text-ui">
            <Button variant="gray" disabled={busy || !page} onClick={() => reset(page - 1)}>上一頁</Button>
            第 {page + 1} 頁，共 {Math.ceil(data.total / PAGE_SIZE)} 頁
            <Button variant="gray" disabled={busy || (page + 1) * PAGE_SIZE >= data.total} onClick={() => reset(page + 1)}>下一頁</Button>
          </div>}
        </>
      ))}
      <Dialog open={!!removing} onClose={() => setRemoving("")} title="下架這則留言？" actions={<>
        <Button variant="plain" onClick={() => setRemoving("")}>取消</Button>
        <Button variant="danger" onClick={() => { setRemoving(""); void act("deleted", [removing]); }}>下架留言</Button>
      </>}>留言和站長回覆會從題目下方移除，無法在後台復原</Dialog>
    </>
  );
}
