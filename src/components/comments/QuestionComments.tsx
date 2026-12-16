"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { Badge, Button, Select, Spinner, Textarea } from "@/components/ui/primitives";
import { Segmented } from "@/components/ui/controls";
import { Dialog, useToast } from "@/components/ui/overlays";
import { addComment, deleteComment, flagComment, getComments, voteComment } from "@/lib/comments/actions";
import { COMMENT_LIMIT, kinds, reasons, type Kind, type Reason, type QuestionComment } from "@/lib/comments/config";

export function QuestionComments({ target, user, active }: {
  target: string; user: string | null; active: boolean;
}) {
  const toast = useToast();
  const [items, setItems] = useState<QuestionComment[] | null>(null);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState("");
  const [kind, setKind] = useState<Kind>("question");
  const [reporting, setReporting] = useState("");
  const [reason, setReason] = useState<Reason>("incorrect");
  const load = useEffectEvent(() => refresh());
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [active, target, user]);

  async function refresh(action?: "add" | "delete" | "vote" | "flag", item?: QuestionComment) {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    let writing = !!action;
    try {
      if (action) {
        if (!user) {
          toast(action === "vote" ? "登入後可以按「有幫助」" : "登入後可以檢舉留言");
          return;
        }
        const result = action === "add" ? await addComment(target, body, user, kind)
          : action === "delete" ? await deleteComment(removing, user)
          : action === "flag" ? await flagComment(reporting, reason, user)
          : item && await voteComment(item.id, !item.voted, user);
        if (!result?.ok) {
          setError(result?.reason ?? "找不到留言，請重新讀取");
          return;
        }
        if (action === "add") {
          setBody("");
          setKind("question");
          setMessage("已送出，審核通過後公開");
        }
        if (action === "delete") setMessage("已刪除留言");
        if (action === "flag") setMessage("已送出檢舉，站長會查看這則留言");
        writing = false;
      }
      const result = await getComments(target, user);
      if (result.ok) setItems(result.items);
      else setError(result.reason);
    } catch {
      setError(writing ? "無法確認操作結果，請重新讀取留言" : "讀不到留言，請確認網路後再試");
    } finally {
      setBusy(false);
    }
  }

  const length = Array.from(body).length;
  return (
    <div className="pt-2">
      {busy && <p className="flex items-center gap-2 text-ui text-ink-muted" role="status"><Spinner />更新留言中…</p>}
      {items && (
        <ul className="divide-y divide-line">
          {items.map(item => (
            <li key={item.id} className="space-y-2 py-3">
              <div className="flex flex-wrap items-center gap-2 text-meta text-ink-muted">
                <span className="text-ui font-semibold text-ink-strong">同學</span>
                <Badge tone="neutral">{kinds[item.kind]}</Badge>
                {!!item.pinned && <Badge tone="blue">站長精選</Badge>}
                <time dateTime={new Date(item.created_at).toISOString()}>
                  {new Date(item.created_at).toLocaleDateString("zh-TW", { timeZone: "Asia/Taipei" })}
                </time>
                {item.status !== "approved" && <Badge tone="neutral">{item.status === "pending" ? "審核中" : "未通過審核"}</Badge>}
                {!!item.mine && <Button variant="plain" className="ml-auto text-incorrect-ink" disabled={busy}
                  onClick={() => setRemoving(item.id)}>刪除</Button>}
              </div>
              <p className="text-body whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">{item.body}</p>
              {item.status === "approved" && (
                <div className="flex items-center justify-between gap-2">
                  <Button variant={item.voted ? "soft" : "gray"} aria-pressed={item.voted}
                    disabled={busy || item.mine} onClick={() => refresh("vote", item)}>有幫助 {item.votes}</Button>
                  {!item.mine && <Button variant="plain" disabled={busy || item.flagged} onClick={() => {
                    if (!user) { void refresh("flag"); return; }
                    setReporting(item.id);
                    setReason("incorrect");
                  }}>{item.flagged ? "已檢舉" : "檢舉"}</Button>}
                </div>
              )}
              {item.reply_body && (
                <div className="ml-4 border-l-2 border-blue-mid py-1 pl-3">
                  <h4 className="mb-1 text-ui font-semibold text-blue-ink">站長回覆</h4>
                  <p className="text-body whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">{item.reply_body}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {items?.length === 0 && <p className="py-2 text-ui text-ink-muted">還沒有留言，歡迎提出疑問或補充</p>}
      {message && <p role="status" className="py-2 text-ui text-blue-ink">{message}</p>}
      {error && <p role="alert" className="flex flex-wrap items-center gap-2 py-2 text-ui text-warning-ink">
        {error}<Button variant="gray" disabled={busy} onClick={() => refresh()}>重新讀取</Button>
      </p>}
      {user ? (
        <div className="mt-2 space-y-3">
          <Segmented label="留言類型" value={kind} onChange={value => { if (!busy) setKind(value as Kind); }}
            options={Object.entries(kinds).map(([value, label]) => ({ value, label }))} />
          <Textarea label="留言內容" hideLabel placeholder="提出疑問或補充，請勿填寫個資" rows={3}
            value={body} disabled={busy} onChange={e => setBody(Array.from(e.target.value).slice(0, COMMENT_LIMIT).join(""))} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-meta text-ink-muted tabular-nums">{length} / {COMMENT_LIMIT} 字</span>
            <Button variant="soft" disabled={busy || !body.trim()} onClick={() => refresh("add")}>送出留言</Button>
          </div>
        </div>
      ) : <p className="mt-2 text-ui text-blue-ink">登入後可以留言</p>}
      <Dialog open={!!removing} title="刪除這則留言？" onClose={() => setRemoving("")} actions={<>
        <Button variant="plain" onClick={() => setRemoving("")}>取消</Button>
        <Button variant="danger" onClick={() => { setRemoving(""); void refresh("delete"); }}>刪除留言</Button>
      </>}>留言與站長回覆會一併刪除，無法復原</Dialog>
      <Dialog open={!!reporting} title="檢舉留言" onClose={() => setReporting("")} actions={<>
        <Button variant="plain" onClick={() => setReporting("")}>取消</Button>
        <Button variant="primary" onClick={() => { setReporting(""); void refresh("flag"); }}>送出檢舉</Button>
      </>}>
        <Select label="檢舉原因" value={reason} onChange={e => setReason(e.target.value as Reason)}
          options={Object.entries(reasons).map(([value, label]) => ({ value, label }))} />
      </Dialog>
    </div>
  );
}
