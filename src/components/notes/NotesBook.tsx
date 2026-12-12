"use client";

import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { Badge, Button, Disclosure, LinkButton, SearchField, Select } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/overlays";
import { groupSubjects } from "@/lib/subject-groups";
import { chainPaperHref } from "@/lib/chain-store";
import type { Subject } from "@/lib/types";
import { downloadNotes, getNotePage } from "@/lib/notes/actions";
import { notePage, withNoteTitles, type Filter } from "@/lib/notes/collection";
import type { Usage } from "@/lib/notes/quota";
import type { Note } from "@/lib/notes/repo";
import { NoteBody, updatedAt } from "./NoteBody";
import { Quota } from "./Quota";

type Demo = {
  notes: Note[];
  sources: ReadonlyMap<string, string>;
  file: { filename: string; markdown: string };
};
type Result = ReturnType<typeof withNoteTitles>;

export function NotesBook({
  subjects,
  usage,
  initial,
  demo,
}: {
  subjects: Subject[];
  usage: Usage;
  initial: Filter;
  demo?: Demo;
}) {
  const [filter, setFilter] = useState(initial);
  const [loaded, setLoaded] = useState<{ filter: Filter; result?: Result }>();
  const [downloading, setDownloading] = useState(false);
  const toast = useToast();
  const top = useRef<HTMLDivElement>(null);
  const current = loaded?.filter === filter;
  const result = loaded?.result;
  const { text, subject } = filter;

  useEffect(() => {
    let live = true;
    async function load() {
      try {
        const response = demo
          ? { ok: true, result: withNoteTitles(notePage(demo.notes, filter), demo.sources) }
          : await getNotePage(filter);
        if (live) setLoaded({ filter, result: response.ok ? response.result : undefined });
      } catch {
        if (live) setLoaded({ filter });
      }
    }
    const timer = setTimeout(load, filter.text ? 280 : 0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [filter, demo]);

  function change(next: Partial<Filter>) {
    const updated = { ...filter, page: 1, ...next };
    setFilter(updated);
    // 私人筆記關鍵字不進網址，只記住科目與頁碼
    const url = new URL(location.href);
    if (updated.subject) url.searchParams.set("subject", updated.subject);
    else url.searchParams.delete("subject");
    if (updated.page > 1 && !updated.text) url.searchParams.set("g", String(updated.page));
    else url.searchParams.delete("g");
    history.replaceState(history.state, "", url);
    if (next.page) top.current?.scrollIntoView({ block: "start" });
  }

  async function download() {
    setDownloading(true);
    try {
      const file = demo ? { ok: true, ...demo.file } : await downloadNotes();
      if (!file.ok) throw Error();
      const url = URL.createObjectURL(new Blob([file.markdown], { type: "text/markdown;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = file.filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch {
      toast("匯出失敗，請確認登入和網路連線後再試", { tone: "error" });
    } finally {
      setDownloading(false);
    }
  }

  const pager = result && result.pages > 1 && (
    <div className="flex flex-wrap items-center justify-between gap-1 py-2">
      <Button disabled={!current || result.page <= 1} onClick={() => change({ page: result.page - 1 })}>
        上一頁
      </Button>
      <span className="text-ui text-ink-muted tabular-nums">
        第 {result.page} / {result.pages} 頁
      </span>
      <Button
        disabled={!current || result.page >= result.pages}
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
        <Button
          icon={Download}
          loading={downloading}
          variant="gray"
          onClick={download}
          disabled={!usage.count}
        >
          匯出 Markdown
        </Button>
      </div>
      <div ref={top} className="scroll-mt-20 space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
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
                    {s.name}（{result?.counts[s.id] ?? 0} 題）
                  </option>
                ))}
              </optgroup>
            ))}
            {!!result?.counts.none && <option value="none">未分類</option>}
          </Select>
          <SearchField
            className="flex-1"
            hideLabel
            label="篩選筆記"
            placeholder="篩選筆記內容"
            value={text}
            onChange={(e) => change({ text: e.target.value })}
            onClear={() => change({ text: "" })}
            countText={
              current && result
                ? "共 " + result.total + " 題，最近更新在前"
                : current
                  ? undefined
                  : "讀取筆記中…"
            }
          />
        </div>
        {current && !result ? (
          <div role="alert">
            讀不到筆記，請確認網路連線<Button onClick={() => setFilter({ ...filter })}>再試一次</Button>
          </div>
        ) : (
          result && (
            <div aria-busy={!current}>
              {pager}
              {!result.rows.length ? (
                <p className="py-6 text-ui text-ink-muted">
                  {subject || text ? (
                    <>
                      找不到符合的筆記
                      <Button variant="plain" onClick={() => change({ subject: "", text: "" })}>
                        清除篩選
                      </Button>
                    </>
                  ) : (
                    "還沒有筆記。在題目的詳解旁按「筆記」就能寫"
                  )}
                </p>
              ) : (
                <div className="divide-y divide-line border-y border-line">
                  {result.rows.map((row) => {
                    const href = chainPaperHref(row.id);
                    return (
                      <Disclosure
                        key={row.id}
                        className="py-2"
                        title={
                          <>
                            <span className="flex flex-wrap items-center gap-2">
                              {row.title}
                              <Badge>{subjects.find((s) => s.id === row.subject)?.name ?? "未分類"}</Badge>
                              <span className="text-meta font-normal text-ink-muted">
                                {row.items.length} 則
                              </span>
                            </span>
                            <span className="mt-1 line-clamp-2 whitespace-pre-line font-normal text-ink [overflow-wrap:anywhere] group-open:hidden">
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
                            <div className="space-y-1 py-3" key={n.id}>
                              {!!n.ai_generated && <Badge>AI 產生</Badge>}
                              <NoteBody body={n.body} />
                              <p className="text-meta text-ink-muted">{updatedAt(n.updated_at)}</p>
                            </div>
                          ))}
                        </div>
                        {href && (
                          <LinkButton variant="plain" href={href}>
                            看題目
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
    </div>
  );
}
