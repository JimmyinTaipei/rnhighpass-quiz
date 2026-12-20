import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { collect, folders, project } from "./check-chapter-reading.mjs";

export function approveChapters(subject, { root = project, dryRun = false } = {}) {
  // 以題庫為母表，不能因整章漏稿而誤放行。collect 同時重算待審稿凍結摘要。
  const { meta, artifacts, approved, warnings } = collect(root);
  const ids = meta.chapters.filter(c => c.subject_id === subject).map(c => String(c.id));
  assert(ids.length, "找不到科目 " + subject);
  const dir = join(root, "content/chapter-reading");
  const reviewedAt = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Taipei" }).format(new Date());
  const changes = new Map();
  for (const id of ids) {
    const path = join(dir, folders[subject] ?? subject, id + ".json");
    const data = JSON.parse(readFileSync(path, "utf8"));
    assert.equal(data.status, "review", id + " 不是 review");
    assert(!data.sections.some(s => s.coverage === "pending"), id + " 仍有 pending");
    const artifact = artifacts.get(id);
    assert(artifact && artifact.manifest.sourceDigest === data.sourceDigest,
      id + " 未通過編譯或摘要不符 " + warnings.join("\n"));
    changes.set(path, { ...data, status: "approved", reviewedBy: "章節審核者", reviewedAt });
    approved[id] = { version: data.version, revision: data.revision };
  }
  changes.set(join(dir, "approved.json"), { schemaVersion: 1, chapters: approved });
  if (!dryRun) {
    // 全科通過才寫，清單最後寫。寫檔失敗時還原已動過的檔案。
    const originals = new Map();
    try {
      for (const [path, data] of changes) {
        originals.set(path, readFileSync(path));
        writeFileSync(path, JSON.stringify(data, null, 2) + "\n");
      }
    } catch (error) {
      for (const [path, bytes] of originals) writeFileSync(path, bytes);
      throw error;
    }
  }
  return ids;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const subjects = args.filter(arg => arg !== "--dry-run");
  assert(subjects.length === 1 && !subjects[0].startsWith("-"), "用法：node scripts/approve-chapters.mjs <subject_id> [--dry-run]");
  const ids = approveChapters(subjects[0], { dryRun });
  console.log(dryRun ? "試跑，未寫檔" : "已放行", subjects[0], ids.length + " 章", ids.join(", "));
}
