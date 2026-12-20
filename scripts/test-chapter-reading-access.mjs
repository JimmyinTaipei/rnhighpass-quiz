// F2 章節閱讀存取判定可重跑測試（Node 22+：node --test scripts/test-chapter-reading-access.mjs）
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  CHAPTER_READING_DEV,
  CHAPTER_READING_DEV_RENDERER_READY,
  CHAPTER_READING_PUBLIC,
  CHAPTER_READING_RENDERER_READY,
} from "../src/lib/chapter-reading/config.ts";
import {
  chapterPreviewHref,
  quizReadingLinks,
  evaluateChapterReadingAccess,
  evaluatePublicChapterReading,
  isValidPublicManifest,
  parseApprovedEntry,
  resolveChapterReadingRoute,
  resolveDevAdminWithCookie,
} from "../src/lib/chapter-reading/policy.ts";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const REAL_APPROVED = JSON.parse(
  readFileSync(join(ROOT, "content/chapter-reading/approved.json"), "utf8"),
);

const FIXTURE_LIST = {
  schemaVersion: 1,
  chapters: {
    "390": { version: 3, revision: "rev-390-3", sourceDigest: "sha256-390" },
    "403": { version: 1, revision: "rev-403-1", sourceDigest: "sha256-403" },
  },
};

const FIXTURE_MANIFESTS = {
  "390/rev-390-3": {
    chapterId: 390,
    status: "approved",
    version: 3,
    revision: "rev-390-3",
    sourceDigest: "sha256-390",
  },
  "403/rev-403-1": {
    chapterId: 403,
    status: "approved",
    version: 1,
    revision: "rev-403-1",
    sourceDigest: "sha256-403",
  },
};

function makeManifestReader(manifests = FIXTURE_MANIFESTS) {
  let calls = 0;
  const readPublicManifest = async (chapterId, revision) => {
    calls += 1;
    return manifests[`${chapterId}/${revision}`] ?? null;
  };
  return { readPublicManifest, getCalls: () => calls };
}

function makeDevResolver(cookieValue, isAdminResult) {
  let adminCalls = 0;
  const resolveDevAdmin = () =>
    resolveDevAdminWithCookie(cookieValue, async () => {
      adminCalls += 1;
      return isAdminResult;
    });
  return { resolveDevAdmin, getAdminCalls: () => adminCalls };
}

const PROD_CONFIG = {
  publicEnabled: CHAPTER_READING_PUBLIC,
  devEnabled: CHAPTER_READING_DEV,
  rendererReady: CHAPTER_READING_RENDERER_READY,
};

const PUBLIC_READY_CONFIG = {
  publicEnabled: true,
  devEnabled: true,
  rendererReady: true,
};

test("公開與 renderer 同步切換，DEV 開，清單格式有效", () => {
  assert.equal(CHAPTER_READING_PUBLIC, CHAPTER_READING_RENDERER_READY);
  assert.equal(CHAPTER_READING_DEV, true);
  assert.equal(REAL_APPROVED.schemaVersion, 1);
  for (const id of Object.keys(REAL_APPROVED.chapters)) assert(parseApprovedEntry(REAL_APPROVED, Number(id)));
  assert.equal(chapterPreviewHref(390), "/chapters/390?view=map&previewReading=1");
});

test("一般使用者無 devmode cookie：不查 admins 表、不讀 manifest、回舊版畫面", async () => {
  const manifest = makeManifestReader();
  const dev = makeDevResolver(undefined, false);

  const access = await evaluateChapterReadingAccess({
    chapterId: 390,
    chapterExists: true,
    mockOnly: false,
    config: PROD_CONFIG,
    approvedList: { schemaVersion: 1, chapters: {} },
    readPublicManifest: manifest.readPublicManifest,
    resolveDevAdmin: dev.resolveDevAdmin,
  });

  assert.equal(access.publicAvailable, false);
  assert.equal(access.publicReason, CHAPTER_READING_PUBLIC ? "not_approved" : "public_disabled");
  assert.equal(access.canShowPreviewEntry, false);
  assert.equal(access.previewReason, "not_dev_admin");
  assert.equal(dev.getAdminCalls(), 0);
  assert.equal(manifest.getCalls(), 0);

  const route = resolveChapterReadingRoute(access, { view: "map", previewReading: "1" });
  assert.equal(route.mode, "legacy");
  assert.equal(route.isPreviewActive, false);
  assert.equal(route.disablePersonalWrites, false);
});

test("管理員開關：開 DEV 可見預看入口且進無預覽稿；關 DEV 或關 devmode 皆不進預看", async () => {
  // 1. 管理員開 devmode=1 + CHAPTER_READING_DEV=true → 顯示「尚無預覽稿」且不寫任何個資
  const manifestOn = makeManifestReader();
  const devOn = makeDevResolver("1", true);
  const accessOn = await evaluateChapterReadingAccess({
    chapterId: 390,
    chapterExists: true,
    mockOnly: false,
    config: PROD_CONFIG,
    approvedList: { schemaVersion: 1, chapters: {} },
    readPublicManifest: manifestOn.readPublicManifest,
    resolveDevAdmin: devOn.resolveDevAdmin,
  });

  assert.equal(accessOn.publicAvailable, false);
  assert.equal(accessOn.canShowPreviewEntry, true);
  assert.equal(accessOn.hasPreviewArtifact, false);
  assert.equal(accessOn.previewReason, "no_preview_artifact");
  assert.equal(devOn.getAdminCalls(), 1);
  assert.equal(manifestOn.getCalls(), 0);

  // 一般網址仍回舊版畫面
  const normalRoute = resolveChapterReadingRoute(accessOn, {});
  assert.equal(normalRoute.mode, "legacy");
  assert.equal(normalRoute.isPreviewActive, false);

  // 明確帶 ?view=map&previewReading=1 才進入「尚無預覽稿」
  const previewRoute = resolveChapterReadingRoute(accessOn, {
    view: "map",
    previewReading: "1",
  });
  assert.equal(previewRoute.mode, "dev_preview_empty");
  assert.equal(previewRoute.isPreviewActive, true);
  assert.equal(previewRoute.disablePersonalWrites, true);
  assert.equal(previewRoute.cacheControl, "private, no-store");

  // 只帶 ?previewReading=1 或 ?view=quiz&previewReading=1 不進預覽
  assert.equal(
    resolveChapterReadingRoute(accessOn, { previewReading: "1" }).isPreviewActive,
    false,
  );
  assert.equal(
    resolveChapterReadingRoute(accessOn, { view: "quiz", previewReading: "1" }).isPreviewActive,
    false,
  );

  // 2. 管理員關掉 devmode cookie（0 或無）→ 不查 admins 表、看不到預看入口
  for (const cookieVal of [undefined, "", "0", "true"]) {
    const devOff = makeDevResolver(cookieVal, true);
    const accessOff = await evaluateChapterReadingAccess({
      chapterId: 390,
      chapterExists: true,
      mockOnly: false,
      config: PROD_CONFIG,
      approvedList: { schemaVersion: 1, chapters: {} },
      readPublicManifest: makeManifestReader().readPublicManifest,
      resolveDevAdmin: devOff.resolveDevAdmin,
    });
    assert.equal(accessOff.canShowPreviewEntry, false);
    assert.equal(devOff.getAdminCalls(), 0);
    assert.equal(
      resolveChapterReadingRoute(accessOff, { view: "map", previewReading: "1" }).mode,
      "legacy",
    );
  }

  // 3. CHAPTER_READING_DEV=false 時即使管理員開 devmode=1 也不查 admins 表、不給預看
  const devFlagOff = makeDevResolver("1", true);
  const accessDevDisabled = await evaluateChapterReadingAccess({
    chapterId: 390,
    chapterExists: true,
    mockOnly: false,
    config: { publicEnabled: false, devEnabled: false, rendererReady: false },
    approvedList: { schemaVersion: 1, chapters: {} },
    readPublicManifest: makeManifestReader().readPublicManifest,
    resolveDevAdmin: devFlagOff.resolveDevAdmin,
  });
  assert.equal(accessDevDisabled.canShowPreviewEntry, false);
  assert.equal(accessDevDisabled.previewReason, "dev_disabled");
  assert.equal(devFlagOff.getAdminCalls(), 0);
});

test("非管理者偽造 cookie／查詢參數仍按公開狀態判斷，拿不到預看模式", async () => {
  // 訪客／非管理者偽造 devmode=1 cookie，isAdmin 回傳 false
  const devForged = makeDevResolver("1", false);
  const access = await evaluateChapterReadingAccess({
    chapterId: 390,
    chapterExists: true,
    mockOnly: false,
    config: PROD_CONFIG,
    approvedList: FIXTURE_LIST,
    readPublicManifest: makeManifestReader().readPublicManifest,
    resolveDevAdmin: devForged.resolveDevAdmin,
  });

  assert.equal(devForged.getAdminCalls(), 1);
  assert.equal(access.canShowPreviewEntry, false);
  assert.equal(access.previewReason, "not_dev_admin");

  // 即使同時偽造 ?view=map&previewReading=1 也只能取得一般公開畫面
  const route = resolveChapterReadingRoute(access, {
    view: "map",
    previewReading: "1",
  });
  assert.equal(route.mode, CHAPTER_READING_PUBLIC ? "public_reading" : "legacy");
  assert.equal(route.isPreviewActive, false);
  assert.equal(route.disablePersonalWrites, false);
  assert.equal(route.cacheControl, null);
});

test("模擬考站隔離：DEV 與公開開關全開亦不得越過，不讀產物也不查 admins", async () => {
  const manifest = makeManifestReader();
  const dev = makeDevResolver("1", true);

  const access = await evaluateChapterReadingAccess({
    chapterId: 390,
    chapterExists: true,
    mockOnly: true,
    config: PUBLIC_READY_CONFIG,
    approvedList: FIXTURE_LIST,
    readPublicManifest: manifest.readPublicManifest,
    resolveDevAdmin: dev.resolveDevAdmin,
  });

  assert.equal(access.mockOnly, true);
  assert.equal(access.publicAvailable, false);
  assert.equal(access.publicReason, "mock_only");
  assert.equal(access.canShowPreviewEntry, false);
  assert.equal(access.previewReason, "mock_only");
  assert.equal(manifest.getCalls(), 0);
  assert.equal(dev.getAdminCalls(), 0);

  const route = resolveChapterReadingRoute(access, { view: "map", previewReading: "1" });
  assert.equal(route.mode, "legacy");
  assert.equal(route.isPreviewActive, false);
});

test("不存在的章與非法章號：DEV 不越過，沿用 404 且不讀產物不查 admins", async () => {
  for (const [chapterId, exists] of [
    [999999, false],
    [0, true],
    [-5, true],
    [1.5, true],
    [Number.NaN, true],
  ]) {
    const manifest = makeManifestReader();
    const dev = makeDevResolver("1", true);

    const access = await evaluateChapterReadingAccess({
      chapterId,
      chapterExists: exists,
      mockOnly: false,
      config: PUBLIC_READY_CONFIG,
      approvedList: FIXTURE_LIST,
      readPublicManifest: manifest.readPublicManifest,
      resolveDevAdmin: dev.resolveDevAdmin,
    });

    assert.equal(access.chapterExists, false);
    assert.equal(access.publicAvailable, false);
    assert.equal(access.publicReason, "chapter_not_found");
    assert.equal(access.canShowPreviewEntry, false);
    assert.equal(access.previewReason, "chapter_not_found");
    assert.equal(manifest.getCalls(), 0);
    assert.equal(dev.getAdminCalls(), 0);
  }
});

test("清單移除單章（撤章）：被撤章退回舊版且不讀 manifest，其餘章維持公開", async () => {
  // 撤章前：390 與 403 皆公開
  const before390 = await evaluatePublicChapterReading({
    chapterId: 390,
    chapterExists: true,
    mockOnly: false,
    config: PUBLIC_READY_CONFIG,
    approvedList: FIXTURE_LIST,
    readPublicManifest: makeManifestReader().readPublicManifest,
  });
  assert.equal(before390.publicAvailable, true);
  assert.equal(before390.publicReason, "public_open");

  // 從清單移除 390，保留 403
  const afterRollbackList = {
    schemaVersion: 1,
    chapters: {
      "403": FIXTURE_LIST.chapters["403"],
    },
  };

  const reader390 = makeManifestReader();
  const after390 = await evaluatePublicChapterReading({
    chapterId: 390,
    chapterExists: true,
    mockOnly: false,
    config: PUBLIC_READY_CONFIG,
    approvedList: afterRollbackList,
    readPublicManifest: reader390.readPublicManifest,
  });
  assert.equal(after390.publicAvailable, false);
  assert.equal(after390.publicReason, "not_approved");
  assert.equal(reader390.getCalls(), 0);

  const after403 = await evaluatePublicChapterReading({
    chapterId: 403,
    chapterExists: true,
    mockOnly: false,
    config: PUBLIC_READY_CONFIG,
    approvedList: afterRollbackList,
    readPublicManifest: makeManifestReader().readPublicManifest,
  });
  assert.equal(after403.publicAvailable, true);
  assert.equal(after403.publicReason, "public_open");
});

test("清單命中但產物／版本／revision／摘要／renderer 任一不符皆退回舊版", async () => {
  const cases = [
    ["缺產物", {}, PUBLIC_READY_CONFIG, "artifact_invalid"],
    [
      "產物未核准",
      { "390/rev-390-3": { chapterId: 390, status: "review", version: 3, revision: "rev-390-3", sourceDigest: "sha256-390" } },
      PUBLIC_READY_CONFIG,
      "artifact_invalid",
    ],
    [
      "產物章號不符",
      { "390/rev-390-3": { chapterId: 403, status: "approved", version: 3, revision: "rev-390-3", sourceDigest: "sha256-390" } },
      PUBLIC_READY_CONFIG,
      "artifact_invalid",
    ],
    [
      "產物版本不符",
      { "390/rev-390-3": { chapterId: 390, status: "approved", version: 2, revision: "rev-390-3", sourceDigest: "sha256-390" } },
      PUBLIC_READY_CONFIG,
      "artifact_invalid",
    ],
    [
      "產物 revision 不符",
      { "390/rev-390-3": { chapterId: 390, status: "approved", version: 3, revision: "rev-390-2", sourceDigest: "sha256-390" } },
      PUBLIC_READY_CONFIG,
      "artifact_invalid",
    ],
    [
      "產物摘要不符",
      { "390/rev-390-3": { chapterId: 390, status: "approved", version: 3, revision: "rev-390-3", sourceDigest: "sha256-other" } },
      PUBLIC_READY_CONFIG,
      "artifact_invalid",
    ],
    [
      "F2 renderer 未就緒（即使清單與產物全符）",
      FIXTURE_MANIFESTS,
      { publicEnabled: true, devEnabled: true, rendererReady: false },
      "renderer_not_ready",
    ],
  ];

  for (const [label, manifests, config, expectedReason] of cases) {
    const res = await evaluatePublicChapterReading({
      chapterId: 390,
      chapterExists: true,
      mockOnly: false,
      config,
      approvedList: FIXTURE_LIST,
      readPublicManifest: makeManifestReader(manifests).readPublicManifest,
    });
    assert.equal(res.publicAvailable, false, label);
    assert.equal(res.publicReason, expectedReason, label);
  }

  // manifest 讀取拋錯時也安全退回舊版，不拋例外
  const throwing = await evaluatePublicChapterReading({
    chapterId: 390,
    chapterExists: true,
    mockOnly: false,
    config: PUBLIC_READY_CONFIG,
    approvedList: FIXTURE_LIST,
    readPublicManifest: async () => {
      throw new Error("disk error");
    },
  });
  assert.equal(throwing.publicAvailable, false);
  assert.equal(throwing.publicReason, "artifact_invalid");
});

test("清單與 manifest 解析邊界（防壞清單與越界 revision）", () => {
  assert.equal(parseApprovedEntry({ schemaVersion: 2, chapters: { "390": { version: 1, revision: "r1" } } }, 390), null);
  assert.equal(parseApprovedEntry({ schemaVersion: 1, chapters: { "390": { version: 0, revision: "r1" } } }, 390), null);
  assert.equal(parseApprovedEntry({ schemaVersion: 1, chapters: { "390": { version: 1, revision: ".." } } }, 390), null);
  assert.equal(parseApprovedEntry({ schemaVersion: 1, chapters: { "390": { version: 1, revision: "../etc" } } }, 390), null);
  assert.equal(
    isValidPublicManifest(
      { chapterId: 390, status: "approved", version: 3, revision: "rev-390-3" },
      390,
      { version: 3, revision: "rev-390-3" },
    ),
    true,
  );
});

test("第五節路由優先序：公開可用時保留 quiz、reveal=1 與 legacy=1 退路", async () => {
  const access = await evaluateChapterReadingAccess({
    chapterId: 390,
    chapterExists: true,
    mockOnly: false,
    config: PUBLIC_READY_CONFIG,
    approvedList: FIXTURE_LIST,
    readPublicManifest: makeManifestReader().readPublicManifest,
    resolveDevAdmin: makeDevResolver(undefined, false).resolveDevAdmin,
  });

  assert.equal(access.publicAvailable, true);
  assert.equal(resolveChapterReadingRoute(access, {}).mode, "public_reading");
  assert.equal(resolveChapterReadingRoute(access, { view: "map" }).mode, "public_reading");
  assert.equal(resolveChapterReadingRoute(access, { view: "map", legacy: "1" }).mode, "legacy");
  assert.equal(resolveChapterReadingRoute(access, { view: "quiz" }).mode, "legacy");
  assert.equal(resolveChapterReadingRoute(access, { reveal: "1" }).mode, "legacy");
  assert.equal(resolveChapterReadingRoute(access, { view: "unknown" }).mode, "legacy");
});

test("靜態安全護欄：access.ts 採單請求快取、不直接查庫；ReadingSidebar 預覽不寫續讀", () => {
  const accessSrc = readFileSync(join(ROOT, "src/lib/chapter-reading/access.ts"), "utf8");
  assert.match(accessSrc, /\bcache\(/);
  assert.match(accessSrc, /\bgetDevMode\(/);
  assert.match(accessSrc, /\bisMockOnly\(/);
  assert.doesNotMatch(accessSrc, /\.from\(/);
  assert.doesNotMatch(accessSrc, /\.rpc\(/);
  assert.doesNotMatch(accessSrc, /content\/chapter-reading\/preview\.json/);

  const sidebarSrc = readFileSync(join(ROOT, "src/components/reading/ReadingSidebar.tsx"), "utf8");
  assert.doesNotMatch(sidebarSrc, /writePosition/);
});

test("管理員開 DEV 才有稿，直達、舊版、關閉與撤權各自判定", async () => {
  for (const dev of [true, false]) for (const ready of [true, false]) {
    let reads = 0;
    const access = await evaluateChapterReadingAccess({
      chapterId: 390, chapterExists: true, mockOnly: false,
      config: { devEnabled: true, publicEnabled: false, rendererReady: false,
        devRendererReady: CHAPTER_READING_DEV_RENDERER_READY },
      approvedList: { schemaVersion: 1, chapters: {} }, readPublicManifest: async () => assert.fail(),
      resolveDevAdmin: async () => dev, hasDraft: () => { reads++; return ready; },
    });
    assert.equal(reads, Number(dev));
    const route = resolveChapterReadingRoute(access, {});
    assert.equal(route.mode, dev && ready ? "dev_preview_ready" : "legacy");
    assert.equal(route.disablePersonalWrites, dev && ready);
    assert.equal(route.cacheControl, dev && ready ? "private, no-store" : null);
    for (const params of [{ view: "quiz" }, { legacy: "1", view: "map" }, { reveal: "1" }])
      assert.equal(resolveChapterReadingRoute(access, params).mode, "legacy");
  }
});

test("空清單、單章核准、其他章與 DEV 的本節重點及頁首", async () => {
  const { showChapterOverview } = await import("../src/lib/chapter-reading/types.ts");
  const { collect } = await import("./check-chapter-reading.mjs");
  const { artifacts, warnings } = collect(ROOT);
  assert.deepEqual(warnings, []);
  const index = Object.fromEntries([...artifacts].map(([id, a]) => [id, a.links]));
  const empty = { schemaVersion: 1, chapters: {} };
  const one = { schemaVersion: 1, chapters: { 403: FIXTURE_LIST.chapters[403] } };
  const access = (chapterId, approvedList, preview = false) => evaluateChapterReadingAccess({
    chapterId, chapterExists: true, mockOnly: false, approvedList,
    config: { ...PUBLIC_READY_CONFIG, devRendererReady: true },
    resolveDevAdmin: async () => preview, hasDraft: () => true,
    readPublicManifest: makeManifestReader().readPublicManifest,
  });
  for (const id of artifacts.keys()) {
    const closed = await access(Number(id), empty);
    assert.equal(quizReadingLinks(closed, index), undefined);
    assert.equal(resolveChapterReadingRoute(closed, {}).mode, "legacy");
  }
  assert.equal(quizReadingLinks(await access(390, one), index), undefined);
  const links = quizReadingLinks(await access(403, one), index);
  const dev = quizReadingLinks(await access(403, empty, true), index);
  const manuscript = JSON.parse(readFileSync(join(ROOT, "content/chapter-reading/admin/403.json")));
  const coverage = new Set();
  for (const s of manuscript.sections) {
    coverage.add(s.coverage);
    if (["primary", "shared"].includes(s.coverage)) {
      const hash = "#cr-403-section-" + s.key;
      assert.deepEqual(links.get(s.natural_key), { title: s.title, href: "/chapters/403" + hash });
      assert.equal(dev.get(s.natural_key).href, chapterPreviewHref(403) + hash);
    } else assert(!links.has(s.natural_key));
  }
  assert(coverage.has("primary") && coverage.has("practice-only"));
  assert.equal(showChapterOverview("approved", false), false);
  assert.equal(showChapterOverview("approved", true), true);
  assert.equal(showChapterOverview("review", false), true);
});
