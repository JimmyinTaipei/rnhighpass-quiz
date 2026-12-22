// 題庫詳解或知識頁改過之後，找出內容摘要變了的章；加 --write 會升版、重算並更新 approved.json。
// 用法：node scripts/recalc-chapter-digests.mjs [--write]（在 repo 根目錄跑，之後要 build-chapter-reading 與 check-chapter-reading）
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
const write = process.argv.includes("--write"), root = process.cwd();
const { catalogue, compile } = await import(join(root, "scripts/lib/chapter-sources.mjs"));
const rd = f => JSON.parse(readFileSync(f, "utf8"));
const meta = rd("public/content-data/meta.json"), cat = catalogue(root, meta), dir = join(root, "content/chapter-reading");
const ap = rd(join(dir, "approved.json")), changed = { approved: [], review: [] }, fail = [];
const pv = rd(join(dir, "preview.json"));
const calc = async (d, ch, folder) => { try { return (await compile(d, ch, folder, cat)).manifest.sourceDigest; } catch (e) { const m = /需重審 ([0-9a-f]{64})/.exec(e.message); if (m) return m[1]; throw e; } };
for (const s of readdirSync(dir, { withFileTypes: true }).filter(e => e.isDirectory()))
  for (const n of readdirSync(join(dir, s.name)).filter(n => n.endsWith(".json"))) {
    const folder = join(dir, s.name), file = join(folder, n), d = rd(file), id = n.slice(0, -5), ch = meta.chapters.find(c => String(c.id) === id);
    try {
      if (await calc(d, ch, folder) === d.sourceDigest) continue;
      changed[d.status].push(Number(id));
      if (!write) continue;
      d.version++; d.revision = `rev-${id}-${d.version}`; d.sourceDigest = await calc({ ...d, sourceDigest: "x" }, ch, folder);
      writeFileSync(file, JSON.stringify(d, null, 2) + "\n");
      if (ap.chapters[id]) ap.chapters[id] = { version: d.version, revision: d.revision };
      if (pv.chapters[id]) pv.chapters[id] = { version: d.version, revision: d.revision };
    } catch (e) { fail.push([id, e.message.slice(0, 200)]); }
  }
if (write) writeFileSync(join(dir, "approved.json"), JSON.stringify(ap, null, 2) + "\n");
if (write) writeFileSync(join(dir, "preview.json"), JSON.stringify(pv, null, 2) + "\n");
console.log(write ? "已寫入" : "只檢查", "已放行", changed.approved.length, changed.approved.join(","), "待審", changed.review.length, changed.review.join(","), "失敗", fail);
