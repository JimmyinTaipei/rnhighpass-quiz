import { visit } from "unist-util-visit";
import { toString } from "hast-util-to-string";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { collect, project } from "./check-chapter-reading.mjs";
import { buildQuestionToSections } from "./chapter-section-map.mjs";
import { compile } from "./lib/chapter-sources.mjs";

const read = path => readFileSync(path, "utf8");
const unique = values => [...new Set(values)];
const refs = line => unique(Array.from(line.matchAll(/(?:\/learn\/|\[)([\w-]+#[\w-]+)[\])]/g), m => m[1]));
const folder = id => ({ "05_基護": "fundamentals", "06_行政": "admin" })[id] ?? id;
const byOrder = (a, b) => a.order_index - b.order_index;

// 審閱單按章名、大節名對照。逐節分析用完整 natural_key，避免不同父節同名。
export function notes(chapter, sheet, analysis) {
  const plan = new Map(), hits = new Map(), advice = new Map();
  const heading = "### " + chapter.full_title.replace("-" + chapter.chapter_no, " " + chapter.chapter_no + " ");
  const page = sheet.split(/^### /m).find(s => s.startsWith(heading.slice(4) + "　"));
  for (const line of page?.split("\n") ?? []) {
    const title = line.match(/^\| \d+　([^|]+) \|/)?.[1];
    if (title) plan.set(title, refs(line));
  }
  const block = analysis.split('<a id="ch' + chapter.id + '"></a>')[1]?.split('<a id="ch')[0];
  let parent;
  for (const line of block?.split("\n") ?? []) {
    const [, title, action, , note] = line.split("|").map(x => x.trim());
    if (["補", "連"].includes(action)) advice.set(title, { action, note, source: refs(line)[0] });
    const top = title?.match(/^\*\*\d+　(.+)\*\*$/);
    if (top) parent = top[1];
    const child = title?.match(/^↳ \d+\.\d+　(.+)$/);
    if (child) hits.set(parent + ">" + child[1], refs(line));
  }
  const strengthen = page?.match(/^補強候選　(.+)$/m)?.[1] ?? "";
  for (const entry of strengthen.split(/、(?![^（）]*）)(?![^「」]*」)/).filter(Boolean)) {
    const title = entry.replace(/^「(.+)」$/, "$1");
    advice.set(title, { ...advice.get(title), action: "補" });
  }
  return { plan, hits, advice };
}

export function skeleton(chapter, bank, index, mapping, { plan, hits, advice }, slots = new Map()) {
  const { topics } = bank;
  const sections = [], gaps = [], first = new Map();
  const rank = [...plan.keys()];
  const roots = topics.filter(t => t.parent_topic_id === null).sort(byOrder);
  const position = t => rank.includes(t.natural_key) ? rank.indexOf(t.natural_key) : Infinity;
  for (const title of rank) assert(roots.some(t => t.natural_key === title), "審閱單大節失效 " + title);
  const usable = ref => {
    const s = index.sections[ref];
    return s && !["questions", "summary", "exam-points"].includes(s.id) && !s.path.includes("綜合考題");
  };
  const pages = Object.values(index.articles).filter(a =>
    a.chapters?.some(k => k.startsWith(chapter.full_title + " > ")));
  const byPage = new Map(pages.map(a => [a.slug, []]));
  for (const [key, s] of Object.entries(index.sections)) {
    if (byPage.has(s.slug) && usable(key)) byPage.get(s.slug).push(key);
  }
  function add(t, order, top, children) {
    const key = "t-" + t.id;
    const title = t.heading_text;
    const nk = t.natural_key;
    const path = chapter.full_title + " > " + nk.replace(">", " > ");
    const parentPath = chapter.full_title + " > " + top.natural_key;
    const linked = pages.filter(a => a.chapters.includes(path) || a.chapters.includes(parentPath));
    const direct = linked.flatMap(a => byPage.get(a.slug).filter(k => index.sections[k].title === title));
    const main = plan.get(top.natural_key) ?? [];
    const hint = advice.get(title) ?? advice.get(nk.split(">").at(-1));
    const { main: own, cross } = bank.counts.get(t.id);
    const scores = new Map();
    for (const id of [...own, ...cross]) {
      for (const k of slots.get(id) ?? []) scores.set(k, (scores.get(k) ?? 0) + 1);
    }
    const candidates = unique([...(hits.get(nk) ?? []),
      ...(mapping[path] ?? []).map(s => s.slug + "#" + s.anchor),
      ...[...scores.keys()].sort((a,b) => scores.get(b) - scores.get(a))]).filter(usable);
    const match = candidates.find(k => main.includes(k)) ?? direct[0] ??
      candidates.find(k => linked.some(a => a.slug === index.sections[k].slug) ||
        main.some(ref => ref.split("#")[0] === index.sections[k].slug));
    const practice = top.natural_key === "綜合題型" || title === "綜合題型";
    const sources = practice || hint?.action === "補" ? [] :
      t === top && main.length ? main : [hint?.source ?? match].filter(Boolean);
    const items = sources.map((source, i) => {
      assert(usable(source), "請核對取材錨點 " + source);
      const readingItemId = key + "-" + (i + 1);
      const sharedAt = first.get(source) ?? null;
      if (!sharedAt) first.set(source, readingItemId);
      return { readingItemId, source, includeChildren: false, prerequisites: [], sharedAt };
    });
    const coverage = practice ? "practice-only" : items.length ?
      (items.every(i => i.sharedAt) ? "shared" : "primary") :
      children.length && !hint ? "primary" : "pending";
    if (coverage === "pending") {
      const slug = linked[0]?.slug;
      const target = [hint?.source, match, ...main, ...candidates,
        ...(byPage.get(slug) ?? [])].find(usable);
      gaps.push({ nk, count: own.length + "＋" + cross.length,
        target: target ?? "建議新頁「" + top.heading_text + "」／" + title,
        note: hint?.note ?? "未配對，先查同義詞與跨科原段，再決定是否補寫" });
    }
    sections.push({ key, parent: t === top ? null : "t-" + top.id, order, natural_key: nk,
      title, coverage, items, practiceIds: [], extensions: [] });
  }
  roots.sort((a,b) => position(a) - position(b)).forEach((top, i) => {
    const children = topics.filter(t => t.parent_topic_id === top.id).sort(byOrder);
    add(top, i + 1, top, children);
    children.forEach((t,j) => add(t, j + 1, top, []));
  });
  const data = { schemaVersion: 1, subject: chapter.subject_id, chapterId: chapter.id,
    version: 1, revision: "rev-" + chapter.id + "-1", status: "draft", sections };
  return { data, gaps };
}

function independent(q) {
  const text = [q.stem, q.option_a, q.option_b, q.option_c, q.option_d].join("|").replace(/\s/g, "");
  const figure = /如圖|下圖|附圖|圖示|圖中|上圖|圖所示|圖[一二三四五1-9]|見圖|圖表如下|!\[/;
  const previous = /承上|承前|續上|續前|前一?題|上一?題|\(#\d+-\d+_/;
  const context = /(?:^|[|])(?:根據|依據|依|同)?(?:上述|前述|以上|上列|前一)(?:個案|情境|案例|病人|資料|病例)/;
  return !q.images?.length && !figure.test(text) && !previous.test(text) && !context.test(text);
}

// 只列實際表列的行首，方便編輯回到原段驗明。命中詞不等於答案依據。
function tableRows(section) {
  const rows = [];
  visit(section.content, "element", node => {
    if (node.tagName !== "tr" || !node.children.some(n => n.tagName === "td")) return;
    const cell = node.children.find(n => ["td", "th"].includes(n.tagName));
    rows.push(toString(cell).trim());
  });
  return rows;
}

export function inspectReading(sections, bank, resolve, practice = false) {
  const items = sections.flatMap(s => s.items.filter(i => !i.sharedAt));
  const direct = new Map(items.map(i => [i.source, i]));
  const warnings = [], candidates = [];
  const expanded = new Map();
  function walk(source, section, owner) {
    if (owner.includeChildren || source === owner.source) expanded.get(owner.source).push([source, section]);
    if (source !== owner.source && direct.has(source)) {
      warnings.push(owner.readingItemId + " " + owner.source + " includeChildren=" + owner.includeChildren +
        (owner.includeChildren ? " 子樹重疊 " : " 開啟後子樹將重疊 ") + direct.get(source).readingItemId + " " + source);
    }
    for (const child of section.children) {
      if (!["questions", "exam-points"].includes(child.id))
        walk(source.split("#")[0] + "#" + child.id, child, owner);
    }
  }
  for (const item of items) {
    expanded.set(item.source, []);
    walk(item.source, resolve(item.source).section, item);
  }
  if (!practice) return { warnings, candidates };

  const tables = new Map([...expanded].map(([key, parts]) => [key,
    parts.flatMap(([source, section]) => tableRows(section).map(label => ({ source, label })))
  ]));
  const questions = new Map(bank.questions.map(q => [q.id, q]));
  const selected = new Set(sections.flatMap(s => s.practiceIds));
  const byKey = new Map(bank.topics.map(t => [t.natural_key, t]));
  // 子節先取，避免父節包含子節題號而重列。
  for (const s of [...sections].sort((a,b) => Number(!a.parent) - Number(!b.parent))) {
    const counts = bank.counts.get(byKey.get(s.natural_key).id);
    if (s.coverage === "practice-only") continue;
    const refs = unique([...s.items, ...(sections.find(p => p.key === s.parent)?.items ?? [])].map(i => i.source));
    for (const id of [...counts.main, ...counts.cross]) {
      const q = questions.get(id);
      if (selected.has(id) || !independent(q)) continue;
      selected.add(id);
      const keywords = q.key_point || q.explanation_text?.split("\n")[0] || q.correct_reason || "";
      const reason = keywords + (q.correct_reason ?? "");
      const rows = [];
      for (const ref of refs) {
        for (const { source, label } of tables.get(ref) ?? []) {
          const terms = label.split(/[、（）()/／，：\s]+/).filter(t => t.length >= 2);
          if (terms.some(t => reason.includes(t))) rows.push(source + " › " + label);
        }
      }
      candidates.push({ nk: s.natural_key, id, keywords, rows: unique(rows) });
    }
  }
  return { warnings, candidates };
}

export function saveDraft(dir, data) {
  mkdirSync(dir, { recursive: true });
  const path = join(dir, data.chapterId + ".json");
  if (existsSync(path)) {
    const old = JSON.parse(read(path));
    const before = new Map(old.sections.map(s => [s.natural_key, s]));
    const changed = data.sections.filter(s => JSON.stringify(before.get(s.natural_key)) !== JSON.stringify(s));
    console.log(data.chapterId, "保留原稿，與骨架不同的節", changed.map(s => s.natural_key).join("、") || "無");
    return;
  }
  writeFileSync(path, JSON.stringify(data, null, 2) + "\n", { flag: "wx" });
  console.log(data.chapterId, "新增骨架");
}

export function run(subject, sheetPath, dry = false, { report = false, practice = false } = {}) {
  const { meta, catalog, warnings } = collect(project);
  const chapters = meta.chapters.filter(c => c.subject_id === subject).sort(byOrder);
  assert(chapters.length, "請指定 meta.json 的 subject_id，例如 06_行政");
  assert(!warnings.length, warnings.join("\n"));
  const index = JSON.parse(read(join(project, "src/data/knowledge/index.json")));
  const map = JSON.parse(read(join(project, "src/data/knowledge/chapter-section-map.json")));
  const slots = buildQuestionToSections(
    JSON.parse(read(join(project, "src/data/knowledge/question-slots.json"))),
    JSON.parse(read(join(project, "src/data/knowledge/question-map.json"))), index);
  const analysis = read(join(project, "docs/specs/章節閱讀-分析-astra-2026-12-19.md"));
  const defaultSheet = join(project, "../工作文件", subject === "10_精神" ? "精神-13章審閱單-2026-12-20.md" : "基護與行政-26章定案審閱單-2026-12-20.md");
  const sheet = sheetPath ? read(sheetPath) : existsSync(defaultSheet) ? read(defaultSheet) : "";
  const dir = join(project, "content/chapter-reading", folder(subject));
  const rows = [], drafts = [];
  let total = 0;
  for (const chapter of chapters) {
    const info = notes(chapter, sheet, analysis);
    const bank = catalog.bank(chapter);
    const { data, gaps } = skeleton(chapter, bank, index, map, info, slots);
    const file = join(dir, chapter.id + ".json");
    const current = existsSync(file) ? JSON.parse(read(file)).sections : data.sections;
    const pending = current.filter(s => s.coverage === "pending");
    const open = pending.map(s => {
      const t = bank.topics.find(v => v.natural_key === s.natural_key);
      const count = bank.counts.get(t.id);
      return gaps.find(g => g.nk === s.natural_key) ?? {
        nk: s.natural_key, count: count.main.length + "＋" + count.cross.length,
        target: s.items[0]?.source ?? data.sections.find(v => v.natural_key === s.natural_key).items[0]?.source ?? t.heading_text,
        note: "現稿待補，核對候選原段"
      };
    });
    compile(data, chapter, dir, catalog);
    const review = inspectReading(current, bank, catalog.resolve, practice);
    for (const message of review.warnings) console.warn(chapter.id, message);
    for (const c of review.candidates) console.log(chapter.id, c.nk, c.id, c.keywords || "無考點", c.rows.join("、") || "表列待核");
    drafts.push(data);
    total += open.length;
    rows.push("", "## " + chapter.chapter_no + " " + chapter.title + "（" + chapter.id + "）",
      "", bank.questions.length + " 題，" + (info.plan.size ? "已套審閱單" : "無審閱單對照") + "，候選缺口 " + open.length + " 節");
    for (const g of gaps.filter(g => !open.some(o => o.nk === g.nk))) {
      const section = current.find(s => s.natural_key === g.nk);
      rows.push("", "原補強候選「" + section.title + "」現稿已排入 " +
        section.items.map(i => "`" + i.source + "`").join("、") + "，二審複核");
    }
    if (open.length) rows.push("", "| 題庫位置 | 主＋跨 | 建議查補位置 | 核對重點 |", "|---|---:|---|---|",
      ...open.map(g => "| " + g.nk + " | " + g.count + " | `" + g.target + "` | " + g.note + " |"));
  }
  const summary = subject + " 共 " + chapters.length + " 章，候選缺口 " + total + " 節";
  console.log(summary);
  if (dry && !report) return;
  if (!dry && !report) {
    for (const data of drafts) saveDraft(dir, data);
  }
  const reports = join(project, "docs/specs/reports");
  mkdirSync(reports, { recursive: true });
  writeFileSync(join(reports, "chapter-gaps-" + folder(subject) + ".md"), [
    "# " + summary, "", "自動重建，統計現稿 pending，未建章按骨架初篩。題數按本節收題，父節含子節，勿重加。零缺口仍須逐段審讀。",
    ...rows, ""].join("\n"));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const flags = new Set(["--dry-run", "--report", "--practice"]);
  const args = process.argv.slice(2).filter(a => !flags.has(a));
  assert(args.length <= 2 && !args.some(a => a.startsWith("--")),
    "用法：node scripts/chapter-skeleton.mjs 科目id [審閱單路徑] [--dry-run] [--report] [--practice]");
  run(args[0], args[1], process.argv.includes("--dry-run"), {
    report: process.argv.includes("--report"), practice: process.argv.includes("--practice")
  });
}
