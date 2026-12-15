import { Fragment } from "react";
import { HorizontalScrollHint } from "@/components/ui/HorizontalScrollHint";
import { formatSubjectCodes } from "@/lib/subject-groups";
import type { ComparisonTable } from "@/lib/types";

const EMPHASIS_RE = /\*\*([^*]+)\*\*|\*([^*\s](?:[^*]*[^*\s])?)\*/g;
const LINE_BREAK_RE = /<br\s*\/?>|\r?\n/gi;

/**
 * 解析比較表儲存格與標題中的簡易 Markdown（**粗體**）與換行（<br> / \n）。
 * 以純 React 節點輸出，不使用 dangerouslySetInnerHTML。
 */
function renderFormattedCell(text: string): React.ReactNode {
  const lines = text.split(LINE_BREAK_RE);
  return lines.map((line, li) => {
    const parts: React.ReactNode[] = [];
    let last = 0;
    for (const m of line.matchAll(EMPHASIS_RE)) {
      const start = m.index ?? 0;
      if (start > last) parts.push(line.slice(last, start));
      parts.push(
        m[2] ? <em key={start}>{m[2]}</em> : <strong key={start} className="font-semibold">
          {m[1]}
        </strong>,
      );
      last = start + m[0].length;
    }
    if (last < line.length) parts.push(line.slice(last));
    return (
      <Fragment key={li}>
        {li > 0 && <br />}
        {parts}
      </Fragment>
    );
  });
}

/**
 * 比較表的純渲染元件。modal 與 /tables/[tableId] 共用同一份，
 * 確保兩處排版一致。
 */
export function ComparisonTableView({
  table,
  showReason = true,
}: {
  table: ComparisonTable;
  showReason?: boolean;
}) {
  return (
    <div>
      {showReason && table.reason && (
        <p className="mb-3 rounded-btn border-l-4 border-l-subj-accent bg-subj-light/50 p-3 text-ui leading-relaxed text-ink-strong">
          {renderFormattedCell(formatSubjectCodes(table.reason))}
        </p>
      )}
      {/* 比較表通常有 5~6 欄中文，手機一定放不下 → 水平捲動而不是硬擠 */}
      <HorizontalScrollHint
        ariaLabel={`${table.title}，可左右捲動`}
        scrollClassName="rounded-card border border-line"
      >
        <table data-note-grid={table.id} className="w-full [&_:is(th,td)]:min-w-32 print:[&_:is(th,td)]:min-w-0 min-w-[720px] border-collapse text-left text-sm print:min-w-0 print:text-xs">
          <thead>
            <tr className="bg-subj-light">
              {table.headers.map((h, i) => (
                <th
                  key={i}
                  className={`border-b border-line px-4 py-2 font-bold text-subj-ink ${i === 0 ? "whitespace-nowrap" : ""}`}
                >
                  {renderFormattedCell(h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, ri) => (
              <tr key={ri} className="break-inside-avoid bg-card align-top">
                {row.map((cell, ci) => (
                  <td
                    key={ci}
                    className={`border-b border-line px-4 py-2 leading-relaxed ${
                      ci === 0 ? "font-medium whitespace-nowrap text-ink-strong" : "text-ink"
                    }`}
                  >
                    {renderFormattedCell(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </HorizontalScrollHint>
    </div>
  );
}
