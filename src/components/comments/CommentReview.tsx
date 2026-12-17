"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { refreshReviewCounts } from "@/components/admin/review-counts";
import { PageHeader } from "@/components/ui/page";
import { Tabs } from "@/components/ui/controls";
import { Badge, Button, Card, Checkbox, EmptyState, LinkButton, SearchField, Select, Spinner, Textarea, TextField } from "@/components/ui/primitives";
import { Dialog } from "@/components/ui/overlays";
import { chainPaperHref } from "@/lib/chain-store";
import { PAGE_SIZE, actions, kinds, kindLabel, reasons, statuses, subkinds, type Reason, type ReviewPage, type Status } from "@/lib/comments/config";
import { contactError } from "@/lib/comments/validation";

const endpoint = "/api/admin/comments";
type Action = "restore" | "deleted" | "reply" | "pin" | "unpin" | "ban" | "unban";
const date = (ms: number) => new Date(ms).toLocaleString("zh-TW", { timeZone: "Asia/Taipei", hour12: false });
const options = (items: Record<string, string>) => Object.entries(items).map(([value, label]) => ({ value, label }));

export function CommentReview() {
  const [status, setStatus] = useState<Status>("hidden");
  const [actionFilter, setActionFilter] = useState("");
  const [day, setDay] = useState("");
  const [kind, setKind] = useState("");
  const [subkind, setSubkind] = useState("");
  const [unanswered, setUnanswered] = useState(false);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<ReviewPage | null>(null);
  const [all, setAll] = useState<number>();
  const [deleted, setDeleted] = useState(0);
  const history = status === "history";
  const needsTotal = useEffectEvent(() => all === undefined);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState("");
  const [body, setBody] = useState("");
  const [removing, setRemoving] = useState("");
  const [ban, setBan] = useState<{ id: string; account: string } | null>(null);
  const [note, setNote] = useState("");
  const [purge, setPurge] = useState(false);
  const accounts = status === "banned";

  function reset(nextPage = 0) {
    setPage(nextPage);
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
        const params = new URLSearchParams({ status, kind, subkind, q: query.trim(), page: String(page) });
        if (status === "history") {
          params.set("action", actionFilter);
          params.set("day", day);
        }
        if (!needsTotal()) params.set("total", "0");
        if (status === "approved" && unanswered) params.set("unanswered", "1");
        const response = await fetch(`${endpoint}?${params}`, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw Error();
        const result: ReviewPage = await response.json();
        if (controller.signal.aborted) return;
        if (result.all !== undefined) setAll(result.all);
        if (result.deleted !== undefined) setDeleted(result.deleted);
        if (!result.events?.length && !result.items.length && !result.bans.length && page > 0) setPage(Math.max(0, Math.ceil(result.total / PAGE_SIZE) - 1));
        else setData(result);
      } catch {
        if (!controller.signal.aborted) setError("讀不到留言，請確認 DEV 模式與網路連線後再試");
      }
    }, query ? 250 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [status, kind, subkind, unanswered, query, page, revision, actionFilter, day]);

  async function act(action: Action, id: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id, body: action === "reply" ? body : action === "ban" ? note : undefined,
          purge: action === "ban" && purge }),
      });
      if (!res.ok) throw Error();
      const { changed } = await res.json();
      setAll(undefined);
      refreshReviewCounts();
      reset(page);
      setMessage(changed ? ({
        reply: "已儲存回覆", restore: "已恢復公開", deleted: "已刪除留言", pin: "已置頂", unpin: "已取消置頂",
        ban: purge ? "已停用並刪除該帳號全部留言" : "已停用此帳號留言", unban: "已恢復留言權",
      })[action] : "狀態已變更，請重新確認");
    } catch {
      setError("無法確認更新結果，請重新讀取後再試");
    } finally {
      setBusy(false);
    }
  }

  function clearFilters() {
    setKind("");
    setSubkind("");
    setQuery("");
    setActionFilter("");
    setDay("");
    setUnanswered(false);
    setAll(undefined);
    reset();
  }

  const filtered = !accounts && (query || (history ? day || actionFilter : kind || subkind || unanswered));
  return (
    <>
      <PageHeader title="留言管理" actions={all !== undefined && <Badge tone="blue">現有留言 {(all - deleted).toLocaleString()} 則</Badge>} />
      {all !== undefined && <p className="mb-3 text-ui text-ink-muted">
        現有留言含已公開及待處理。累計 {all.toLocaleString()} 則（含已刪除 {deleted.toLocaleString()} 則）
      </p>}
      {all !== undefined && all > 200000 && <p role="alert" className="mb-4 text-ui text-warning-ink">留言量已達 20 萬則，請檢查資料庫用量</p>}
      <Tabs label="留言狀態" idPrefix="review" className="mb-4" tabs={options(statuses)} value={status}
        onChange={next => {
          if (!busy && next !== status) { setStatus(next as Status); clearFilters(); }
        }} />
      <div role="tabpanel" aria-labelledby={"review-" + status}>
        {!accounts && <div className="mb-5 space-y-4">
          {history && <div className="flex flex-wrap items-end gap-3">
            <Select label="處理動作" value={actionFilter} disabled={busy}
              options={[{ value: "", label: "全部動作" }, ...options(actions)]}
              onChange={e => { setActionFilter(e.target.value); reset(); }} />
            <TextField type="date" label="處理日期（台灣時間）" value={day} disabled={busy}
              onChange={e => { setDay(e.target.value); reset(); }} />
            {filtered && <Button variant="gray" onClick={clearFilters}>清除篩選</Button>}
          </div>}
          {!history && <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Select label="留言類型" hideLabel value={kind} disabled={busy}
              onChange={e => { setKind(e.target.value); setSubkind(""); reset(); }}
              options={[{ value: "", label: "全部類型" }, ...options(kinds)]} />
            {kind !== "question" && <Select label="補充分類" hideLabel value={subkind} disabled={busy}
              onChange={e => { setSubkind(e.target.value); reset(); }}
              options={[{ value: "", label: "全部子分類" }, ...options(subkinds)]} />}
            {status === "approved" && <Checkbox label="只看尚未回覆" disabled={busy} checked={unanswered}
              onChange={e => { setUnanswered(e.target.checked); reset(); }} />}
          </div>}
          <SearchField label="篩選題號" placeholder="篩選題號，例如 115-2_MS_050" value={query}
            maxLength={80} disabled={busy} countText={data && `共 ${data.total} ${history ? "筆" : "則"}`}
            onChange={e => { setQuery(e.target.value); reset(); }}
            onClear={() => { if (!busy) { setQuery(""); reset(); } }} />
        </div>}
        {history && <p className="mb-3 text-ui text-ink-muted">依處理時間由新到舊排列。舊版未記錄的動作無法查詢。</p>}
        {status === "deleted" && <p className="mb-3 text-ui text-ink-muted">依發表時間由新到舊排列。刪除後原文與回覆已清除，無法復原。</p>}
        {message && <p role="status" className="mb-3 text-ui text-blue-ink">{message}</p>}
        {error && <p role="alert" className="mb-3 flex flex-wrap items-center gap-2 text-ui text-warning-ink">
          {error}<Button variant="gray" onClick={() => reset(page)}>重新讀取</Button>
        </p>}
        {!data && !error && <Spinner label="讀取留言中" />}
        {data && !data.total && <EmptyState title={filtered ? "沒有符合的留言" : accounts ? "目前沒有已停用帳號" : history ? "目前沒有處理紀錄" : `目前沒有${statuses[status]}的留言`}
          action={<Button variant="gray" onClick={clearFilters}>
            {filtered ? "清除篩選" : "重新整理"}</Button>} />}
        {data && <ul className="space-y-3">
          {data.events?.map(event => <li key={event.id}>
            <Card padding="sm" className="flex flex-wrap items-center gap-3 text-ui">
              <span className="font-semibold">{actions[event.action]}</span>
              {event.reason && <Badge tone="neutral">{event.reason === "words" ? "敏感詞" : "檢舉"}</Badge>}
              <span>{event.target_id ?? "無關聯題號"}</span>
              {event.account && <span>帳號 {event.account}</span>}
              <time className="ml-auto text-ink-muted">{date(event.happened_at)}</time>
            </Card>
          </li>)}
          {data.bans.map(item => <li key={item.id}>
            <Card padding="sm" className="flex flex-wrap items-center gap-3 text-ui">
              <span className="font-semibold">帳號 {item.account}</span>
              <span className="text-ink-muted">停用於 {date(item.created_at)}</span>
              <Button className="ml-auto" variant="soft" disabled={busy} onClick={() => act("unban", item.id)}>恢復留言權</Button>
              {item.note && <p className="w-full [overflow-wrap:anywhere]">{item.note}</p>}
            </Card>
          </li>)}
          {data.items.map(item => {
            const href = chainPaperHref(item.target_id);
            const flags = Object.entries(item.flags).map(([key, count]) => reasons[key as Reason] + " " + count + " 次");
            return <li key={item.id}>
              <Card padding="sm" className="space-y-2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-ink-muted">
                  {href ? <LinkButton variant="plain" href={href} prefetch={false}>{item.target_id}</LinkButton> : item.target_id}
                  <Badge tone="neutral">{kindLabel(item)}</Badge>
                  {!!item.pinned && <Badge tone="blue">站長精選</Badge>}
                  <span className="[overflow-wrap:anywhere]">帳號 {item.account} · 全站現有 {item.posts} 則</span>
                  <time className="ml-auto" dateTime={new Date(item.created_at).toISOString()}>{status === "deleted" && "發表於 "}{date(item.created_at)}</time>
                </div>
                {status === "deleted" ? <p className="text-ui text-ink-muted">
                  {actions[item.delete_source ?? "unknown"]} · {item.deleted_at ? date(item.deleted_at) : "刪除時間未知"}
                </p> : <>
                  <p className="text-body whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">{item.body}</p>
                  {(item.hidden_reason || !!flags.length) && <p className="text-ui font-medium text-warning-ink">
                    {item.hidden_reason === "words" ? "敏感詞" : "檢舉"}{flags.length ? " · " + flags.join("、") : ""}
                  </p>}
                  {item.nameFlagged && <p className="text-ui text-warning-ink">顯示名稱含敏感詞，恢復公開會一併顯示該名稱。</p>}
                  {editing === item.id ? <>
                    <Textarea label="站長回覆" value={body} maxLength={2000} disabled={busy} error={contactError(body) || undefined}
                      onChange={e => setBody(e.target.value)} />
                    <div className="flex justify-end gap-2">
                      <Button variant="plain" disabled={busy} onClick={() => setEditing("")}>取消</Button>
                      <Button variant="primary" disabled={busy || !body.trim() || !!contactError(body)} onClick={() => act("reply", item.id)}>儲存回覆</Button>
                    </div>
                  </> : <>
                    {item.reply_body && <p className="border-l-2 border-blue-mid pl-3 text-ui whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">{item.reply_body}</p>}
                    <div className="flex flex-wrap items-center gap-2">
                      <Button variant="plain" className="text-incorrect-ink" disabled={busy || !!item.banned} onClick={() => {
                        setBan(item); setNote(""); setPurge(false);
                      }}>{item.banned ? "已停用留言" : "停用此帳號留言"}</Button>
                      <Button variant="danger" disabled={busy} onClick={() => setRemoving(item.id)}>刪除</Button>
                      {status === "hidden" ? <Button className="ml-auto" variant="soft" disabled={busy}
                        onClick={() => act("restore", item.id)}>恢復公開</Button> : <>
                        <Button className="ml-auto" variant="gray" disabled={busy}
                          onClick={() => act(item.pinned ? "unpin" : "pin", item.id)}>{item.pinned ? "取消置頂" : "置頂"}</Button>
                        <Button variant="soft" disabled={busy} onClick={() => { setEditing(item.id); setBody(item.reply_body ?? ""); }}>
                          {item.reply_body ? "改回覆" : "寫回覆"}
                        </Button>
                      </>}
                    </div>
                  </>}
                </>}
              </Card>
            </li>;
          })}
        </ul>}
        {data && data.total > PAGE_SIZE && <div className="mt-4 flex items-center justify-between gap-2 text-ui">
          <Button variant="gray" disabled={busy || !page} onClick={() => reset(page - 1)}>上一頁</Button>
          第 {page + 1} 頁，共 {Math.ceil(data.total / PAGE_SIZE)} 頁
          <Button variant="gray" disabled={busy || (page + 1) * PAGE_SIZE >= data.total} onClick={() => reset(page + 1)}>下一頁</Button>
        </div>}
      </div>
      <Dialog open={!!removing} onClose={() => setRemoving("")} title="刪除這則留言？" actions={<>
        <Button variant="plain" onClick={() => setRemoving("")}>取消</Button>
        <Button variant="danger" onClick={() => { setRemoving(""); void act("deleted", removing); }}>刪除留言</Button>
      </>}>留言與站長回覆會一併刪除，無法復原</Dialog>
      <Dialog open={!!ban} onClose={() => setBan(null)} title={`停用帳號 ${ban?.account ?? ""} 的留言權？`} actions={<>
        <Button variant="plain" onClick={() => setBan(null)}>取消</Button>
        <Button variant="danger" disabled={!!contactError(note)} onClick={() => {
          if (ban) void act("ban", ban.id);
          setBan(null);
        }}>{purge ? "停用並刪除全部留言" : "停用留言"}</Button>
      </>}>
        <TextField label="站長備註（選填）" maxLength={200} value={note} error={contactError(note) || undefined}
          onChange={e => setNote(e.target.value)} />
        <Checkbox label="同時刪除此帳號全部留言" hint="刪除後無法復原" checked={purge} onChange={e => setPurge(e.target.checked)} />
      </Dialog>
    </>
  );
}
