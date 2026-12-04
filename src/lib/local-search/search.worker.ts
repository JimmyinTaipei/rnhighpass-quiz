// 搜尋的背景執行緒(仿後醫 postmed-qbank 的 search.worker.ts)。
// 下載搜尋包(public/search-data/、public/knowledge-data/search.json)、建正規化文字，查詢時逐筆比對，不卡畫面。
// 全部約 1.5 萬筆、十幾 MB 文字，逐筆 includes 在手機上約幾十毫秒，不需要倒排索引。

/// <reference lib="webworker" />
import { parseQuestionRef } from "../question-ref";
import {
  compareQuestionHits, knowledgeDoc, matchKnowledge, matchQuestion, matchTitled, norm, queryTerms, questionDoc,
  type KnowledgeDoc, type KnowledgeEntry, type NoteRow, type QuestionDoc, type QuestionRow, type TableRow,
} from "./match";
import { tablePairKey } from "../table-pairs";
import type { KnowledgeGroup, PackRef, SearchQuery, SearchResponse, SearchRequest, SearchResults, NoteHit, QuestionHit, TableHit, PackName } from "./protocol";

const scope = self as unknown as DedicatedWorkerGlobalScope;

type Pack =
  | { kind: "questions"; subject: string; docs: QuestionDoc[]; byId: Map<string, QuestionRow> }
  | { kind: "knowledge"; docs: KnowledgeDoc[]; articles: Map<string, KnowledgeEntry> }
  | { kind: "notes"; docs: { row: NoteRow; title: string; body: string }[] }
  | { kind: "tables"; docs: { row: TableRow; title: string; body: string; raw: string }[] };

const packs = new Map<PackName, Pack>();
const loading = new Map<PackName, Promise<void>>();
let latestSeq = 0;

async function fetchJson<T>(ref: PackRef): Promise<T> {
  // 有版本雜湊的包用一般快取；知識庫包沒有雜湊，每次跟伺服器確認(沒改過只回 304)
  const res = await fetch(ref.url, { cache: ref.revalidate ? "no-cache" : "default" });
  if (!res.ok) throw new Error(`搜尋資料下載失敗(${res.status})`);
  return res.json() as Promise<T>;
}

function build(ref: PackRef, data: unknown): Pack {
  if (ref.kind === "questions") {
    const rows = data as QuestionRow[];
    return { kind: "questions", subject: ref.subject!, docs: rows.map(questionDoc), byId: new Map(rows.map((r) => [r[0], r])) };
  }
  if (ref.kind === "knowledge") {
    const entries = data as KnowledgeEntry[];
    return { kind: "knowledge", docs: entries.map(knowledgeDoc), articles: new Map(entries.filter((e) => !e.k.includes("#")).map((e) => [e.k, e])) };
  }
  if (ref.kind === "notes") {
    return { kind: "notes", docs: (data as NoteRow[]).map((row) => ({ row, title: norm(row[1]), body: norm(row[4]) })) };
  }
  return {
    kind: "tables",
    docs: (data as TableRow[]).map((row) => {
      const raw = [row[4], row[5], row[6]].filter(Boolean).join("\n");
      return { row, title: norm(row[1]), body: norm(raw), raw };
    }),
  };
}

function ensure(ref: PackRef): Promise<void> {
  if (packs.has(ref.name)) return Promise.resolve();
  let p = loading.get(ref.name);
  if (!p) {
    p = fetchJson<unknown>(ref).then((data) => { packs.set(ref.name, build(ref, data)); }).finally(() => loading.delete(ref.name));
    loading.set(ref.name, p);
  }
  return p;
}

function run(q: SearchQuery): SearchResults {
  const pendingKinds = [...new Set(q.packs.filter((p) => !packs.has(p.name)).map((p) => p.kind))];
  // 知識庫表格算在「表格」
  if (pendingKinds.includes("knowledge") && !pendingKinds.includes("tables")) pendingKinds.push("tables");
  const terms = queryTerms(q.q);
  const ref = parseQuestionRef(q.q);
  const refId = ref?.kind === "id" ? ref.id : null;
  const refPrefix = ref?.kind === "paper" ? ref.prefix : null;
  const bySubject: Record<string, number> = {};
  const bump = (subject: string) => { bySubject[subject] = (bySubject[subject] ?? 0) + 1; };
  const inChapter = (chapterId: number) => q.chapter == null || chapterId === q.chapter;
  const inSubject = (subject: string) => !q.subject || subject === q.subject;

  // 題目
  const questions: (QuestionHit & { rank: number })[] = [];
  for (const [, pack] of packs) {
    if (pack.kind !== "questions") continue;
    for (const doc of pack.docs) {
      const row = doc.row;
      if ((q.from != null && row[3] < q.from) || (q.to != null && row[3] > q.to)) continue;
      const hit = matchQuestion(doc, terms, refId, refPrefix);
      if (!hit) continue;
      bump(pack.subject);
      if (!inSubject(pack.subject) || !inChapter(row[2])) continue;
      questions.push({ id: row[0], source: row[1], chapterId: row[2], sitting: row[3], subject: pack.subject, where: hit.where, option: hit.option, snippet: hit.snippet, rank: { 題號: 0, 題幹: 1, 選項: 2, 詳解: 3 }[hit.where] });
    }
  }
  questions.sort(compareQuestionHits);

  // 章節筆記
  const notes: (NoteHit & { rank: number })[] = [];
  const notesPack = packs.get("notes");
  if (notesPack?.kind === "notes" && !ref) {
    for (const doc of notesPack.docs) {
      const hit = matchTitled(doc.title, doc.body, doc.row[4], terms);
      if (!hit) continue;
      const [id, title, chapterId, subject] = doc.row;
      bump(subject);
      if (!inSubject(subject) || !inChapter(chapterId)) continue;
      notes.push({ id, title, chapterId, subject, where: hit.where, snippet: hit.snippet, rank: hit.rank });
    }
  }
  notes.sort((a, b) => a.rank - b.rank || a.title.localeCompare(b.title, "zh-Hant"));

  // 表格：比較表＋知識庫表格(知識庫表格不屬於任何科目，選了科目就不列)
  const tables: (TableHit & { rank: number })[] = [];
  const tablesPack = packs.get("tables");
  if (tablesPack?.kind === "tables" && !ref) {
    for (const doc of tablesPack.docs) {
      const hit = matchTitled(doc.title, doc.body, doc.raw, terms);
      if (!hit) continue;
      const [id, title, subject, chapterIds] = doc.row;
      bump(subject);
      if (q.subject && subject !== q.subject && !chapterIds.some((c) => q.subjectChapters?.includes(c))) continue;
      if (q.chapter != null && !chapterIds.includes(q.chapter)) continue;
      tables.push({ id, title, kind: "comparison", subject, where: hit.where, snippet: hit.snippet, rank: hit.rank });
    }
  }

  // 知識庫：一篇一列，列出命中最好的段落，其餘段落收合
  const knowledge: KnowledgeGroup[] = [];
  const kPack = packs.get("knowledge");
  if (kPack?.kind === "knowledge" && !ref && !q.subject && q.chapter == null) {
    const groups = new Map<string, KnowledgeGroup & { rank: number }>();
    for (const doc of kPack.docs) {
      const hit = matchKnowledge(doc, terms);
      if (!hit) continue;
      const e = doc.entry;
      if (e.tableId) {
        tables.push({ id: e.tableId, title: doc.ownTitle, kind: "knowledge", article: e.s, where: hit.rank <= 4 ? "標題" : "內容", snippet: hit.snippet, rank: hit.rank <= 4 ? 0 : 1 });
        continue;
      }
      if (q.knowledgeType && e.c !== q.knowledgeType) continue;
      const slug = e.k.split("#")[0];
      const article = kPack.articles.get(slug);
      let group = groups.get(slug);
      if (!group) {
        group = { slug, title: article?.t ?? e.s, category: article?.c ?? e.c, domain: article?.d ?? e.d, rank: hit.rank, count: 0, sections: [] };
        groups.set(slug, group);
      }
      group.count += 1;
      group.rank = Math.min(group.rank, hit.rank);
      if (doc.isArticle) group.articleHit = { where: hit.where, snippet: hit.snippet };
      else {
        const path = e.s.split(" › ").slice(1);
        group.sections.push({ key: e.k, title: e.t, number: e.n, path, where: hit.where, snippet: hit.snippet, rank: hit.rank });
      }
    }
    for (const group of groups.values()) {
      group.sections.sort((a, b) => a.rank - b.rank);
      knowledge.push(group);
    }
    knowledge.sort((a, b) => (a as KnowledgeGroup & { rank: number }).rank - (b as KnowledgeGroup & { rank: number }).rank || b.count - a.count || a.title.localeCompare(b.title, "zh-Hant"));
  }
  // 已合併的一對(C2)只列一次：兩張都命中時留知識庫表格(連到網頁表格頁)
  const kbHits = new Set(tables.filter((t) => t.kind === "knowledge").map((t) => t.id));
  for (let i = tables.length - 1; i >= 0; i--) {
    const t = tables[i];
    if (t.kind === "comparison" && kbHits.has(tablePairKey(t.id))) tables.splice(i, 1);
  }
  tables.sort((a, b) => a.rank - b.rank || a.title.localeCompare(b.title, "zh-Hant"));

  // 題目包還沒下載的科目不給數字(只有筆記、表格的數字會誤導)
  const loadedSubjects = new Set([...packs.values()].flatMap((p) => (p.kind === "questions" ? [p.subject] : [])));
  for (const subject of Object.keys(bySubject)) if (!loadedSubjects.has(subject)) delete bySubject[subject];
  for (const subject of loadedSubjects) bySubject[subject] ??= 0;

  return {
    knowledge: { total: knowledge.length, sections: knowledge.reduce((n, g) => n + g.count, 0), items: knowledge.slice(0, q.limits.knowledge) },
    questions: { total: questions.length, items: questions.slice(0, q.limits.questions) },
    notes: { total: notes.length, items: notes.slice(0, q.limits.notes) },
    tables: { total: tables.length, items: tables.slice(0, q.limits.tables) },
    bySubject,
    isRef: !!ref,
    pending: pendingKinds,
  };
}

function reply(message: SearchResponse) {
  scope.postMessage(message);
}

async function query(q: SearchQuery) {
  latestSeq = q.seq;
  const pending = q.packs.filter((p) => !packs.has(p.name));
  const total = q.packs.length;
  const send = (complete: boolean) => {
    if (q.seq !== latestSeq) return;
    const t = performance.now();
    const results = terms(q) ? run(q) : null;
    reply({ type: "result", seq: q.seq, complete, loaded: { done: total - pending.filter((p) => !packs.has(p.name)).length, total }, results, ms: Math.round(performance.now() - t) });
  };
  if (!pending.length) return send(true);
  send(false);
  const failures: string[] = [];
  await Promise.all(pending.map((p) => ensure(p).then(() => send(false), (e: Error) => { failures.push(e.message); })));
  if (failures.length && q.seq === latestSeq) reply({ type: "error", seq: q.seq, message: failures[0] });
  send(true);
}

const terms = (q: SearchQuery) => queryTerms(q.q).length > 0;

scope.onmessage = (e: MessageEvent<SearchRequest>) => {
  const m = e.data;
  if (m.type === "query") void query(m);
  else if (m.type === "question") {
    let row: QuestionRow | null = null;
    for (const pack of packs.values()) if (pack.kind === "questions") row = pack.byId.get(m.id) ?? row;
    reply({ type: "question", id: m.id, row });
  }
};
