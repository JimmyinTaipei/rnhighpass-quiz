import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { collect, project } from "./check-chapter-reading.mjs";

function write(file, value) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, typeof value === "string" ? value : JSON.stringify(value) + "\n");
}

export function build(root = project) {
  const { approved, preview, artifacts, warnings } = collect(root);
  const publicDir = join(root, "public/chapter-reading");
  const privateDir = join(root, "src/lib/chapter-reading/generated");
  const report = join(root, ".review/chapter-reading");
  const previous = join(report, "sources.json");
  const before = existsSync(previous) ? JSON.parse(readFileSync(previous, "utf8")) : {};
  const sources = {};
  const reverse = Object.create(null);
  const index = { schemaVersion: 1, chapters: {} };
  const loaders = [];
  const sectionLinks = {};
  for (const [id, { manifest, hashes }] of artifacts) {
    const { version, revision, sourceDigest } = manifest;
    const old = before[id];
    if (old && (version < old.version || (version === old.version) !== (revision === old.revision))) {
      const message = id + " 版次倒退或重用 revision";
      if (approved[id]) throw new Error(message);
      warnings.push(message);
      delete preview[id];
      continue;
    }
    if (approved[id] || preview[id]) sectionLinks[id] = artifacts.get(id).links;
    sources[id] = { version, revision, sourceDigest, hashes };
    for (const key of Object.keys(hashes)) (reverse[key] ??= []).push({ chapterId: Number(id), version, revision });
    if (approved[id]) index.chapters[id] = { version, revision, sourceDigest };
  }
  const changed = {};
  for (const id of new Set([...Object.keys(before), ...Object.keys(sources)])) {
    const a = before[id], b = sources[id];
    if (a?.sourceDigest === b?.sourceDigest) continue;
    const keys = new Set([...Object.keys(a?.hashes ?? {}), ...Object.keys(b?.hashes ?? {})]);
    changed[id] = { from: a?.sourceDigest, to: b?.sourceDigest,
      keys: [...keys].filter(k => a?.hashes[k] !== b?.hashes[k]) };
  }
  // 先完成所有放行檢查，再整棵重建，避免撤章後舊網址仍可下載。
  for (const dir of [publicDir, privateDir]) rmSync(dir, { recursive: true, force: true });
  for (const [id, { manifest, chunks }] of artifacts) {
    const files = { manifest, ...chunks };
    if (approved[id]) {
      assert.equal(manifest.status, "approved");
      for (const [key, value] of Object.entries(files))
        write(join(publicDir, id, manifest.revision, key + ".json"), value);
    }
    if (preview[id]) {
      const entries = [];
      for (const [key, value] of Object.entries(files)) {
        write(join(privateDir, id, key + ".json"), value);
        entries.push(JSON.stringify(key) + ': () => import("./' + id + '/' + key + '.json").then(m => m.default)');
      }
      loaders.push(JSON.stringify(id) + ": { " + entries.join(", ") + " }");
    }
  }
  write(join(privateDir, "index.ts"), 'import "server-only";\nexport const privateChapters: Record<string, Record<string, () => Promise<unknown>>> = {\n' + loaders.join(",\n") + '\n};\n');
  write(join(privateDir, "section-links.json"), sectionLinks);
  write(join(privateDir, "index.json"), Object.fromEntries(Object.keys(preview).map(id => [id, sources[id].sourceDigest])));
  write(join(root, "src/data/chapter-reading/index.json"), index);
  write(previous, sources);
  write(join(report, "reverse.json"), reverse);
  write(join(report, "diff.json"), changed);
  for (const w of warnings) console.warn(w);
  console.log("章節閱讀公開", Object.keys(approved).length, "預覽", loaders.length, "來源異動", Object.keys(changed), report);
  return { index, changed, warnings };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) build();
