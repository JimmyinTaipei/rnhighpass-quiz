#!/usr/bin/env node
// S1 題目內容靜態化：Supabase 查詢盤點與護欄（docs/specs/s1-static-content.md P0）
//
// 掃描 src/ 所有 .from("…") 與 .rpc("…") 呼叫，依表／函式分成三類：
//   1. 內容表（content）
//   2. 個人資料表／函式（user）
//   3. 管理（admin）
//
// 用法：
//   node scripts/supabase-usage-audit.mjs           輸出完整盤點清單
//   node scripts/supabase-usage-audit.mjs --strict  內容表只允許出現在白名單，否則結束碼 1

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const SRC = join(ROOT, "src");
const SOURCE_EXTS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]);

// 非 Supabase 的標準內建物件（避免把 Array.from / Buffer.from 等誤判成資料庫查詢）
const IGNORED_FROM_RECEIVERS = new Set([
  "Array",
  "Buffer",
  "Int8Array",
  "Uint8Array",
  "Uint8ClampedArray",
  "Int16Array",
  "Uint16Array",
  "Int32Array",
  "Uint32Array",
  "Float32Array",
  "Float64Array",
  "BigInt64Array",
  "BigUint64Array",
]);

/** 1. 內容表（含三個題數 view 與 0001 的舊概念索引內容表） */
const CONTENT_TABLES = new Set([
  "questions",
  "chapters",
  "topics",
  "subjects",
  "exam_groups",
  "question_tags",
  "question_chapters",
  "question_tables",
  "tables_",
  "images",
  "knowledge_cards",
  "card_bullets",
  "textbook_refs",
  "exam_papers",
  "chapter_question_counts",
  "chapter_card_counts",
  "table_chapter_counts",
  // 0001_init_schema.sql 中的舊概念索引表（網站未讀、P3 刪除）
  "concepts",
  "concept_questions",
  "concept_nodes",
]);

/** 2. 個人資料表與函式（其餘 user_* 以規則比對） */
const USER_TABLES = new Set(["error_reports"]);
const USER_RPCS = new Set(["record_answers"]);

/** 3. 管理表與函式（admin_* 函式以規則比對） */
const ADMIN_TABLES = new Set([
  "admins",
  "admin_edit_log",
  "content_edits", // P2 新增：後台待套用修改
  "sync_runs",
]);

/**
 * --strict 模式下，允許直接存取「內容表」的檔案白名單。
 * - src/lib/content/supabase-source.ts：P1 新增的 Supabase 來源層（D4 退路／D5 dev mode），P3 移除
 * - src/lib/actions.ts：僅限管理後台編輯題目與比較表的兩個 action，P2 改寫 content_edits 後移除
 */
const CONTENT_ALLOWLIST = [
  {
    file: "src/lib/content/supabase-source.ts",
    tables: null, // null 代表全部內容表皆允許
    functions: null,
    reason: "P1 內容讀取層，供 CONTENT_SOURCE=supabase 或 dev mode 使用；P3 移除",
  },
  {
    file: "src/lib/actions.ts",
    tables: new Set(["questions", "tables_"]),
    functions: new Set(["updateQuestion", "updateTable"]),
    reason: "管理後台編輯題目與比較表；P2 改寫 content_edits 後移除",
  },
];

const CATEGORIES = [
  { id: "content", title: "1. 內容表（content）" },
  { id: "user", title: "2. 個人資料表／函式（user）" },
  { id: "admin", title: "3. 管理（admin）" },
  { id: "unknown", title: "4. 未分類（unknown）" },
];

function classify(kind, name, isDynamic) {
  if (isDynamic) return "unknown";
  if (kind === "from") {
    if (CONTENT_TABLES.has(name)) return "content";
    if (name.startsWith("user_") || USER_TABLES.has(name)) return "user";
    if (ADMIN_TABLES.has(name)) return "admin";
    return "unknown";
  }
  if (kind === "rpc") {
    if (name.startsWith("admin_")) return "admin";
    if (USER_RPCS.has(name)) return "user";
    return "unknown";
  }
  return "unknown";
}

function walk(dir, out = []) {
  const entries = readdirSync(dir).sort();
  for (const name of entries) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      walk(full, out);
    } else {
      const dot = name.lastIndexOf(".");
      if (dot !== -1 && SOURCE_EXTS.has(name.slice(dot))) out.push(full);
    }
  }
  return out;
}

function scriptKindFor(filePath) {
  if (filePath.endsWith(".tsx")) return ts.ScriptKind.TSX;
  if (filePath.endsWith(".jsx")) return ts.ScriptKind.JSX;
  if (filePath.endsWith(".js") || filePath.endsWith(".mjs") || filePath.endsWith(".cjs")) {
    return ts.ScriptKind.JS;
  }
  return ts.ScriptKind.TS;
}

function getEnclosingFunctionName(node) {
  let cur = node.parent;
  while (cur) {
    if (ts.isFunctionDeclaration(cur) && cur.name) return cur.name.text;
    if (ts.isMethodDeclaration(cur) && ts.isIdentifier(cur.name)) return cur.name.text;
    if (
      (ts.isArrowFunction(cur) || ts.isFunctionExpression(cur)) &&
      cur.parent
    ) {
      if (ts.isVariableDeclaration(cur.parent) && ts.isIdentifier(cur.parent.name)) {
        return cur.parent.name.text;
      }
      // 支援 export const fn = cache(async () => { ... })
      if (
        ts.isCallExpression(cur.parent) &&
        cur.parent.parent &&
        ts.isVariableDeclaration(cur.parent.parent) &&
        ts.isIdentifier(cur.parent.parent.name)
      ) {
        return cur.parent.parent.name.text;
      }
    }
    cur = cur.parent;
  }
  return "<top-level>";
}

function fileReferencesSupabase(sourceFile) {
  let found = false;
  function visit(node) {
    if (found) return;
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const mod = node.moduleSpecifier.text;
      if (mod.includes("supabase")) {
        found = true;
        return;
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(sourceFile);
  return found;
}

function scanFile(absPath) {
  const rel = relative(ROOT, absPath).split(sep).join("/");
  const text = readFileSync(absPath, "utf8");
  if (!/\b(?:from|rpc)\s*[<(]/.test(text)) {
    return [];
  }

  const sf = ts.createSourceFile(rel, text, ts.ScriptTarget.Latest, true, scriptKindFor(rel));
  const importsSupabase = fileReferencesSupabase(sf);
  const hits = [];

  function visit(node) {
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression)
    ) {
      const method = node.expression.name.text;
      if (method === "from" || method === "rpc") {
        const receiver = node.expression.expression;
        const receiverText = receiver.getText(sf);

        if (method === "from" && ts.isIdentifier(receiver) && IGNORED_FROM_RECEIVERS.has(receiver.text)) {
          ts.forEachChild(node, visit);
          return;
        }

        const firstArg = node.arguments[0];
        if (firstArg && (ts.isStringLiteral(firstArg) || ts.isNoSubstitutionTemplateLiteral(firstArg))) {
          const name = firstArg.text;
          const pos = node.expression.name.getStart(sf);
          const { line } = sf.getLineAndCharacterOfPosition(pos);
          const fn = getEnclosingFunctionName(node);
          hits.push({
            kind: method,
            name,
            isDynamic: false,
            category: classify(method, name, false),
            file: rel,
            line: line + 1,
            fn,
          });
        } else if (
          firstArg &&
          (importsSupabase || receiverText.toLowerCase().includes("supabase"))
        ) {
          // 動態表名或函式名（例如 supabase.from(tableVar)），列入未分類以免漏網
          const pos = node.expression.name.getStart(sf);
          const { line } = sf.getLineAndCharacterOfPosition(pos);
          const fn = getEnclosingFunctionName(node);
          hits.push({
            kind: method,
            name: `<dynamic:${firstArg.getText(sf)}>`,
            isDynamic: true,
            category: "unknown",
            file: rel,
            line: line + 1,
            fn,
          });
        }
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(sf);
  return hits;
}

function findAllowlistMatch(hit) {
  for (const rule of CONTENT_ALLOWLIST) {
    if (rule.file !== hit.file) continue;
    if (rule.tables && !rule.tables.has(hit.name)) continue;
    if (rule.functions && !rule.functions.has(hit.fn)) continue;
    return rule;
  }
  return null;
}

function formatReport(hits) {
  const lines = [];
  const byCategory = Object.fromEntries(CATEGORIES.map((c) => [c.id, []]));
  for (const h of hits) byCategory[h.category].push(h);

  const uniqueFiles = new Set(hits.map((h) => h.file));
  lines.push("Supabase 查詢盤點（src/）");
  lines.push("========================");
  lines.push(
    `總計：${hits.length} 處呼叫（橫跨 ${uniqueFiles.size} 個檔案）` +
      `｜內容表 ${byCategory.content.length}｜個人資料 ${byCategory.user.length}｜管理 ${byCategory.admin.length}` +
      (byCategory.unknown.length > 0 ? `｜未分類 ${byCategory.unknown.length}` : ""),
  );

  for (const cat of CATEGORIES) {
    const items = byCategory[cat.id];
    if (cat.id === "unknown" && items.length === 0) continue;

    // 依 (name, kind) 分組並排序
    const grouped = new Map();
    for (const item of items) {
      const key = `${item.name}\0${item.kind}`;
      const list = grouped.get(key) ?? [];
      list.push(item);
      grouped.set(key, list);
    }
    const keys = [...grouped.keys()].sort();

    lines.push("");
    lines.push(`## ${cat.title} — ${keys.length} 項、${items.length} 處`);
    if (keys.length === 0) {
      lines.push("  （無）");
      continue;
    }

    for (const key of keys) {
      const group = grouped.get(key).sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
      const { name, kind } = group[0];
      lines.push("");
      lines.push(`${name} (.${kind}, ${group.length} 處)`);
      for (const h of group) {
        lines.push(`  ${h.name} → ${h.file}:${h.line}  [${h.fn}]`);
      }
    }
  }

  // 依檔案彙總，方便一眼看出哪些檔案仍直接連 Supabase 內容表
  lines.push("");
  lines.push("## 檔案彙總");
  const byFile = new Map();
  for (const h of hits) {
    const entry = byFile.get(h.file) ?? { content: 0, user: 0, admin: 0, unknown: 0 };
    entry[h.category]++;
    byFile.set(h.file, entry);
  }
  for (const [file, counts] of [...byFile.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const parts = [];
    if (counts.content) parts.push(`內容表 ${counts.content}`);
    if (counts.user) parts.push(`個人資料 ${counts.user}`);
    if (counts.admin) parts.push(`管理 ${counts.admin}`);
    if (counts.unknown) parts.push(`未分類 ${counts.unknown}`);
    lines.push(`  ${file}（${parts.join("、")}）`);
  }

  return lines.join("\n");
}

function main() {
  const args = new Set(process.argv.slice(2));
  if (args.has("--help") || args.has("-h")) {
    console.log("用法：node scripts/supabase-usage-audit.mjs [--strict]");
    process.exit(0);
  }
  const strict = args.has("--strict");
  for (const arg of args) {
    if (arg !== "--strict") {
      console.error(`不支援的參數：${arg}`);
      process.exit(2);
    }
  }

  const hits = walk(SRC).flatMap(scanFile);
  console.log(formatReport(hits));

  if (!strict) return;

  const allowlisted = [];
  const violations = [];
  for (const h of hits) {
    if (h.category === "content") {
      const rule = findAllowlistMatch(h);
      if (rule) allowlisted.push({ hit: h, rule });
      else violations.push({ hit: h, reason: "內容表不可出現在白名單之外" });
    } else if (h.category === "unknown") {
      violations.push({ hit: h, reason: "未分類的表／函式（或動態呼叫），請先在 scripts/supabase-usage-audit.mjs 歸類" });
    }
  }

  console.log("");
  console.log("## Strict 檢查結果");
  if (allowlisted.length > 0) {
    console.log(`白名單內之內容表呼叫（${allowlisted.length} 處）：`);
    for (const { hit, rule } of allowlisted) {
      console.log(`  [允許] ${hit.name} → ${hit.file}:${hit.line}  [${hit.fn}]（${rule.reason}）`);
    }
  }

  if (violations.length > 0) {
    console.error(`\n✗ 失敗：發現 ${violations.length} 處違規呼叫：`);
    for (const { hit, reason } of violations) {
      console.error(`  [違規] ${hit.name} (.${hit.kind}) → ${hit.file}:${hit.line}  [${hit.fn}] — ${reason}`);
    }
    process.exit(1);
  }

  console.log("✓ 通過：白名單外沒有任何內容表（或未分類）Supabase 呼叫。");
}

main();
