import assert from "node:assert/strict";
import { catalogue, compile, auditBaseline } from "./lib/chapter-sources.mjs";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

function readJson(file) {
  const raw = readFileSync(file, "utf8");
  const data = JSON.parse(raw);
  // JSON.parse 會覆蓋前一個同名鍵。語法通過後，逐層比對解碼過的鍵（含 Unicode 跳脫）
  const stack = [];
  for (const [token] of raw.matchAll(/"(?:[^"\\]|\\.)*"\s*:?|[{}]/g)) {
    if (token === "{") stack.push(new Set());
    if (token === "}") stack.pop();
    if (token.endsWith(":")) {
      const key = JSON.parse(token.slice(0, -1));
      const keys = stack.at(-1);
      assert(!keys.has(key), `${file} 重複鍵 ${key}`);
      keys.add(key);
    }
  }
  return data;
}

function fields(value, allowed) {
  assert(value && typeof value === "object" && !Array.isArray(value), "必須是物件");
  for (const key of Object.keys(value)) assert(allowed.includes(key), `未知欄位 ${key}`);
}

const label = (s) => typeof s === "string" && s.trim() && !/[<>\r\n]/.test(s);
const positive = (n) => Number.isSafeInteger(n) && n > 0;
const stable = s => typeof s === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s);
const key = (s) => typeof s === "string" && /^[\p{L}\p{N}_-]+$/u.test(s);
const questionId = (s) => typeof s === "string" && /^\d+-\d+_(makeup_)?[A-Z]+_\d+$/.test(s);
const source = (s) => typeof s === "string" && s.split("#").length === 2 && s.split("#").every(key);

function versionOf(data) {
  assert(positive(data.version), "version 必須是正整數");
  assert(label(data.revision) && /^[\w.-]+$/.test(data.revision) && !/^\.+$/.test(data.revision), "revision 無效");
}

function manuscript(data, chapter, topics) {
  fields(data, ["schemaVersion", "subject", "chapterId", "version", "revision", "status",
    "intro", "sections", "reviewedBy", "reviewedAt", "sourceDigest"]);
  assert(data.schemaVersion === 1, "編排 schemaVersion 錯誤");
  assert(data.chapterId === chapter.id && data.subject === chapter.subject_id, "章科不符");
  versionOf(data);
  assert(["draft", "review", "approved"].includes(data.status), "status 無效");
  for (const name of ["reviewedBy", "reviewedAt", "sourceDigest"]) {
    if (name in data || data.status === "approved" || (name === "sourceDigest" && data.status === "review"))
      assert(label(data[name]), `${name} 缺漏或無效`);
  }
  function markdown(path) {
    if (path === undefined) return;
    assert(typeof path === "string" && path.startsWith(chapter.id + "/") &&
      path.endsWith(".md") && key(path.slice(String(chapter.id).length + 1, -3)), "非法 Markdown 路徑");
  }
  markdown(data.intro);
  assert(Array.isArray(data.sections) && data.sections.length, "sections 不可空白");
  const sections = new Map();
  const orders = new Set();
  const items = new Set();
  for (const s of data.sections) {
    fields(s, ["key", "parent", "order", "natural_key", "title", "coverage", "transition",
      "items", "practiceIds", "extensions"]);
    assert(stable(s.key) && !["constructor", "manifest"].includes(s.key) && !sections.has(s.key), "節 key 無效或重複");
    sections.set(s.key, s);
    const order = JSON.stringify([s.parent, s.order]);
    assert(positive(s.order) && !orders.has(order), "同層 order 無效或重複");
    orders.add(order);
    assert(label(s.title) && topics.some(t => t.chapter_id === chapter.id && t.natural_key === s.natural_key), "節名或 natural_key 無效");
    assert(["primary", "shared", "pending", "practice-only"].includes(s.coverage), "coverage 無效");
    assert(data.status !== "approved" || s.coverage !== "pending", "核准章仍有待補節");
    markdown(s.transition);
    assert(Array.isArray(s.practiceIds) && s.practiceIds.length <= 3 && s.practiceIds.every(questionId), "practiceIds 無效");
    assert(Array.isArray(s.extensions) && s.extensions.every(source), "extensions 無效");
    assert(Array.isArray(s.items), "items 無效");
    for (const item of s.items) {
      fields(item, ["readingItemId", "source", "includeChildren", "prerequisites", "sharedAt", "row"]);
      if ("row" in item) assert(label(item.row), "表列無效");
      assert(stable(item.readingItemId) && !items.has(item.readingItemId), "readingItemId 無效或重複");
      assert(source(item.source) && typeof item.includeChildren === "boolean", "來源或 includeChildren 無效");
      assert(Array.isArray(item.prerequisites) && item.prerequisites.every(source), "prerequisites 無效");
      assert(item.sharedAt === null || stable(item.sharedAt), "sharedAt 必須指向先前項目");
      items.add(item.readingItemId);
    }
  }
  for (const s of sections.values()) {
    for (const i of s.items) assert(!i.sharedAt || items.has(i.sharedAt), "共讀不存在");
    if (s.parent !== null) assert(sections.get(s.parent)?.parent === null, "H3 必須有 H2 父節");
  }
}

export const folders = { "05_基護": "fundamentals", "06_行政": "admin" };
export const project = fileURLToPath(new URL("../", import.meta.url));

export function collect(root, verify = false) {
  const dir = join(root, "content/chapter-reading");
  const meta = readJson(join(root, "public/content-data/meta.json"));
  const chapters = new Map(meta.chapters.map(c => [String(c.id), c]));
  function registry(name) {
    const list = readJson(join(dir, name + ".json"));
    fields(list, ["schemaVersion", "chapters"]);
    assert(list.schemaVersion === 1, "清單 schemaVersion 錯誤");
    fields(list.chapters, [...chapters.keys()]);
    const revisions = new Set();
    for (const entry of Object.values(list.chapters)) {
      fields(entry, ["version", "revision"]);
      versionOf(entry);
      assert(!revisions.has(entry.revision), "重複 revision");
      revisions.add(entry.revision);
    }
    return list.chapters;
  }
  const approved = registry("approved");
  const warnings = [];
  let preview = {};
  try {
    const entries = registry("preview");
    assert(Object.keys(entries).length <= 4, "私有預覽至多四章");
    preview = entries;
  } catch (error) { warnings.push(error.message); }
  const catalog = catalogue(root, meta);
  const artifacts = new Map();
  const revisions = new Set();
  for (const subject of readdirSync(dir, { withFileTypes: true })) {
    if (!subject.isDirectory()) continue;
    const folder = join(dir, subject.name);
    for (const name of readdirSync(folder).filter(n => n.endsWith(".json"))) {
      const file = join(folder, name);
      const id = name.slice(0, -5);
      const chapter = chapters.get(id);
      const entry = approved[id];
      try {
        assert(chapter && (folders[chapter.subject_id] ?? chapter.subject_id) === subject.name, "章號或科目錯誤");
        const data = readJson(file);
        manuscript(data, chapter, meta.topics);
        function checkApproved(artifact) {
          assert(artifact.chapterId === chapter.id && artifact.status === "approved", "章號不符或未核准");
          assert(artifact.version === entry.version && artifact.revision === entry.revision, "version 或 revision 不符");
        }
        if (entry) checkApproved(data);
        assert(!revisions.has(data.revision), "重複 revision");
        const out = compile(data, chapter, folder, catalog);
        if (verify && entry) {
          const path = join(root, "public/chapter-reading", id, entry.revision);
          const manifest = readJson(join(path, "manifest.json"));
          checkApproved(manifest);
          assert.deepEqual(manifest, JSON.parse(JSON.stringify(out.manifest)), "manifest.json 與編排不符");
          for (const [key, chunk] of Object.entries(out.chunks))
            assert.deepEqual(readJson(join(path, key + ".json")), chunk, "分段不符 " + key);
        }
        revisions.add(data.revision);
        artifacts.set(id, out);
      } catch (error) {
        const message = file + "：" + error.message;
        if (entry) throw new Error(message, { cause: error });
        warnings.push(message);
      }
    }
  }
  for (const id of Object.keys(approved)) assert(artifacts.has(id), "缺稿 " + id);
  for (const [id, entry] of Object.entries(preview)) {
    const m = artifacts.get(id)?.manifest;
    if (m?.version !== entry.version || m?.revision !== entry.revision) {
      warnings.push("預覽缺稿或版次不符 " + id);
      delete preview[id];
    }
  }
  return { approved, preview, artifacts, warnings, meta, catalog };
}

export function checkChapterReading(root = project) {
  const { approved, warnings, artifacts } = collect(root, true);
  const errors = [];
  for (const { manifest, chunks } of artifacts.values()) {
    const issues = manifest.status === "draft" ? warnings : errors;
    for (const { key, blocks } of Object.values(chunks).flatMap(chunk => chunk.rows)) {
      for (const block of blocks) {
        // 前置閱讀沒有 wrapper，共讀與已展開的來源只留下 back 回連。
        if (!block.wrapper || block.back) continue;
        if (block.content.children.length === 0 && block.parts.length === 0) {
          issues.push(`第 ${manifest.chapterId} 章 節 ${key} 來源 ${block.source} 空區塊，改 includeChildren: true 或逐一列子節`);
        }
      }
    }
  }
  if (errors.length) {
    throw new Error([...errors, ...warnings.map(w => "警告：" + w)].join("\n"));
  }
  const path = join(root, "public/chapter-reading");
  if (existsSync(path)) {
    for (const id of readdirSync(path)) {
      assert(Object.hasOwn(approved, id), "公開目錄殘留 " + id);
      assert.deepEqual(readdirSync(join(path, id)), [approved[id].revision], "舊版未清除");
      assert.deepEqual(readdirSync(join(path, id, approved[id].revision)).sort(),
        ["manifest", ...Object.keys(artifacts.get(id).chunks)].map(k => k + ".json").sort(), "殘留分段");
    }
  }
  return { count: Object.keys(approved).length, warnings };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { count, warnings } = checkChapterReading();
  if (process.argv.includes("--baseline")) {
    const meta = readJson(join(project, "public/content-data/meta.json"));
    auditBaseline(meta, catalogue(project, meta));
    console.log("12-20 核帳 26 章 1860＋543，聯集 2182 題，316 引用及 CBC 三錨七表通過");
  }
  for (const warning of warnings) console.warn(warning);
  console.log(`章節閱讀檢查通過，放行 ${count} 章，未列入清單警告 ${warnings.length} 筆`);
}
