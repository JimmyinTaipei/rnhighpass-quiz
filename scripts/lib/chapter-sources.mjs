import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { visit } from "unist-util-visit";
import { toString } from "hast-util-to-string";
import { placements } from "./chapter-placement.mjs";
import baseline from "./chapter-reading-baseline.json" with { type: "json" };

export const digest = data => createHash("sha256").update(JSON.stringify(data)).digest("hex");
const flatten = sections => sections.flatMap(s => [s, ...flatten(s.children)]);
const slugKey = /^[\w-]+$/;
const allowedTags = new Set("p strong em b i del code pre ul ol li sub sup br hr blockquote a span div img table caption colgroup col thead tbody tfoot tr th td k-link k-callout k-figure k-embed k-questions".split(" "));

export function catalogue(root, meta) {
  const read = file => JSON.parse(readFileSync(join(root, file), "utf8"));
  const outline = read("src/data/knowledge/chapter-outline.json").chapters;
  const cross = read("src/data/cross-placement.json");
  const tables = read("public/knowledge-data/table-index.json");
  const pdf = new Map(read("public/content-data/tables.json").tables.map(t => [t.id, t]));
  const pairs = new Map();
  for (const [id, pair] of Object.entries(read("src/data/table-pairs.json"))) {
    assert(tables[pair.kb] && pdf.has(id) && !pairs.has(pair.kb), "表格配對失效 " + id);
    pairs.set(pair.kb, { id, ...pair });
  }
  const articles = new Map();
  function resolve(key) {
    const [slug, anchor, ...rest] = key.split("#");
    assert(slugKey.test(slug) && !rest.length && (!key.includes("#") || anchor), "非法來源 " + key);
    if (!articles.has(slug)) {
      const a = read("public/knowledge-data/articles/" + slug + ".json");
      assert.equal(a.slug, slug);
      const all = flatten(a.sections);
      const sections = new Map(all.map(s => [s.id, s]));
      assert.equal(sections.size, all.length, slug + " 原段 id 重複");
      articles.set(slug, { a, sections });
    }
    const { a, sections } = articles.get(slug);
    const section = sections.get(anchor);
    assert(!anchor || section, "舊錨點或來源失效 " + key);
    return { article: a, section };
  }
  function bank(chapter) {
    const topics = meta.topics.filter(t => t.chapter_id === chapter.id);
    const data = read("public/content-data/chapters/" + chapter.id + ".json");
    const counts = placements(chapter, topics, data, cross[chapter.full_title] ?? {});
    const questions = [...data.questions, ...data.cross_questions];
    const o = outline.find(c => c.fullTitle === chapter.full_title);
    assert(o && o.subjectId === chapter.subject_id && o.count === questions.length, "大綱章科或題數不符");
    const keys = o.topics.flatMap(t => [t.title, ...t.children.map(c => t.title + ">" + c.title)]);
    assert.deepEqual(keys.sort(), topics.map(t => t.natural_key).sort(), "大綱缺節 " + chapter.id);
    return { topics, counts, questions };
  }
  return { root, resolve, tables, pairs, pdf, bank };
}

// 12-20 審閱單的固定樣本，與編排目錄分離，未選入章節的引用也要能解析。
export function auditBaseline(meta, catalog) {
  const ids = new Set();
  for (const [id, main, cross] of baseline.counts) {
    const { counts, questions } = catalog.bank(meta.chapters.find(c => c.id === id));
    assert.equal(questions.filter(q => q.primary_chapter_id === id).length, main, "主章 " + id);
    assert.equal(questions.length, main + cross, "跨章 " + id);
    if (id === 390) {
      assert.equal(counts.get(7297).main.length, 18);
      assert.equal(counts.get(7297).cross.length, 3);
      assert.deepEqual(counts.get(7302).cross, ["105-1_FA_011"]);
    }
    for (const q of questions) ids.add(q.id);
  }
  assert.equal(ids.size, 2182);
  for (const ref of baseline.refs) catalog.resolve(ref);
  for (const anchor of ["wbc", "anemia", "platelets"]) catalog.resolve("complete-blood-count#" + anchor);
  for (const [id, anchor, pdf] of baseline.tables) {
    const t = catalog.tables[id];
    assert(t?.articleSlug === "complete-blood-count" && t.id === id && t.sectionId === anchor, id);
    assert.equal(catalog.pairs.get(id)?.id ?? null, pdf, id);
    let found = 0;
    visit(catalog.resolve(t.articleSlug + "#" + anchor).section.content, "element", n => {
      if (n.properties["data-table-id"] === id) found++;
    });
    assert.equal(found, 1, id);
  }
}

export function compile(data, chapter, folder, catalog) {
  const { topics, counts, questions } = catalog.bank(chapter);
  const { chapterId, subject, version, revision, status } = data;
  const sections = [];
  const anchors = Object.create(null);
  const groups = {};
  const dependencies = new Map();
  const rendered = new Map();
  const firstTable = new Map();
  const practice = new Set();
  const dom = new Set();
  const refs = [];
  const localIds = new Map();
  const prefix = "cr-" + chapterId + "-";
  function unique(id) {
    assert(!dom.has(id), "重複 DOM id " + id);
    dom.add(id);
    return id;
  }
  function reference(key) {
    const result = catalog.resolve(key);
    dependencies.set(key, digest(result.section ?? result.article.title));
    return result;
  }
  // 章首 Markdown 的 {{來源|行首}} 只選取原摘要條目，不另存其內容。
  function markdown(path) {
    if (!path) return [];
    const file = join(folder, path);
    assert.equal(realpathSync(file), file, "Markdown 不允許符號連結");
    const md = readFileSync(file, "utf8");
    dependencies.set("md:" + path, digest(md));
    assert(md.trim() && !/[<>]/.test(md), "Markdown 不允許 HTML 或空稿");
    return md.trim().split(/\r?\n/).filter(Boolean).map(line => {
      const match = /^- \{\{([\w-]+#summary)\|([^{}|]+)\}\}$/.exec(line);
      if (!match) {
        assert(!/[{}]/.test(line), "摘要引用無效");
        return { source: path, text: line.replace(/^- /, "") };
      }
      const [, source, start] = match;
      const list = reference(source).section.content.children.find(n => n.tagName === "ul");
      const items = list?.children.filter(n => n.tagName === "li" && toString(n).startsWith(start));
      assert(items?.length === 1, "摘要無法唯一定位 " + start);
      return { source, text: toString(items[0]) };
    });
  }
  const intro = markdown(data.intro);
  const stack = new Set();
  function expand(source, item, children, group, nested = false) {
    const { article, section } = reference(source);
    assert(section && section.id !== "questions" && !stack.has(source), "非法或循環引用 " + source);
    if (anchors[source]) return { source, back: anchors[source].id, title: section.title };
    stack.add(source);
    const id = unique(prefix + item + "--" + section.id);
    anchors[source] = { id, item, group };
    const content = structuredClone(section.content);
    const local = prefix + item + "--";
    localIds.set(source, id);
    const embeds = [];
    function clean(node) {
      if (node.type === "text") return true;
      assert(node.type === "element" && allowedTags.has(node.tagName), "不允許 HTML " + node.tagName);
      const p = node.properties;
      if (node.tagName === "k-questions") return false;
      for (const key of Object.keys(p)) assert(!/^(on|style|srcdoc|dangerously)/i.test(key), "非法 HTML 屬性");
      if (p.id) {
        const original = article.slug + "#" + p.id;
        assert(!localIds.has(original), "原篇重複 id " + original);
        p.id = unique(local + p.id);
        localIds.set(original, p.id);
      }
      if (p.href?.startsWith("#")) refs.push({ p, key: "href", slug: article.slug, ids: [p.href.slice(1)] });
      for (const key of ["headers", "ariaLabelledBy", "ariaDescribedBy", "ariaControls", "aria-labelledby", "aria-describedby", "aria-controls"]) {
        if (p[key]) refs.push({ p, key, slug: article.slug, ids: Array.isArray(p[key]) ? p[key] : p[key].split(/\s+/) });
      }
      if (p.href) {
        assert(/^(https?:\/\/|\/(?!\/)|#|mailto:)/.test(p.href), "非法連結 " + p.href);
        if (p.href.startsWith("/learn/")) reference(p.href.slice(7));
      }
      if (p.src) {
        assert(/^\/[\w./-]+$/.test(p.src) && !p.src.includes(".."), "非法圖片");
        dependencies.set(p.src, digest(readFileSync(join(catalog.root, "public", p.src))));
      }
      if (node.tagName === "k-link") reference(p.target);
      if (node.tagName === "k-embed") {
        if (!p.target.includes("#")) {
          reference(p.target);
          node.tagName = "k-link";
          node.children = [{ type: "text", value: reference(p.target).article.title }];
        } else {
          const sub = item + "-embed-" + digest(p.target).slice(0, 10);
          p.index = embeds.length;
          embeds.push(expand(p.target, sub, true, group));
        }
      }
      if (node.tagName === "table") {
        const table = p["data-table-id"];
        const t = catalog.tables[table];
        assert(t && t.id === table && t.articleSlug === article.slug && t.sectionId === section.id, "表格 id 不符 " + table);
        assert(!firstTable.has(table), "重複表格 " + table);
        firstTable.set(table, id);
        const pair = catalog.pairs.get(table);
        dependencies.set(table, digest([t, pair, catalog.pdf.get(pair?.id), node]));
      }
      node.children = node.children.filter(clean);
      return true;
    }
    content.children = content.children.filter(clean);
    const parts = children ? section.children.filter(c => c.id !== "questions" && c.id !== "exam-points")
      .map(c => expand(article.slug + "#" + c.id, item, true, group, true)) : [];
    stack.delete(source);
    return { source, item, id, title: section.title, articleTitle: article.title, content, embeds, parts, nested };
  }
  const ordered = parent => data.sections.filter(s => s.parent === parent).sort((a,b) => a.order-b.order);
  const seenTopics = new Set();
  for (const top of ordered(null)) {
    const group = groups[top.key] = [];
    for (const s of [top, ...ordered(top.key)]) {
      const topic = topics.find(t => t.natural_key === s.natural_key);
      assert(topic && !seenTopics.has(topic.id), "重複或無效 natural_key " + s.natural_key);
      seenTopics.add(topic.id);
      assert.equal(topic.parent_topic_id, sections.find(v => v.key === s.parent)?.topicId ?? null, "父節不符 " + s.key);
      const { main, cross } = counts.get(topic.id);
      for (const q of s.practiceIds) {
        assert((main.includes(q) || cross.includes(q)) && !practice.has(q), "精選題不屬本節或重複 " + q);
        const question = questions.find(v => v.id === q);
        assert(!question.images?.length && !/如圖|下圖/.test(question.stem), "精選依賴圖片 " + q);
        practice.add(q);
      }
      assert(s.coverage !== "primary" || s.items.length || ordered(s.key).length, "主讀缺來源 " + s.key);
      assert(s.coverage !== "shared" || (s.items.length && s.items.every(i => i.sharedAt)), "共讀缺引用");
      const id = unique(prefix + "section-" + s.key);
      sections.push({ key: s.key, parent: s.parent, group: top.key, id, topicId: topic.id, title: s.title,
        main, cross, practiceIds: s.practiceIds });
      const blocks = [];
      for (const i of s.items) {
        const { readingItemId: item, source, sharedAt } = i;
        const wrapper = unique(prefix + item);
        const previous = rendered.get(sharedAt);
        if (sharedAt) {
          assert(previous?.source === source && previous.content && !i.prerequisites.length, "共讀來源不符 " + sharedAt);
          let back = previous.id;
          if (i.row) {
            const rows = [];
            visit(previous.content, "element", n => {
              if (n.tagName === "tr" && toString(n).startsWith(i.row)) rows.push(n);
            });
            assert(rows.length === 1 && !rows[0].properties.id, "表列無法唯一定位 " + i.row);
            back = unique(prefix + sharedAt + "--row-" + s.key);
            rows[0].properties.id = back;
          }
          blocks.push({ wrapper, source, back, title: i.row ?? previous.title });
          continue;
        }
        assert(!i.row, "表列必須共讀");
        for (const ref of i.prerequisites) blocks.push(expand(ref, item + "-pre-" + digest(ref).slice(0,10), false, top.key));
        const block = expand(source, item, i.includeChildren, top.key);
        rendered.set(item, block);
        blocks.push({ ...block, wrapper });
      }
      const extensions = s.extensions.map(source => ({ source, title: reference(source).section.title }));
      group.push({ key: s.key, transition: markdown(s.transition), blocks, extensions });
    }
  }
  assert.equal(seenTopics.size, topics.length, "漏節，含零題節");
  for (const { p, key, slug, ids } of refs) {
    const targets = ids.map(id => localIds.get(slug + "#" + id));
    if (key === "href") {
      if (!targets[0]) reference(slug + p.href);
      p.href = targets[0] ? "#" + targets[0] : "/learn/" + slug + p.href;
    } else {
      assert(targets.every(Boolean), "失效的 DOM 關聯 " + slug + " " + ids);
      p[key] = targets.join(" ");
    }
  }
  for (const q of questions) dependencies.set(q.id, digest(q));
  const input = { ...data };
  for (const k of ["status", "reviewedAt", "reviewedBy", "sourceDigest"]) delete input[k];
  const hashes = Object.fromEntries(dependencies);
  const sourceDigest = digest([input, hashes, sections, groups, intro]);
  if (status !== "draft") assert.equal(data.sourceDigest, sourceDigest, "來源差異，需重審 " + sourceDigest);
  const stamp = { chapterId, version, revision, sourceDigest };
  const manifest = { ...stamp, subject, status, intro, sections, anchors, tables: Object.fromEntries(firstTable) };
  const chunks = Object.fromEntries(Object.entries(groups).map(([key, rows]) => [key, { ...stamp, key, rows }]));
  // 獨立於 manifest 與摘要，沿用編譯器已驗證的章內唯一錨點。
  const byKey = new Map(sections.map(s => [s.key, s]));
  const links = data.sections.filter(s => s.coverage === "primary" || s.coverage === "shared")
    .map(({ natural_key, key }) => {
      const { id, title } = byKey.get(key);
      return { natural_key, key, id, title };
    });
  return { manifest, chunks, hashes, links };
}
