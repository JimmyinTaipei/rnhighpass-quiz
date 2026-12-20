import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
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
    assert(key(s.key) && !sections.has(s.key), "節 key 無效或重複");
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
      fields(item, ["readingItemId", "source", "includeChildren", "prerequisites", "sharedAt"]);
      assert(key(item.readingItemId) && !items.has(item.readingItemId), "readingItemId 無效或重複");
      assert(source(item.source) && typeof item.includeChildren === "boolean", "來源或 includeChildren 無效");
      assert(Array.isArray(item.prerequisites) && item.prerequisites.every(source), "prerequisites 無效");
      assert(item.sharedAt === null || items.has(item.sharedAt), "sharedAt 必須指向先前項目");
      items.add(item.readingItemId);
    }
  }
  for (const s of sections.values()) {
    if (s.parent !== null) assert(sections.get(s.parent)?.parent === null, "H3 必須有 H2 父節");
  }
}

export function checkChapterReading(root = fileURLToPath(new URL("../", import.meta.url))) {
  const dir = join(root, "content/chapter-reading");
  const meta = JSON.parse(readFileSync(join(root, "public/content-data/meta.json"), "utf8"));
  const chapters = new Map(meta.chapters.map(c => [String(c.id), c]));
  const list = readJson(join(dir, "approved.json"));
  fields(list, ["schemaVersion", "chapters"]);
  assert(list.schemaVersion === 1, "清單 schemaVersion 錯誤");
  fields(list.chapters, [...chapters.keys()]);
  const required = new Set();
  const revisions = new Set();
  for (const [id, entry] of Object.entries(list.chapters)) {
    fields(entry, ["version", "revision"]);
    versionOf(entry);
    assert(!revisions.has(entry.revision), "重複 revision");
    revisions.add(entry.revision);
    required.add(join(dir, chapters.get(id).subject_id, id + ".json"));
  }

  const warnings = [];
  for (const subject of readdirSync(dir, { withFileTypes: true })) {
    if (!subject.isDirectory()) continue;
    const folder = join(dir, subject.name);
    for (const name of readdirSync(folder).filter(n => n.endsWith(".json"))) {
      const file = join(folder, name);
      const id = name.slice(0, -5);
      const chapter = chapters.get(id);
      const listed = required.delete(file);
      try {
        assert(chapter && chapter.subject_id === subject.name, "章號或科目錯誤");
        const data = readJson(file);
        manuscript(data, chapter, meta.topics);
        if (!listed) continue;
        const entry = list.chapters[id];
        const manifest = join(root, "public/chapter-reading", id, entry.revision, "manifest.json");
        function checkApproved(artifact) {
          assert(artifact.chapterId === chapter.id && artifact.status === "approved", "章號不符或未核准");
          assert(artifact.version === entry.version && artifact.revision === entry.revision, "version 或 revision 不符");
        }
        checkApproved(data);
        checkApproved(readJson(manifest));
      } catch (error) {
        const message = `${file}：${error.message}`;
        if (listed) throw new Error(message, { cause: error });
        warnings.push(message);
      }
    }
  }
  assert(!required.size, `缺稿 ${[...required].join(", ")}`);
  return { count: revisions.size, warnings };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { count, warnings } = checkChapterReading();
  for (const warning of warnings) console.warn(warning);
  console.log(`章節閱讀檢查通過，放行 ${count} 章，未列入清單警告 ${warnings.length} 筆`);
}
