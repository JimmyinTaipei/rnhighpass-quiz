"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ListCard, ListRow, SectionTitle, Spinner } from "@/components/ui/primitives";
import { chainPaperHref } from "@/lib/chain-store";
import { getReplyNotices, readReply } from "@/lib/comments/actions";
import type { ReplyNotice } from "@/lib/comments/config";
import { noteQuestionTitle, sourceFromId } from "@/lib/question-label";

export function ReplyNotices({ owner }: { owner: string }) {
  const router = useRouter();
  const [notices, setNotices] = useState<ReplyNotice[] | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const result = await getReplyNotices(owner);
        if (!result.ok) throw Error();
        if (!cancelled) setNotices(result.items);
      } catch {
        if (!cancelled) setError(true);
      }
    }, 0);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [owner, revision]);

  async function open(item: ReplyNotice) {
    if (busy) return;
    setBusy(true);
    try {
      const href = chainPaperHref(item.target_id);
      if (!href || !(await readReply(item.id, item.reply_at, owner)).ok) throw Error();
      setNotices(rows => rows?.filter(row => row.id !== item.id) ?? null);
      router.push(href);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  if (error) return <p role="alert" className="mb-4 text-ui text-warning-ink">
    無法讀取回覆，請確認登入狀態後再試
    <Button variant="plain" onClick={() => { setError(false); setNotices(null); setRevision(n => n + 1); }}>重新讀取</Button>
  </p>;
  if (!notices) return <Spinner label="讀取回覆中" />;
  if (!notices.length) return null;
  return (
    <section className="mb-6" aria-busy={busy}>
      <SectionTitle>你的留言有 {notices.length} 則新回覆</SectionTitle>
      <ListCard label="留言新回覆">
        {notices.map(item => <ListRow key={item.id} title={noteQuestionTitle(item.target_id, sourceFromId(item.target_id))}
          meta={<span className="line-clamp-2 [overflow-wrap:anywhere]">{item.summary}</span>}
          onClick={() => open(item)} />)}
      </ListCard>
    </section>
  );
}
