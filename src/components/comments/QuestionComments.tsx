"use client";

import { useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";
import { Badge, Button, Checkbox, Chip, Disclosure, Select, Spinner, Textarea } from "@/components/ui/primitives";
import { Segmented } from "@/components/ui/controls";
import { Dialog, useToast } from "@/components/ui/overlays";
import { ReportButton } from "@/components/report/ReportButton";
import { refreshReviewCounts } from "@/components/admin/review-counts";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { commentError, tooFrequent } from "@/lib/comments/validation";
import { useUpdateCount } from "./CommentCounts";
import { addComment, anonymizeComment, deleteComment, flagComment, getComments, voteComment } from "@/lib/comments/actions";
import { COMMENT_LIMIT, kinds, kindLabel, subkinds, type Subkind, reasons, type Kind, type Reason, type QuestionComment } from "@/lib/comments/config";

function subscribePreference(fn: () => void) {
  window.addEventListener("storage", fn);
  window.addEventListener("comments:preference", fn);
  return () => {
    window.removeEventListener("storage", fn);
    window.removeEventListener("comments:preference", fn);
  };
}

export function QuestionComments({ target, source, user, active }: {
  source: string;
  target: string; user: string | null; active: boolean;
}) {
  const toast = useToast();
  const updateCount = useUpdateCount();
  const viewer = useViewer();
  const name = user && user === viewer.userId ? viewer.displayName : null;
  const preference = "comments:anonymous:" + user;
  // 其他分頁變更偏好時，不能將已經開始寫的匿名草稿改成實名。
  const [draftAnonymous, setDraftAnonymous] = useState<boolean | null>(null);
  const preferred = useSyncExternalStore(subscribePreference, () => {
    try { return !name || localStorage.getItem(preference) !== "false"; } catch { return true; }
  }, () => true);
  const anonymous = !name || (draftAnonymous ?? preferred);
  const [banned, setBanned] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown(0), Math.max(0, cooldown - Date.now()));
    return () => clearTimeout(timer);
  }, [cooldown]);
  const [items, setItems] = useState<QuestionComment[] | null>(null);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState("");
  const [kind, setKind] = useState<Kind>("supplement");
  const [subkind, setSubkind] = useState<Subkind | null>(null);
  const [reporting, setReporting] = useState("");
  const [reason, setReason] = useState<Reason>("incorrect");
  const load = useEffectEvent(() => refresh());
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [active, target, user]);

  async function refresh(action?: "add" | "anonymous" | "delete" | "vote" | "flag", item?: QuestionComment) {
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
        const result = action === "add" ? await addComment(target, body, user, kind, subkind, anonymous)
          : action === "anonymous" && item ? await anonymizeComment(item.id, user)
          : action === "delete" ? await deleteComment(removing, user)
          : action === "flag" ? await flagComment(reporting, reason, user)
          : item && await voteComment(item.id, !item.voted, user);
        if (!result?.ok) {
          if (result?.reason === "目前無法留言") setBanned(true);
          setError(result?.reason ?? "找不到留言，請重新讀取");
          return;
        }
        if (action === "add") {
          setBody("");
          setDraftAnonymous(null);
          setKind("supplement");
          setSubkind(null);
          setMessage("pending" in result && result.pending ? "已送出，待站長確認" : "已發布");
        }
        if (action === "anonymous") setMessage("已改為匿名");
        if (action === "delete") setMessage("已刪除留言");
        if (action === "flag") setMessage("已送出檢舉，站長會查看這則留言");
        if (action === "add" || action === "delete" || action === "flag") refreshReviewCounts();
        writing = false;
      }
      const result = await getComments(target, user);
      if (result.ok) {
        setItems(result.items);
        setBanned(result.banned);
        setCooldown(result.retryIn ? Date.now() + result.retryIn : 0);
        updateCount?.(target, result.items.filter(item => item.status === "approved").length);
      } else setError(result.reason);
    } catch {
      setError(writing ? "無法確認操作結果，請重新讀取留言" : "讀不到留言，請確認網路後再試");
    } finally {
      setBusy(false);
    }
  }

  const length = Array.from(body).length;
  const hint = body && (commentError(body) || (cooldown ? tooFrequent : ""));
  return (
    <div className="pt-2">
      <Disclosure title="留言規範">
        <ul className="list-disc space-y-1 pl-4 text-ui text-ink">
          <li>只討論這題內容：補充、口訣、疑問</li>
          <li>不放廣告、外部連結、個人資料</li>
          <li>不人身攻擊</li>
          <li>題目或答案有錯，請用回報</li>
        </ul>
      </Disclosure>
      {busy && <p className="flex items-center gap-2 text-ui text-ink-muted" role="status"><Spinner />更新留言中…</p>}
      {items && (
        <ul className="divide-y divide-line">
          {items.map(item => (
            <li key={item.id} className="space-y-2 py-3">
              <div className="flex flex-wrap items-center gap-2 text-meta text-ink-muted">
                <span className="text-ui font-semibold text-ink-strong [overflow-wrap:anywhere]">{item.author}{item.mine && "（我）"}</span>
                <Badge tone="neutral">{kindLabel(item)}</Badge>
                {!!item.pinned && <Badge tone="blue">站長精選</Badge>}
                <time dateTime={new Date(item.created_at).toISOString()}>
                  {new Date(item.created_at).toLocaleDateString("zh-TW", { timeZone: "Asia/Taipei" })}
                </time>
                {item.status !== "approved" && <Badge tone="neutral">待站長確認</Badge>}
                {item.mine && item.named && <Button variant="plain" disabled={busy}
                  onClick={() => refresh("anonymous", item)}>改為匿名</Button>}
                {!!item.mine && <Button variant="plain" className="ml-auto text-incorrect-ink" disabled={busy}
                  onClick={() => setRemoving(item.id)}>刪除</Button>}
              </div>
              <p className="text-body whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">{item.body}</p>
              <p className="text-meta text-ink-muted">同學補充，未經查核</p>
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
      <ReportButton questionId={target} targetLabel={source} title="回報題目問題" trigger="發現題目或答案有錯？請用回報" />
      {user ? banned ? <p className="text-ui text-ink-muted">目前無法留言</p> : items && (
        <div className="mt-2 space-y-3">
          <Segmented label="留言類型" value={kind} onChange={value => { if (!busy) { setKind(value as Kind); setSubkind(null); } }}
            options={Object.entries(kinds).map(([value, label]) => ({ value, label }))} />
          {kind === "supplement" && <div className="flex flex-wrap items-center gap-2">
            <span className="text-meta text-ink-muted">分類（選填）</span>
            {(Object.keys(subkinds) as Subkind[]).map(key =>
              <Chip key={key} selected={subkind === key} onToggle={() => {
                if (!busy) setSubkind(key === subkind ? null : key);
              }}>{subkinds[key]}</Chip>)}
          </div>}
          <Textarea label="留言內容" hideLabel placeholder="補充口訣、相關考點，或提出疑問" rows={3} error={hint || undefined}
            value={body} disabled={busy} onChange={e => {
              setDraftAnonymous(e.target.value ? anonymous : null);
              setBody(Array.from(e.target.value).slice(0, COMMENT_LIMIT).join(""));
            }} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Checkbox label="匿名" className="min-w-0 [overflow-wrap:anywhere]" checked={anonymous} disabled={!name || busy}
              hint={!name ? "你的帳號沒有名稱，只能匿名" : !anonymous ? `將以『${name}』顯示` : undefined}
              onChange={e => {
                try {
                  localStorage.setItem(preference, String(e.target.checked));
                  setDraftAnonymous(body ? e.target.checked : null);
                  window.dispatchEvent(new Event("comments:preference"));
                } catch { toast("無法儲存偏好，請允許瀏覽器儲存資料"); }
              }} />
            <span className="ml-auto text-meta text-ink-muted tabular-nums">{length} / {COMMENT_LIMIT} 字</span>
            <Button variant="soft" disabled={busy || !body.trim() || !!hint} onClick={() => refresh("add")}>送出留言</Button>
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
