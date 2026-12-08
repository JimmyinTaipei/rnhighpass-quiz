import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import ts from "typescript";
import { NextRequest, NextResponse } from "next/server.js";

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL("../../", import.meta.url));
function load(file, mocks = {}, envOverrides = {}, globalOverrides = {}) {
  const code = ts.transpileModule(readFileSync(resolve(root, file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const exports = {};
  runInNewContext(code, {
    exports,
    URL,
    Headers,
    Response,
    AbortController,
    setTimeout,
    clearTimeout,
    console,
    fetch,
    process: { env: { NEXT_PUBLIC_SUPABASE_URL: "https://test.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "test", NODE_ENV: "development", ...envOverrides } },
    require: (name) => mocks[name] ?? require(name),
    ...globalOverrides,
  });
  return exports;
}
const routes = load("src/lib/routes.ts");
const redirects = load("src/lib/site-redirect.ts", { "./routes": routes, "next/server": { NextResponse } });
const tablePairs = load("src/lib/table-pairs.ts", {
  "../data/table-pairs.json": { default: JSON.parse(readFileSync(resolve(root, "src/data/table-pairs.json"), "utf8")) },
});
const mockLabels = load("src/lib/mock-exam/labels.ts");
const articleSlugs = load("src/data/knowledge/article-slugs.ts");
const routeValidation = load("src/lib/route-validation.ts", {
  "@/data/knowledge/article-slugs": articleSlugs,
  "./mock-exam/labels": mockLabels,
  "./public-data": {
    readPublicData: async (base, rel) => {
      try {
        const trimmed = base.replace(/^\/+/, "");
        return JSON.parse(readFileSync(resolve(root, "public", trimmed, rel), "utf8"));
      } catch {
        return null;
      }
    },
  },
  "./routes": routes,
});
const noopRouteValidation = { isInvalidDynamicRoute: async () => false };
function callback(exchange, supabaseServerMock) {
  return load("src/app/(site)/auth/callback/route.ts", {
    "@/lib/routes": routes,
    "@/lib/site-redirect": redirects,
    "@/lib/supabase-server": supabaseServerMock ?? {
      createClient: async () => ({ auth: { exchangeCodeForSession: exchange } }),
    },
  }).GET;
}
function request(path) {
  return new NextRequest(`http://0.0.0.0:3000${path}`, { headers: { host: "macbook-air.local:3000" } });
}

test("relative redirects retain the browser's .local origin", () => {
  const response = redirects.redirectWithinSite("/mistakes?tab=tables");
  assert.equal(response.status, 307);
  assert.equal(response.headers.get("location"), "/mistakes?tab=tables");
  assert.equal(new URL(response.headers.get("location"), "http://macbook-air.local:3000/auth/callback").host, "macbook-air.local:3000");
});

test("external, protocol-relative and control-character targets cannot escape the site", () => {
  for (const target of ["https://evil.example", "//evil.example", "//evil.com", "/\\evil.example", "/\t/evil.example", "/\n/evil.example", "/\r/evil.example", "/\u0000/evil.example"]) {
    assert.equal(redirects.redirectWithinSite(target).headers.get("location"), "/", JSON.stringify(target));
  }
  assert.equal(routes.safeNextPath("/search?q=%E8%A1%A8%E6%A0%BC"), "/search?q=%E8%A1%A8%E6%A0%BC");
});

test("redirectWithinSite percent-encodes Chinese paths without double-encoding already encoded paths", async () => {
  // Raw Chinese pathname, query, and hash must be percent-encoded (valid ByteString Location header)
  assert.equal(
    redirects.redirectWithinSite("/diseases/心衰竭").headers.get("location"),
    "/diseases/%E5%BF%83%E8%A1%B0%E7%AB%AD",
  );
  assert.equal(
    redirects.redirectWithinSite("/subjects/07_內外?view=quiz#重點").headers.get("location"),
    "/subjects/07_%E5%85%A7%E5%A4%96?view=quiz#%E9%87%8D%E9%BB%9E",
  );
  assert.equal(
    redirects.redirectWithinSite("/quiz?subject=07_內外").headers.get("location"),
    "/quiz?subject=07_%E5%85%A7%E5%A4%96",
  );

  // Already percent-encoded paths must NOT be double-encoded
  assert.equal(
    redirects.redirectWithinSite("/diseases/%E7%B3%96%E5%B0%BF%E7%97%85").headers.get("location"),
    "/diseases/%E7%B3%96%E5%B0%BF%E7%97%85",
  );
  assert.equal(
    redirects.redirectWithinSite("/search?q=%E8%A1%A8%E6%A0%BC&tab=tables#%E6%A8%99%E9%A1%8C").headers.get("location"),
    "/search?q=%E8%A1%A8%E6%A0%BC&tab=tables#%E6%A8%99%E9%A1%8C",
  );

  // Protocol-relative //evil.com is still blocked
  assert.equal(redirects.redirectWithinSite("//evil.com").headers.get("location"), "/");
  assert.equal(redirects.redirectWithinSite("//evil.com/diseases/糖尿病").headers.get("location"), "/");

  // OAuth callback with Chinese next (searchParams.get decodes once → raw Chinese) succeeds without ByteString TypeError
  const GET = callback(async () => ({ error: null }));
  const res = await GET(request("/auth/callback?code=test-code&next=%2Fdiseases%2F%E5%BF%83%E8%A1%B0%E7%AB%AD"));
  assert.equal(res.status, 307);
  assert.equal(res.headers.get("location"), "/diseases/%E5%BF%83%E8%A1%B0%E7%AB%AD");
});

test("safeDecodeURIComponent decodes valid input and returns null on malformed percent-encoding", () => {
  assert.equal(routes.safeDecodeURIComponent("tbl_test_1"), "tbl_test_1");
  assert.equal(routes.safeDecodeURIComponent("07_%E5%85%A7%E5%A4%96"), "07_內外");
  assert.equal(routes.safeDecodeURIComponent("%E7%B3%96%E5%B0%BF%E7%97%85"), "糖尿病");
  assert.equal(routes.safeDecodeURIComponent("%E0%A4%A"), null);
  assert.equal(routes.safeDecodeURIComponent("%"), null);
  assert.equal(routes.safeDecodeURIComponent("bad%ZZvalue"), null);
});

test("/api/tables/[tableId] sets public Cache-Control headers and returns 404 JSON on malformed or missing IDs", async () => {
  let getTableCalls = 0;
  const fakeTable = {
    id: "tbl_acid_base_disorders",
    title: "酸鹼失衡比較",
    reason: null,
    scope: "subject",
    subject_id: "07_內外",
    headers: ["類型", "pH"],
    rows: [["呼吸性酸中毒", "< 7.35"]],
    edited_fields: [],
    edited_at: null,
  };
  const route = load("src/app/(site)/api/tables/[tableId]/route.ts", {
    "@/lib/content/static-source": {
      staticSource: {
        getTable: async (id) => {
          getTableCalls++;
          return id === fakeTable.id ? fakeTable : null;
        },
      },
    },
    "@/lib/routes": routes,
    "@/lib/table-pairs": tablePairs,
  });

  const malformed = await route.GET(request("/api/tables/%E0%A4%A"), {
    params: Promise.resolve({ tableId: "%E0%A4%A" }),
  });
  assert.equal(malformed.status, 404);
  assert.equal(malformed.headers.get("cache-control"), "public, max-age=60");
  assert.equal(malformed.headers.get("set-cookie"), null);
  assert.deepEqual(await malformed.json(), { error: "not_found" });
  assert.equal(getTableCalls, 0);

  const missing = await route.GET(request("/api/tables/tbl_missing"), {
    params: Promise.resolve({ tableId: "tbl_missing" }),
  });
  assert.equal(missing.status, 404);
  assert.equal(missing.headers.get("cache-control"), "public, max-age=60");
  assert.deepEqual(await missing.json(), { error: "not_found" });
  assert.equal(getTableCalls, 1);

  const ok = await route.GET(request("/api/tables/tbl_acid_base_disorders"), {
    params: Promise.resolve({ tableId: "tbl_acid_base_disorders" }),
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get("cache-control"), "public, max-age=3600, s-maxage=86400");
  assert.equal(ok.headers.get("set-cookie"), null);
  const body = await ok.json();
  assert.equal(body.id, fakeTable.id);
  assert.equal(body.favoriteId, "kb-abg-interpretation-777c1d75");
});

test("proxy matcher excludes public static files and /api/tables/* while keeping /learn/<slug>/quiz and protected paths", () => {
  const proxyMod = load("src/proxy.ts", {
    "next/server": { NextResponse },
    "@/lib/route-validation": noopRouteValidation,
    "@/lib/routes": routes,
    "@/lib/site-redirect": redirects,
    "@/lib/site-mode": { isMockOnly: () => false },
    "@/lib/table-pairs": tablePairs,
    "@supabase/ssr": { createServerClient: () => ({ auth: { getClaims: async () => ({ data: { claims: null } }) } }) },
  });
  const pattern = new RegExp(`^${proxyMod.config.matcher[0]}$`);
  for (const excluded of [
    "/api/tables/tbl_virology_hepatitis_comparison",
    "/manifest.webmanifest",
    "/robots.txt",
    "/sitemap.xml",
    "/quiz-index.json",
    "/search-data/q-01.json",
    "/search-data/tables.json",
    "/learn/heart-failure",
    "/learn/heart-failure/",
    "/knowledge-data/articles/heart-failure.json",
    "/content-data/meta.json",
  ]) {
    assert.equal(pattern.test(excluded), false, `expected excluded: ${excluded}`);
  }
  for (const included of [
    "/api/me",
    "/k/heart-failure",
    "/tables/tbl_virology_hepatitis_comparison",
    "/learn",
    "/learn/heart-failure/quiz",
    "/subjects/07_%E5%85%A7%E5%A4%96",
    "/mistakes",
    "/favorites",
    "/quiz",
    "/stats",
    "/plan",
    "/admin/reports",
  ]) {
    assert.equal(pattern.test(included), true, `expected included: ${included}`);
  }
});

test("loadKnowledgeTableIndex caches only parsed data, never shares in-flight promises, and retries after failures", async () => {
  let calls = 0;
  let mode = "reject";
  const pendingResolvers = [];
  const sample = { "kb-a": { id: "kb-a", title: "A", articleSlug: "a", articleTitle: "A", sectionId: null } };

  const mod = load("src/lib/knowledge/tables.ts", {
    "unist-util-visit": { visit: () => {} },
    "./index": { loadArticle: async () => null },
    "./data-files": {
      readKnowledgeData: async () => {
        calls++;
        if (mode === "reject") throw new Error("transient network error");
        if (mode === "null") return null;
        if (mode === "deferred") {
          return new Promise((r) => pendingResolvers.push(() => r(sample)));
        }
        return sample;
      },
    },
  });

  // Failure is not cached; next call retries
  await assert.rejects(() => mod.loadKnowledgeTableIndex(), /transient network error/);
  assert.equal(calls, 1);

  // Null is not cached; next call retries
  mode = "null";
  assert.equal(await mod.loadKnowledgeTableIndex(), null);
  assert.equal(calls, 2);

  // Concurrent calls on cold start do NOT share an in-flight promise (each runs its own I/O)
  mode = "deferred";
  const p1 = mod.loadKnowledgeTableIndex();
  const p2 = mod.loadKnowledgeTableIndex();
  assert.equal(calls, 4);
  assert.equal(pendingResolvers.length, 2);
  pendingResolvers.forEach((resolve) => resolve());
  const [r1, r2] = await Promise.all([p1, p2]);
  assert.deepEqual(r1, sample);
  assert.deepEqual(r2, sample);

  // Once resolved, plain data is cached (no further I/O)
  const r3 = await mod.loadKnowledgeTableIndex();
  assert.equal(r3, sample);
  assert.equal(calls, 4);
});

test("staticSource loadTables caches parsed TablesIndex without sharing in-flight promises and retries after errors", async () => {
  let reads = 0;
  let mode = "null";
  const pendingResolvers = [];
  const fakeTablesFile = {
    tables: [
      {
        id: "tbl_one",
        title: "表一",
        reason: null,
        scope: "subject",
        subject_id: "07_內外",
        headers: ["A"],
        rows: [["1"]],
        edited_fields: [],
        edited_at: null,
        question_ids: ["114-1_MS_001"],
      },
    ],
  };

  const mod = load("src/lib/content/static-source.ts", {
    react: { cache: (fn) => fn },
    "../mock-exam/labels": { isMockGroupId: () => false },
    "../public-data": { readPublicData: async () => null },
    "../sitting-filter": { matchesSitting: () => true },
  });

  const src = mod.createStaticSource(async () => {
    reads++;
    if (mode === "null") return null;
    if (mode === "deferred") {
      return new Promise((r) => pendingResolvers.push(() => r(fakeTablesFile)));
    }
    return fakeTablesFile;
  });

  // Missing/failed read is not cached; next call retries
  await assert.rejects(() => src.getTable("tbl_one"), /tables\.json/);
  assert.equal(reads, 1);

  // Concurrent calls on cold start do not share an in-flight promise across requests
  mode = "deferred";
  const p1 = src.getTable("tbl_one");
  const p2 = src.getTable("tbl_one");
  assert.equal(reads, 3);
  pendingResolvers.forEach((resolve) => resolve());
  const [t1, t2] = await Promise.all([p1, p2]);
  assert.equal(t1?.id, "tbl_one");
  assert.equal(t2?.id, "tbl_one");

  // Cached parsed index serves subsequent reads with 0 extra I/O
  const t3 = await src.getTable("tbl_one");
  const all = await src.getAllTables();
  assert.equal(t3?.id, "tbl_one");
  assert.equal(all.length, 1);
  assert.equal(reads, 3);
});

test("successful OAuth exchange redirects to the validated path rather than 0.0.0.0", async () => {
  let calls = 0;
  const GET = callback(async (code) => { assert.equal(code, "test-code"); calls++; return { error: null }; });
  const response = await GET(request("/auth/callback?code=test-code&next=%2Fmistakes%3Ftab%3Dtables"));
  assert.equal(calls, 1);
  assert.equal(response.headers.get("location"), "/mistakes?tab=tables");
});

test("missing or failed OAuth code returns a same-site error page", async () => {
  const missing = await callback(() => assert.fail("must not exchange without a code"))(request("/auth/callback"));
  assert.equal(missing.headers.get("location"), "/?error=auth");
  const failed = await callback(async () => ({ error: new Error("invalid code") }))(request("/auth/callback?code=test-code"));
  assert.equal(failed.headers.get("location"), "/?error=auth");
  const unsafe = await callback(async () => ({ error: null }))(request("/auth/callback?code=test-code&next=%2F%2Fevil.example"));
  assert.equal(unsafe.headers.get("location"), "/");
});

function proxy({ loggedIn = false, mock = false } = {}) {
  return load("src/proxy.ts", {
    "next/server": { NextResponse },
    "@/lib/route-validation": noopRouteValidation,
    "@/lib/routes": routes,
    "@/lib/site-redirect": redirects,
    "@/lib/site-mode": { isMockOnly: () => mock },
    "@/lib/table-pairs": tablePairs,
    "@supabase/ssr": { createServerClient: (_url, _key, options) => ({ auth: { getClaims: async () => {
      options.cookies.setAll([{ name: "test-session", value: "refreshed", options: { path: "/", sameSite: "lax" } }]);
      return { data: { claims: loggedIn ? { sub: "test-user" } : null } };
    } } }) },
  }).proxy;
}

test("protected-page redirects preserve the path and refreshed cookies", async () => {
  const response = await proxy()(request("/favorites?tab=tables"));
  assert.equal(response.headers.get("location"), "http://macbook-air.local:3000/?next=%2Ffavorites%3Ftab%3Dtables");
  assert.equal(response.cookies.get("test-session")?.value, "refreshed");
});

test("legacy /mistakes favorite tabs redirect to /favorites and preserve refreshed cookies", async () => {
  for (const [from, to] of [
    ["/mistakes?tab=favorites", "http://macbook-air.local:3000/favorites?tab=questions"],
    ["/mistakes?tab=favorites&subject=07_%E5%85%A7%E5%A4%96", "http://macbook-air.local:3000/favorites?tab=questions&subject=07_%E5%85%A7%E5%A4%96"],
    ["/mistakes?tab=knowledge", "http://macbook-air.local:3000/favorites?tab=knowledge"],
    ["/mistakes?tab=tables", "http://macbook-air.local:3000/favorites?tab=tables"],
  ]) {
    const unauth = await proxy()(request(from));
    assert.equal(unauth.status, 307, from);
    assert.equal(unauth.headers.get("location"), to, from);
    assert.equal(unauth.cookies.get("test-session")?.value, "refreshed", from);

    const auth = await proxy({ loggedIn: true })(request(from));
    assert.equal(auth.status, 307, from);
    assert.equal(auth.headers.get("location"), to, from);
    assert.equal(auth.cookies.get("test-session")?.value, "refreshed", from);
  }
  const mistakesKeep = await proxy({ loggedIn: true })(request("/mistakes?tab=mistakes&subject=07_%E5%85%A7%E5%A4%96"));
  assert.equal(mistakesKeep.status, 200);
  assert.equal(mistakesKeep.headers.get("location"), null);
});

test("authenticated pages remain accessible and mock-site redirects retain the browser host", async () => {
  const authorized = await proxy({ loggedIn: true })(request("/mistakes"));
  assert.equal(authorized.status, 200);
  assert.equal(authorized.headers.get("location"), null);
  assert.equal(authorized.cookies.get("test-session")?.value, "refreshed");
  const mock = await proxy({ mock: true })(request("/subjects"));
  assert.equal(mock.headers.get("location"), "http://macbook-air.local:3000/mock-exam");
});


test("merged /tables/knowledge/<kb> redirects 307 to /tables/<tbl> and preserves query", async () => {
  const merged = await proxy()(request("/tables/knowledge/kb-abg-interpretation-777c1d75?returnTo=%2Fsearch%3Fq%3DABG"));
  assert.equal(merged.status, 307);
  assert.equal(
    merged.headers.get("location"),
    "http://macbook-air.local:3000/tables/tbl_acid_base_disorders?returnTo=%2Fsearch%3Fq%3DABG",
  );
  const kbOnly = await proxy()(request("/tables/knowledge/kb-unmerged-example-00000000"));
  assert.equal(kbOnly.status, 200);
  assert.equal(kbOnly.headers.get("location"), null);
});

test("proxy blocks /dev/* with HTTP 404 in production, allows in development, and leaves /admin/* untouched", async () => {
  let prodSupabaseCalls = 0;
  const prodProxy = load("src/proxy.ts", {
    "next/server": { NextResponse },
    "@/lib/route-validation": noopRouteValidation,
    "@/lib/routes": routes,
    "@/lib/site-redirect": redirects,
    "@/lib/site-mode": { isMockOnly: () => false },
    "@/lib/table-pairs": tablePairs,
    "@supabase/ssr": {
      createServerClient: () => {
        prodSupabaseCalls++;
        return { auth: { getClaims: async () => ({ data: { claims: null } }) } };
      },
    },
  }, { NODE_ENV: "production" }).proxy;

  for (const p of ["/dev", "/dev/ui", "/dev/favorites", "/dev/mistakes"]) {
    const res = await prodProxy(request(p));
    assert.equal(res.status, 404, `production ${p}`);
  }
  assert.equal(prodSupabaseCalls, 0, "production /dev/* must return 404 before Supabase auth");

  // /admin/* is untouched in production (proceeds normally through proxy)
  const adminRes = await prodProxy(request("/admin/reports"));
  assert.equal(adminRes.status, 200);
  assert.equal(prodSupabaseCalls, 1);

  // Development keeps /dev/* working as before
  const devRes = await proxy()(request("/dev/ui"));
  assert.equal(devRes.status, 200);
});

test("proxy ignores untrusted Host and preserves production request origin", () => {
  const foreign = new NextRequest("http://0.0.0.0:3000/mistakes", { headers: { host: "evil.example" } });
  assert.equal(redirects.redirectFromProxy("/", foreign).headers.get("location"), "http://0.0.0.0:3000/");
  const production = new NextRequest("https://quiz.example/mistakes", { headers: { host: "evil.example" } });
  assert.equal(redirects.redirectFromProxy("/", production).headers.get("location"), "https://quiz.example/");
});

test("all three Supabase clients set cookieOptions.secure only in production", async () => {
  for (const [env, expected] of [["development", false], ["production", true]]) {
    let seenProxy;
    const proxyMod = load("src/proxy.ts", {
      "next/server": { NextResponse },
      "@/lib/route-validation": noopRouteValidation,
      "@/lib/routes": routes,
      "@/lib/site-redirect": redirects,
      "@/lib/site-mode": { isMockOnly: () => false },
      "@/lib/table-pairs": tablePairs,
      "@supabase/ssr": {
        createServerClient: (_url, _key, options) => {
          seenProxy = options?.cookieOptions;
          return { auth: { getClaims: async () => ({ data: { claims: null } }) } };
        },
      },
    }, { NODE_ENV: env });
    await proxyMod.proxy(request("/"));
    assert.equal(seenProxy?.secure, expected, `proxy (${env})`);

    let seenServer;
    const serverMod = load("src/lib/supabase-server.ts", {
      "next/headers": { cookies: async () => ({ getAll: () => [], set: () => {} }) },
      "@supabase/ssr": {
        createServerClient: (_url, _key, options) => {
          seenServer = options?.cookieOptions;
          return {};
        },
      },
    }, { NODE_ENV: env });
    await serverMod.createClient();
    assert.equal(seenServer?.secure, expected, `supabase-server (${env})`);

    let seenBrowser;
    const browserMod = load("src/lib/supabase.ts", {
      "@supabase/ssr": {
        createBrowserClient: (_url, _key, options) => {
          seenBrowser = options?.cookieOptions;
          return {};
        },
      },
    }, { NODE_ENV: env });
    browserMod.createClient();
    assert.equal(seenBrowser?.secure, expected, `supabase (${env})`);
  }
});

test("proxy degrades gracefully on getClaims rejection or error without returning 500", async () => {
  const failingProxy = load("src/proxy.ts", {
    "next/server": { NextResponse },
    "@/lib/route-validation": noopRouteValidation,
    "@/lib/routes": routes,
    "@/lib/site-redirect": redirects,
    "@/lib/site-mode": { isMockOnly: () => false },
    "@/lib/table-pairs": tablePairs,
    "@supabase/ssr": {
      createServerClient: () => ({
        auth: {
          getClaims: async () => {
            throw new Error("Supabase network timeout");
          },
        },
      }),
    },
  }).proxy;

  // Public page degrades to unauthenticated and continues rendering (200)
  const pub = await failingProxy(request("/subjects"));
  assert.equal(pub.status, 200);
  assert.equal(pub.headers.get("location"), null);

  // Protected page fails closed and redirects to login instead of 500
  const prot = await failingProxy(request("/mistakes"));
  assert.equal(prot.status, 307);
  assert.equal(prot.headers.get("location"), "http://macbook-air.local:3000/?next=%2Fmistakes");
});

test("proxy degrades gracefully on getClaims timeout without unhandled rejections", async () => {
  let rejectLate;
  const slowProxy = load(
    "src/proxy.ts",
    {
      "next/server": { NextResponse },
      "@/lib/route-validation": noopRouteValidation,
      "@/lib/routes": routes,
      "@/lib/site-redirect": redirects,
      "@/lib/site-mode": { isMockOnly: () => false },
      "@/lib/table-pairs": tablePairs,
      "@supabase/ssr": {
        createServerClient: () => ({
          auth: {
            getClaims: () =>
              new Promise((_resolve, reject) => {
                rejectLate = reject;
              }),
          },
        }),
      },
    },
    {},
    {
      setTimeout: (fn) => setTimeout(fn, 15),
    },
  ).proxy;

  const pub = await slowProxy(request("/subjects"));
  assert.equal(pub.status, 200);
  // Late rejection after timeout must not trigger unhandledRejection
  rejectLate(new Error("late abort"));
  await new Promise((r) => setTimeout(r, 20));
});

test("proxy adds X-Robots-Tag: noindex, nofollow for workers.dev, exam.rnhighpass.com, and mock mode only", async () => {
  const mainProxyMod = load("src/proxy.ts", {
    "next/server": { NextResponse },
    "@/lib/route-validation": noopRouteValidation,
    "@/lib/routes": routes,
    "@/lib/site-redirect": redirects,
    "@/lib/site-mode": { isMockOnly: () => false },
    "@/lib/table-pairs": tablePairs,
    "@supabase/ssr": {
      createServerClient: () => ({ auth: { getClaims: async () => ({ data: { claims: null } }) } }),
    },
  });

  // Helper checks
  assert.equal(mainProxyMod.shouldNoindexHost("rnhighpass-quiz.jimmyni312.workers.dev"), true);
  assert.equal(mainProxyMod.shouldNoindexHost("abc123-rnhighpass-quiz.jimmyni312.workers.dev:443"), true);
  assert.equal(mainProxyMod.shouldNoindexHost("exam.rnhighpass.com"), true);
  assert.equal(mainProxyMod.shouldNoindexHost("EXAM.RNHIGHPASS.COM:443"), true);
  assert.equal(mainProxyMod.shouldNoindexHost("quiz.rnhighpass.com"), false);
  assert.equal(mainProxyMod.shouldNoindexHost("rnhighpass.com"), false);
  assert.equal(mainProxyMod.shouldNoindexHost("fakeworkers.dev"), false);
  assert.equal(mainProxyMod.shouldNoindexHost("localhost:3200"), false);

  // *.workers.dev public page & redirect both get X-Robots-Tag
  const workersReq = new NextRequest("https://rnhighpass-quiz.jimmyni312.workers.dev/subjects", {
    headers: { host: "rnhighpass-quiz.jimmyni312.workers.dev" },
  });
  const workersRes = await mainProxyMod.proxy(workersReq);
  assert.equal(workersRes.status, 200);
  assert.equal(workersRes.headers.get("x-robots-tag"), "noindex, nofollow");

  const workersProtectedRes = await mainProxyMod.proxy(
    new NextRequest("https://preview-123.jimmyni312.workers.dev/mistakes", {
      headers: { host: "preview-123.jimmyni312.workers.dev" },
    }),
  );
  assert.equal(workersProtectedRes.status, 307);
  assert.equal(workersProtectedRes.headers.get("x-robots-tag"), "noindex, nofollow");

  // exam.rnhighpass.com host gets X-Robots-Tag even if isMockOnly() is false
  const examHostRes = await mainProxyMod.proxy(
    new NextRequest("https://exam.rnhighpass.com/mock-exam", {
      headers: { host: "exam.rnhighpass.com" },
    }),
  );
  assert.equal(examHostRes.headers.get("x-robots-tag"), "noindex, nofollow");

  // isMockOnly() always gets X-Robots-Tag (both /mock-exam 200 and non-mock redirect 307)
  const mockProxy = proxy({ mock: true });
  const mockOk = await mockProxy(new NextRequest("https://quiz.rnhighpass.com/mock-exam", { headers: { host: "quiz.rnhighpass.com" } }));
  assert.equal(mockOk.status, 200);
  assert.equal(mockOk.headers.get("x-robots-tag"), "noindex, nofollow");
  const mockRedirect = await mockProxy(new NextRequest("https://quiz.rnhighpass.com/subjects", { headers: { host: "quiz.rnhighpass.com" } }));
  assert.equal(mockRedirect.status, 307);
  assert.equal(mockRedirect.headers.get("x-robots-tag"), "noindex, nofollow");

  // Main production host quiz.rnhighpass.com does NOT get X-Robots-Tag from proxy
  const prodMainRes = await mainProxyMod.proxy(
    new NextRequest("https://quiz.rnhighpass.com/subjects", {
      headers: { host: "quiz.rnhighpass.com" },
    }),
  );
  assert.equal(prodMainRes.status, 200);
  assert.equal(prodMainRes.headers.get("x-robots-tag"), null);
});

test("proxy validates dynamic routes against static indexes before Supabase and keeps /k/* auth-free", async () => {
  let supabaseCalls = 0;
  const validatingProxy = load("src/proxy.ts", {
    "next/server": { NextResponse },
    "@/lib/route-validation": routeValidation,
    "@/lib/routes": routes,
    "@/lib/site-redirect": redirects,
    "@/lib/site-mode": { isMockOnly: () => false },
    "@/lib/table-pairs": tablePairs,
    "@supabase/ssr": {
      createServerClient: () => {
        supabaseCalls++;
        return { auth: { getClaims: async () => ({ data: { claims: null } }) } };
      },
    },
  }).proxy;

  // Invalid dynamic routes rewrite to /__not-found without hitting Supabase
  for (const bad of [
    "/exams/999-1/BM",
    "/chapters/999999",
    "/chapters/abc",
    "/subjects/nonexistent",
    "/tables/nonexistent",
    "/diseases/%E4%B8%8D%E5%AD%98%E5%9C%A8",
    "/k/nonexistent-slug",
    "/mock-exam/999-1/BM",
  ]) {
    const res = await validatingProxy(request(bad));
    assert.equal(
      res.headers.get("x-middleware-rewrite"),
      "http://0.0.0.0:3000/__not-found",
      `expected 404 rewrite for ${bad}`,
    );
  }
  assert.equal(supabaseCalls, 0, "invalid dynamic routes must not call Supabase");

  // Valid /k/<slug> passes through with 0 Supabase calls
  const validK = await validatingProxy(request("/k/heart-failure"));
  assert.equal(validK.status, 200);
  assert.equal(validK.headers.get("x-middleware-rewrite"), null);
  assert.equal(supabaseCalls, 0, "valid /k/<slug> must not call Supabase");

  // Valid dynamic routes pass through normally (no rewrite)
  for (const good of [
    "/exams/114-1/BM",
    "/exams/106-2m/BM",
    "/exams/106-2-makeup/BM",
    "/chapters/423",
    "/subjects/07_%E5%85%A7%E5%A4%96",
    "/tables/tbl_acid_base_disorders",
    "/diseases/B%E5%9E%8B%E8%82%9D%E7%82%8E",
    "/mock-exam/114-1/BM",
  ]) {
    const res = await validatingProxy(request(good));
    assert.equal(res.headers.get("x-middleware-rewrite"), null, `expected pass-through for ${good}`);
  }
});

test("18c #11: proxy preserves SDK no-cache headers and sets private, no-store on every auth-cookie branch", async () => {
  const sdkHeaders = {
    "Cache-Control": "private, no-cache, no-store, must-revalidate, max-age=0",
    Expires: "0",
    Pragma: "no-cache",
  };

  function makeProxy(behavior) {
    return load("src/proxy.ts", {
      "next/server": { NextResponse },
      "@/lib/route-validation": noopRouteValidation,
      "@/lib/routes": routes,
      "@/lib/site-redirect": redirects,
      "@/lib/site-mode": { isMockOnly: () => false },
      "@/lib/table-pairs": tablePairs,
      "@supabase/ssr": {
        createServerClient: (_url, _key, opts) => ({
          auth: {
            getClaims: async () => {
              if (behavior.setCookies) {
                opts.cookies.setAll(
                  [{ name: "sb-auth-token", value: "tok-1", options: { path: "/" } }],
                  behavior.headers ?? {},
                );
              }
              if (behavior.secondSetEmptyHeaders) {
                opts.cookies.setAll(
                  [{ name: "sb-auth-token-2", value: "tok-2", options: { path: "/" } }],
                  {},
                );
              }
              return { data: { claims: behavior.loggedIn ? { sub: "u1" } : null } };
            },
          },
        }),
      },
    }).proxy;
  }

  // 1. Pass-through with SDK headers (and 2nd setAll passing empty headers)
  const passRes = await makeProxy({
    setCookies: true,
    headers: sdkHeaders,
    secondSetEmptyHeaders: true,
    loggedIn: true,
  })(request("/subjects"));
  assert.equal(passRes.status, 200);
  assert.ok(passRes.headers.get("cache-control")?.includes("private"));
  assert.ok(passRes.headers.get("cache-control")?.includes("no-store"));
  assert.equal(passRes.headers.get("expires"), "0");
  assert.equal(passRes.headers.get("pragma"), "no-cache");

  // 2. Pass-through when setAll writes cookies WITHOUT SDK headers -> fallback private, no-store
  const fallbackRes = await makeProxy({
    setCookies: true,
    headers: {},
    loggedIn: true,
  })(request("/subjects"));
  assert.equal(fallbackRes.headers.get("cache-control"), "private, no-store");

  // 3. Legacy mistakes redirect carries refreshed cookies + SDK no-cache headers
  const legacyRes = await makeProxy({
    setCookies: true,
    headers: sdkHeaders,
    loggedIn: true,
  })(request("/mistakes?tab=favorites"));
  assert.equal(legacyRes.status, 307);
  assert.ok(legacyRes.headers.get("location")?.endsWith("/favorites?tab=questions"));
  assert.ok(legacyRes.headers.get("cache-control")?.includes("private"));
  assert.ok(legacyRes.headers.get("cache-control")?.includes("no-store"));
  assert.equal(legacyRes.headers.get("pragma"), "no-cache");
  assert.ok(legacyRes.cookies.get("sb-auth-token"));

  // 4. Protected-path redirect carries refreshed cookies + private, no-store
  const protectedRes = await makeProxy({
    setCookies: true,
    headers: sdkHeaders,
    loggedIn: false,
  })(request("/stats"));
  assert.equal(protectedRes.status, 307);
  assert.ok(protectedRes.headers.get("cache-control")?.includes("private"));
  assert.ok(protectedRes.headers.get("cache-control")?.includes("no-store"));
  assert.equal(protectedRes.headers.get("expires"), "0");
  assert.ok(protectedRes.cookies.get("sb-auth-token"));

  // 5. Public request without auth cookies does NOT add Cache-Control: private, no-store
  const publicRes = await makeProxy({
    setCookies: false,
    loggedIn: false,
  })(request("/subjects"));
  assert.equal(publicRes.status, 200);
  assert.equal(publicRes.headers.get("cache-control"), null);
});

test("18c #11: supabase-server and OAuth callback carry SDK no-cache headers and private, no-store", async () => {
  const sdkHeaders = {
    "Cache-Control": "private, no-cache, no-store, must-revalidate, max-age=0",
    Expires: "0",
    Pragma: "no-cache",
  };
  const writtenCookies = [];
  const supabaseServer = load("src/lib/supabase-server.ts", {
    "next/headers": {
      cookies: async () => ({
        getAll: () => [],
        set: (name, value, options) => writtenCookies.push({ name, value, options }),
      }),
    },
    "@supabase/ssr": {
      createServerClient: (_url, _key, opts) => ({
        auth: {
          exchangeCodeForSession: async (code) => {
            if (code === "good") {
              opts.cookies.setAll(
                [{ name: "sb-access-token", value: "abc", options: { path: "/" } }],
                sdkHeaders,
              );
              return { error: null };
            }
            return { error: new Error("bad_code") };
          },
        },
      }),
    },
  });

  const GET = callback(null, supabaseServer);

  const okRes = await GET(request("/auth/callback?code=good&next=%2Fplan"));
  assert.equal(okRes.status, 307);
  assert.equal(okRes.headers.get("location"), "/plan");
  assert.ok(okRes.headers.get("cache-control")?.includes("private"));
  assert.ok(okRes.headers.get("cache-control")?.includes("no-store"));
  assert.equal(okRes.headers.get("expires"), "0");
  assert.equal(okRes.headers.get("pragma"), "no-cache");
  assert.equal(writtenCookies.length, 1);

  const failRes = await GET(request("/auth/callback?code=bad"));
  assert.equal(failRes.status, 307);
  assert.equal(failRes.headers.get("location"), "/?error=auth");
  assert.ok(failRes.headers.get("cache-control")?.includes("private"));
  assert.ok(failRes.headers.get("cache-control")?.includes("no-store"));
});
