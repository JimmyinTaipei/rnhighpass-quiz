import { noteQuestionTitle } from "../question-label";
import { plainNote } from "./format";
import type { Note } from "./repo";

export type Filter = { text: string; subject: string; page: number };
export const pageSize = 20;
export function groupNotes(notes: Note[]) {
  const groups = new Map<string, Note[]>();
  for (const note of notes) {
    const group = groups.get(note.target_id);
    if (group) group.push(note);
    else groups.set(note.target_id, [note]);
  }
  return Array.from(groups, ([id, items]) => {
    const latest = items.reduce((a, b) => (a.updated_at >= b.updated_at ? a : b));
    return { id, subject: latest.subject ?? "none", latest, items };
  }).sort((a, b) => b.latest.updated_at - a.latest.updated_at || a.id.localeCompare(b.id));
}

// 傳入資料依建立時間排序。搜尋以題為單位，預覽優先顯示命中的那一則。
export function notePage(notes: Note[], filter: Filter) {
  const query = filter.text.trim().toLowerCase();
  const counts: Record<string, number> = {};
  const hits = groupNotes(notes).flatMap((group) => {
    counts[group.subject] = (counts[group.subject] ?? 0) + 1;
    if (filter.subject && group.subject !== filter.subject) return [];
    const match = query
      ? group.items.find((note) => plainNote(note.body).toLowerCase().includes(query))
      : group.latest;
    return match ? [{ ...group, previewAI: !!match.ai_generated, preview: plainNote(match.body) }] : [];
  });
  const pages = Math.max(1, Math.ceil(hits.length / pageSize));
  const page = Math.max(1, Math.min(pages, Math.floor(filter.page) || 1));
  const rows = hits
    .slice((page - 1) * pageSize, page * pageSize)
    .map(({ id, subject, latest, items, previewAI, preview }) => ({
      id,
      subject,
      updated: latest.updated_at,
      items,
      previewAI,
      preview,
    }));
  return { page, pages, total: hits.length, counts, rows };
}

// 只回傳標題，不把靜態題幹帶進收藏本清單
export function withNoteTitles(page: ReturnType<typeof notePage>, sources: ReadonlyMap<string, string>) {
  return {
    ...page,
    rows: page.rows.map((row) => ({ ...row, title: noteQuestionTitle(row.id, sources.get(row.id)) })),
  };
}

// 收藏本每列含同題所有筆記，可在本機重算摘要、搜尋命中和排序。
// 科目小計涵蓋未載入的其他頁，只有整題移除或換科目才調整。
export function updateNotePage(
  page: ReturnType<typeof withNoteTitles>,
  filter: Filter,
  row: typeof page.rows[number],
  items: Note[],
) {
  const counts = { ...page.counts };
  const next = notePage(items, { ...filter, page: 1 });
  if (!next.counts[row.subject]) {
    counts[row.subject]--;
    for (const subject of Object.keys(next.counts)) counts[subject] = (counts[subject] ?? 0) + 1;
  }
  const rows = page.rows.filter((other) => other.id !== row.id);
  if (next.rows.length) rows.push({ ...next.rows[0], title: row.title });
  rows.sort((a, b) => b.updated - a.updated || a.id.localeCompare(b.id));
  const total = page.total + rows.length - page.rows.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return { rows, counts, total, pages, page: Math.min(page.page, pages) };
}
