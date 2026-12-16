"use client";

// 搜尋(畫面這一側)：決定要哪些包、交給背景執行緒(search.worker.ts)下載與查詢。
// 仿後醫 postmed-qbank 的 data/search.ts：停 200 毫秒才查、只採用最新一次查詢的結果。

import { useEffect, useRef, useState } from "react";
import { searchMeta } from "./meta";
import { SEARCH_INDEX_VERSIONS } from "@/data/search-index-version";
import type { KnowledgeSearchField, QuestionRow, QuestionSearchField, TableSearchField } from "./match";
import type { PackRef, SearchQuery, SearchResponse, SearchResults } from "./protocol";


function packSource(file: string) {
  const version = SEARCH_INDEX_VERSIONS[file];
  return { url: `/search-data/${file}?v=${version ?? "0"}`, revalidate: !version };
}

/** 選了科目：只要該科題目與比較表；全部科目：再加各科題目與知識庫 */
export function packsFor(subject: string): PackRef[] {
  const shared: PackRef[] = [
    { name: "tables", kind: "tables", ...packSource("tables.json") },
  ];
  const subjects = searchMeta.subjects.filter(([id]) => !subject || id === subject);
  const questions = subjects.map(([id, , file]): PackRef => ({ name: `q:${id}`, kind: "questions", subject: id, ...packSource(file) }));
  if (subject) return [...questions, ...shared];
  // 知識庫包最大(約 1.6 MB 壓縮後)，放最後，題目先出來
  return [...shared, ...questions, { name: "knowledge", kind: "knowledge", url: "/knowledge-data/search.json", revalidate: true }];
}

let worker: Worker | null = null;
const listeners = new Set<(m: SearchResponse) => void>();
function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL("./search.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<SearchResponse>) => listeners.forEach((l) => l(e.data));
  }
  return worker;
}

let seq = 0;

export interface SearchParamsInput {
  q: string;
  subject: string;
  chapter: number | null;
  from: number | null;
  to: number | null;
  knowledgeType: string | null;
  questionFields: QuestionSearchField[];
  knowledgeFields: KnowledgeSearchField[];
  tableFields: TableSearchField[];
  limits: SearchQuery["limits"];
}

export interface LocalSearchState {
  results: SearchResults | null;
  /** 這次查詢的關鍵字(結果對應的) */
  q: string;
  loading: { done: number; total: number } | null;
  complete: boolean;
  error: string | null;
  ms: number;
}

/** 輸入停 200 毫秒才查(篩選改變立刻查)；中文輸入法選字中由畫面那一側先擋住，不會傳進來 */
export function useLocalSearch(input: SearchParamsInput): LocalSearchState {
  const [state, setState] = useState<LocalSearchState>({ results: null, q: "", loading: null, complete: false, error: null, ms: 0 });
  const latest = useRef(0);
  const lastQ = useRef<string | null>(null);
  const key = JSON.stringify(input);

  useEffect(() => {
    const listener = (m: SearchResponse) => {
      if (m.type === "question" || m.seq !== latest.current) return;
      if (m.type === "error") setState((s) => ({ ...s, error: m.message }));
      else setState((s) => ({ ...s, results: m.results, q: lastQ.current ?? "", complete: m.complete, loading: m.complete ? null : m.loaded, ms: m.ms }));
    };
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }, []);

  useEffect(() => {
    const q = input.q.trim();
    if (!q) {
      latest.current = ++seq;
      lastQ.current = null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 清空關鍵字時立刻清掉舊結果
      setState({ results: null, q: "", loading: null, complete: false, error: null, ms: 0 });
      return;
    }
    const typingOnly = lastQ.current !== null && lastQ.current !== q;
    const send = () => {
      const id = ++seq;
      latest.current = id;
      lastQ.current = q;
      setState((s) => ({ ...s, error: null }));
      const chapters = input.subject ? Object.entries(searchMeta.chapters).filter(([, c]) => c[0] === input.subject).map(([id]) => Number(id)) : undefined;
      getWorker().postMessage({ type: "query", seq: id, ...input, q, packs: packsFor(input.subject), subjectChapters: chapters } satisfies SearchQuery);
    };
    if (!typingOnly) { send(); return; }
    const timer = setTimeout(send, 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return state;
}

/** 展開題目時向背景執行緒拿整題(包裡已有題幹、選項、答案與詳解，不用再查資料庫) */
export function fetchQuestionRow(id: string): Promise<QuestionRow | null> {
  return new Promise((resolve) => {
    const listener = (m: SearchResponse) => {
      if (m.type !== "question" || m.id !== id) return;
      listeners.delete(listener);
      resolve(m.row);
    };
    listeners.add(listener);
    getWorker().postMessage({ type: "question", id });
  });
}
