import { noteSourceKey, type NoteType } from "./sources";
import { notePreview, plainNote } from "./format";
import type { Note } from "./repo";

export type Filter = { source?: NoteType | ""; text: string; subject: string; page: number };
export const pageSize = 20;
export function freeTitle(note: Note) {
  return note.title || Array.from(notePreview(note.body).split("\n")[0]).slice(0, 30).join("");
}

export function byPriority(a: Note, b: Note) {
  return (b.pinned ?? 0) - (a.pinned ?? 0) || b.updated_at - a.updated_at;
}

export function groupNotes(notes: Note[]) {
  const groups = new Map<string, Note[]>();
  for (const note of notes) {
    const key = noteSourceKey(note.target_type, note.target_type === "free" ? note.id : note.target_id);
    const group = groups.get(key);
    if (group) group.push(note);
    else groups.set(key, [note]);
  }
  return Array.from(groups, ([key, items]) => {
    const latest = items.reduce((a, b) => byPriority(a, b) <= 0 ? a : b);
    items.sort(byPriority);
    return { key, id: latest.target_id, type: latest.target_type, subject: latest.subject ?? "none", latest, items };
  }).sort((a, b) => byPriority(a.latest, b.latest) || a.key.localeCompare(b.key));
}

// 傳入資料依建立時間排序。搜尋以來源與目標為單位，預覽優先顯示命中的那一則。
export function notePage(notes: Note[], filter: Filter, locateId?: string) {
  const query = filter.text.trim().toLowerCase();
  const counts: Record<string, number> = {};
  const sourceCounts = { question: 0, kb: 0, table: 0, free: 0 };
  const hits = groupNotes(notes).flatMap((group) => {
    sourceCounts[group.type]++;
    if (filter.source && filter.source !== group.type) return [];
    const match = query
      ? group.items.find((note) => note.title?.toLowerCase().includes(query) || plainNote(note.body).toLowerCase().includes(query))
      : group.latest;
    if (!match) return [];
    counts[group.subject] = (counts[group.subject] ?? 0) + 1;
    if (filter.subject && group.subject !== filter.subject) return [];
    return [{ ...group, previewBg: match.bg_color, previewAI: !!match.ai_generated, preview: notePreview(match.body) }];
  });
  const pages = Math.max(1, Math.ceil(hits.length / pageSize));
  const page = Math.max(1, Math.min(pages, Math.floor(filter.page) || 1));
  const rows = hits
    .slice((page - 1) * pageSize, page * pageSize)
    .map(({ id, key, type, subject, latest, items, previewBg, previewAI, preview }) => ({
      id, key, type,
      subject,
      updated: latest.updated_at,
      items,
      previewBg,
      previewAI,
      preview,
    }));
  const index = locateId ? hits.findIndex(group => group.items.some(n => n.id === locateId)) : -1;
  const locatedPage = index < 0 ? undefined : Math.floor(index / pageSize) + 1;
  return { page, pages, total: hits.length, counts, sourceCounts, rows, locatedPage };
}

// 只回傳標題，不把靜態題幹帶進收藏本清單
export type NoteOrigin = { title: string; href: string | null; stem?: string };

export function withNoteTitles(
  page: ReturnType<typeof notePage>,
  origins: ReadonlyMap<string, NoteOrigin>,
) {
  return {
    ...page,
    rows: page.rows.map((row) => {
      const origin = origins.get(row.key);
      return { ...row, title: row.type === "free" ? freeTitle(row.items[0]) : origin?.title ?? row.id, href: origin?.href ?? null };
    }),
  };
}

// 收藏本每列含同一目標的所有筆記，可在本機重算摘要、搜尋命中和排序。
// 科目小計涵蓋未載入的其他頁，只有整組移除或換科目才調整。
export function updateNotePage(
  page: ReturnType<typeof withNoteTitles>,
  filter: Filter,
  row: typeof page.rows[number],
  items: Note[],
) {
  const counts = { ...page.counts };
  const sourceCounts = { ...page.sourceCounts };
  if (!items.length) sourceCounts[row.type]--;
  const next = notePage(items, { ...filter, page: 1 });
  if (!next.counts[row.subject]) {
    counts[row.subject]--;
    for (const subject of Object.keys(next.counts)) counts[subject] = (counts[subject] ?? 0) + 1;
  }
  const rows = page.rows.filter((other) => other.key !== row.key);
  if (next.rows.length) rows.push({ ...row, ...next.rows[0], title: row.type === "free" ? freeTitle(items[0]) : row.title });
  rows.sort((a, b) => byPriority(a.items[0], b.items[0]) || a.key.localeCompare(b.key));
  const total = page.total + rows.length - page.rows.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return { rows, counts, sourceCounts, total, pages, locatedPage: undefined, page: Math.min(page.page, pages) };
}
