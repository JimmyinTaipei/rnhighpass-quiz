/**
 * 9b（B-1、B-2、C-5）驗證腳本：
 *   1. clearUserMockExamStorage：只清指定 userId 的 mock-exam:v1:<uid>:* 與 mock-exam:recorded:<uid>:*
 *   2. clearLocalActivityOnLogout：登出清個人活動暫存，保留帳號隔離 outbox／模擬考、裝置偏好、dismissed 與 guest-plan
 *   3. groupKnowledgeFavoritesWithLookup：已移除文章／段落不丟棄，總筆數與頁籤數字一致
 *
 * 執行：node --experimental-strip-types scripts/test-account-favorites.ts
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type * as SessionMod from "../src/lib/mock-exam/session";
import type * as LogoutCleanupMod from "../src/lib/logout-cleanup";
import type * as KnowledgeFavMod from "../src/lib/knowledge-favorites";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function tryResolveTs(basePath: string): string | null {
  for (const candidate of [basePath, `${basePath}.ts`, `${basePath}.tsx`, path.join(basePath, "index.ts")]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

interface ResolveHookContext {
  parentURL?: string;
}
type NextResolve = (specifier: string, context: ResolveHookContext) => unknown;
interface ModuleWithRegisterHooks {
  registerHooks: (hooks: {
    resolve: (specifier: string, context: ResolveHookContext, nextResolve: NextResolve) => unknown;
  }) => void;
}

(module as unknown as ModuleWithRegisterHooks).registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const resolved = tryResolveTs(path.join(ROOT, "src", specifier.slice(2)));
      if (resolved) return { url: pathToFileURL(resolved).href, shortCircuit: true,
        ...(resolved.endsWith(".json") ? { importAttributes: { type: "json" } } : {}) };
    }
    if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const resolved = tryResolveTs(path.resolve(parentDir, specifier));
      if (resolved) return { url: pathToFileURL(resolved).href, shortCircuit: true,
        ...(resolved.endsWith(".json") ? { importAttributes: { type: "json" } } : {}) };
    }
    return nextResolve(specifier, context);
  },
});

function createKeyedStorage(entries: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(entries));
  return {
    data,
    get length() {
      return data.size;
    },
    key(index: number) {
      return [...data.keys()][index] ?? null;
    },
    getItem(k: string) {
      return data.has(k) ? data.get(k)! : null;
    },
    setItem(k: string, v: string) {
      data.set(k, v);
    },
    removeItem(k: string) {
      data.delete(k);
    },
  };
}

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

async function main() {
  const sessionMod = (await import("../src/lib/mock-exam/session")) as typeof SessionMod;
  const logoutMod = (await import("../src/lib/logout-cleanup")) as typeof LogoutCleanupMod;
  const knowledgeFavMod = (await import("../src/lib/knowledge-favorites")) as typeof KnowledgeFavMod;

  const { clearUserMockExamStorage } = sessionMod;
  const { clearLocalActivityOnLogout } = logoutMod;
  const {
    chapterFavoriteTarget,
    countGroupedKnowledgeFavorites,
    groupKnowledgeFavoritesWithLookup,
    parseChapterFavoriteTarget,
  } = knowledgeFavMod;

  console.log("=== 1. B-1：刪除紀錄清除該帳號模擬考本機存檔 ===");

  await test("clearUserMockExamStorage 只刪該 userId 的模擬考進度與入帳旗標，保留他帳號與考場站存檔", () => {
    const store = createKeyedStorage({
      "mock-exam:v1:user-a:114-3:FA": '{"v":1}',
      "mock-exam:v1:user-a:114-3:MS": '{"v":1}',
      "mock-exam:recorded:user-a:114-3:FA:1700000": "1",
      "mock-exam:v1:user-b:114-3:FA": '{"v":1}',
      "mock-exam:recorded:user-b:114-3:FA:1700001": "1",
      "mock-exam:v1:114-3:FA": '{"v":1}',
      "mock-exam:v1:user-ab:114-3:FA": '{"v":1}',
      "prefs:v1": '{"theme":"dark"}',
    });

    assert.equal(clearUserMockExamStorage(null, store), 0);
    assert.equal(clearUserMockExamStorage("   ", store), 0);

    const removed = clearUserMockExamStorage("user-a", store);
    assert.equal(removed, 3);
    assert.equal(store.getItem("mock-exam:v1:user-a:114-3:FA"), null);
    assert.equal(store.getItem("mock-exam:v1:user-a:114-3:MS"), null);
    assert.equal(store.getItem("mock-exam:recorded:user-a:114-3:FA:1700000"), null);

    // 其他帳號、前綴相近帳號（user-ab）、未分帳號考場站與裝置偏好皆完整保留
    assert.ok(store.getItem("mock-exam:v1:user-b:114-3:FA"));
    assert.ok(store.getItem("mock-exam:recorded:user-b:114-3:FA:1700001"));
    assert.ok(store.getItem("mock-exam:v1:114-3:FA"));
    assert.ok(store.getItem("mock-exam:v1:user-ab:114-3:FA"));
    assert.ok(store.getItem("prefs:v1"));
  });

  console.log("\n=== 2. B-2：登出清除未分帳號個人活動暫存、保留裝置偏好與分帳號暫存 ===");

  await test("clearLocalActivityOnLogout 清除指定個人活動鍵，完整保留 outbox／模擬考／偏好／提示／guest-plan", () => {
    const local = createKeyedStorage({
      // 應清除
      "quiz:last-chapter:v1": '{"label":"內外 Ch01","href":"/chapters/1/quiz","updatedAt":1}',
      "quiz:last-paper:v1": '{"paper":"114-3_FA","updatedAt":1}',
      "reading:position": '{"bySubject":{},"last":{"subjectId":"07_內外","chapterId":1,"label":"Ch01"}}',
      "search:recent:v1": '["心衰竭"]',
      "practice:last:v1": '{"subject":"07_內外"}',
      "practice:setup:v1": '{"subject":"07_內外"}',
      // 不可清除
      "answers:outbox:v1:user-a": '[{"questionId":"114-3_FA_001","selectedOption":"A","at":1,"tries":0}]',
      "mock-exam:v1:user-a:114-3:FA": '{"v":1}',
      "mock-exam:recorded:user-a:114-3:FA:1700000": "1",
      "prefs:v1": '{"theme":"dark"}',
      "login_hints:v1": '{"wrong":1}',
      "home:first-visit-dismissed:v1": "browse",
      "quiz:tip-dismissed:v1": "1",
      "plan:ended-prompt:v1": '["p1"]',
      "kb:basics-mode": "open",
      "guest-plan:v1": '{"examDate":"2027-02-01"}',
      "guest-school-plans:v1": "[]",
      "guest-archived-national-plans:v1": "[]",
    });
    const session = createKeyedStorage({
      "search:return:v2": '{"href":"/search?q=心衰竭","y":120}',
      "search:return:v1": '{"href":"/search?q=心衰竭","y":120}',
      "sidebar-pinned:other": "1",
    });

    clearLocalActivityOnLogout({ localStorage: local, sessionStorage: session });

    // 確認應清的全清
    for (const k of [
      "quiz:last-chapter:v1",
      "quiz:last-paper:v1",
      "reading:position",
      "search:recent:v1",
      "practice:last:v1",
      "practice:setup:v1",
    ]) {
      assert.equal(local.getItem(k), null, `localStorage ${k} 應已清除`);
    }
    assert.equal(session.getItem("search:return:v2"), null);
    assert.equal(session.getItem("search:return:v1"), null);

    // 確認不可清的全保留
    for (const k of [
      "answers:outbox:v1:user-a",
      "mock-exam:v1:user-a:114-3:FA",
      "mock-exam:recorded:user-a:114-3:FA:1700000",
      "prefs:v1",
      "login_hints:v1",
      "home:first-visit-dismissed:v1",
      "quiz:tip-dismissed:v1",
      "plan:ended-prompt:v1",
      "kb:basics-mode",
      "guest-plan:v1",
      "guest-school-plans:v1",
      "guest-archived-national-plans:v1",
    ]) {
      assert.ok(local.getItem(k) !== null, `localStorage ${k} 不可清除`);
    }
    assert.equal(session.getItem("sidebar-pinned:other"), "1");
  });

  console.log("\n=== 3. C-5：知識頁收藏分組與已移除內容保留 ===");

  await test("groupKnowledgeFavoritesWithLookup 保留已移除整頁與已移除段落，總筆數與頁籤數字完全一致", () => {
    const rows = [
      { target: "heart-failure#sec-2" },
      { target: "heart-failure" },
      { target: "heart-failure#sec-1" },
      { target: "heart-failure#removed-sec" },
      { target: "diabetes#removed-only-sec" },
      { target: "deleted-article" },
      { target: "deleted-article#old-sec" },
    ];

    const grouped = groupKnowledgeFavoritesWithLookup(rows, {
      articles: {
        "heart-failure": { title: "心衰竭" },
        diabetes: { title: "糖尿病" },
      },
      sectionOrder: ["heart-failure#sec-1", "heart-failure#sec-2"],
      hrefFor: (slug) => `/learn/${slug}`,
      previewFor: (target) => {
        if (target === "heart-failure#sec-1") {
          return {
            key: target,
            articleTitle: "心衰竭",
            title: "病理機轉",
            number: "一、",
            path: [],
            summary: "",
            href: "/learn/heart-failure#sec-1",
          };
        }
        if (target === "heart-failure#sec-2") {
          return {
            key: target,
            articleTitle: "心衰竭",
            title: "臨床表徵",
            number: "二、",
            path: [],
            summary: "",
            href: "/learn/heart-failure#sec-2",
          };
        }
        return null;
      },
    });

    assert.equal(grouped.groups.length, 2);
    const hf = grouped.groups[0];
    assert.equal(hf.slug, "heart-failure");
    assert.equal(hf.pageSaved, true);
    assert.deepEqual(
      hf.sections.map((s) => s.key),
      ["heart-failure#sec-1", "heart-failure#sec-2"],
      "段落應依文章內順序排列",
    );
    assert.deepEqual(hf.missingSections, [{ key: "heart-failure#removed-sec" }]);

    const dm = grouped.groups[1];
    assert.equal(dm.slug, "diabetes");
    assert.equal(dm.pageSaved, false);
    assert.equal(dm.sections.length, 0);
    assert.deepEqual(dm.missingSections, [{ key: "diabetes#removed-only-sec" }]);

    assert.deepEqual(grouped.missing, [
      { target: "deleted-article" },
      { target: "deleted-article#old-sec" },
    ]);

    assert.equal(
      countGroupedKnowledgeFavorites(grouped),
      rows.length,
      "清單可取消收藏筆數必須與頁籤數字完全一致",
    );
  });

  await test("groupKnowledgeFavoritesWithLookup 支援整章收藏 chapter-<id> 且未知章號歸入 missing", () => {
    assert.equal(chapterFavoriteTarget(390), "chapter-390");
    assert.equal(parseChapterFavoriteTarget("chapter-390"), 390);
    assert.equal(parseChapterFavoriteTarget("chapter-0"), null);
    assert.equal(parseChapterFavoriteTarget("chapter-abc"), null);
    assert.equal(parseChapterFavoriteTarget("nursing-process#assessment"), null);

    const rows = [
      { target: "chapter-390" },
      { target: "chapter-999999" },
      { target: "nursing-process#assessment" },
    ];
    const grouped = groupKnowledgeFavoritesWithLookup(rows, {
      articles: { "nursing-process": { title: "護理過程" } },
      chapters: {
        "chapter-390": {
          chapterId: 390,
          title: "Ch06 護理過程",
          subjectId: "05_基護",
          subjectName: "基護",
          href: "/chapters/390",
        },
      },
      sectionOrder: ["nursing-process#assessment"],
      hrefFor: (slug) => `/learn/${slug}`,
      previewFor: (target) =>
        target === "nursing-process#assessment"
          ? {
              key: target,
              articleTitle: "護理過程",
              title: "護理評估",
              number: "二、",
              path: [],
              summary: "",
              href: "/learn/nursing-process#assessment",
            }
          : null,
    });

    assert.equal(grouped.chapters.length, 1);
    assert.equal(grouped.chapters[0].target, "chapter-390");
    assert.equal(grouped.chapters[0].href, "/chapters/390");
    assert.equal(grouped.groups.length, 1);
    assert.deepEqual(grouped.missing, [{ target: "chapter-999999" }]);
    assert.equal(countGroupedKnowledgeFavorites(grouped), rows.length);
  });

  console.log(`\n全部通過：${passed} 項測試`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
