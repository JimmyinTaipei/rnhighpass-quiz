// 僅限本機正式建置。用獨立端口的 Auth / admins 替身，應用端無特殊驗權邏輯。
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { once } from "node:events";
import { readFileSync, readdirSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const host = "127.0.0.1";
const base = "http://" + host + ":3500";
const mock = "http://" + host + ":3581";
const uid = "00000000-0000-4000-8000-000000000001";
const user = { id: uid, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {} };
const requests = [];
const events = [];
const server = createServer((req, res) => {
  const path = new URL(req.url, mock).pathname;
  requests.push(req.method + " " + path);
  const token = req.headers.authorization;
  res.setHeader("content-type", "application/json");
  if (req.method === "POST" && path === "/rest/v1/rpc/record_answer_events" && token === "Bearer member-test") {
    let body = "";
    req.on("data", data => { body += data; });
    req.on("end", () => {
      const { rows } = JSON.parse(body);
      events.push(...rows);
      res.end(JSON.stringify(rows.map(({ k }) => ({ k, status: "ok" }))));
    });
    return;
  }
  if (req.method !== "GET") { res.writeHead(403); res.end("{}"); return; }
  if (path === "/auth/v1/user") {
    if (!["Bearer admin-test", "Bearer member-test"].includes(token)) res.writeHead(401);
    res.end(JSON.stringify(user));
  } else if (path === "/rest/v1/admins") {
    res.end(JSON.stringify(token === "Bearer admin-test" ? [{ user_id: uid }] : []));
  } else res.end("[]");
});
function cookie(role, dev = true) {
  const data = { user, access_token: role + "-test", refresh_token: "local", token_type: "bearer",
    expires_in: 3600, expires_at: Math.floor(Date.now()/1000) + 3600 };
  return (dev ? "devmode=1; " : "") + "sb-127-auth-token=base64-" + Buffer.from(JSON.stringify(data)).toString("base64url");
}

async function request(path, cookies, rsc = false, status = 200, privateResponse = true) {
  const res = await fetch(base + path, { headers: { cookie: cookies, ...(rsc ? { RSC: "1" } : {}) } });
  const body = await res.text();
  assert.equal(res.status, status, path + " " + res.status);
  if (privateResponse) {
    assert.match(res.headers.get("cache-control"), /private.*no-store/, path);
    assert.equal(res.headers.has("set-cookie"), false, path);
  }
  return body;
}
const approved = JSON.parse(readFileSync("content/chapter-reading/approved.json")).chapters;
async function verifyPublicRoutes() {
  const { chapters } = JSON.parse(readFileSync("public/content-data/meta.json"));
  const subjects = new Set(chapters.map(c => c.subject_id));
  if (process.argv.includes("--admin-only")) {
    assert.deepEqual(Object.keys(approved), chapters.filter(c => c.subject_id === "06_行政").map(c => String(c.id)).sort());
  }
  for (const auth of ["", cookie("member", false)]) {
    for (const subject of subjects) {
      const page = await request("/subjects/" + encodeURIComponent(subject), auth, false, 200, false);
      assert.equal(page.match(/data-reading-ready="true"/g)?.length ?? 0,
        chapters.filter(c => c.subject_id === subject && approved[c.id]).length, subject);
    }
    async function checkChapter({ id }) {
      const route = "/chapters/" + id;
      const html = await request(route, auth, false, 200, false);
      const quiz = await request(route + "?view=quiz", auth, false, 200, false);
      assert.equal(quiz.includes(uid), !!auth, route);
      assert.equal(html.includes('data-chapter-reading=""'), !!approved[id], route);
      assert(!quiz.includes('data-chapter-reading=""'));
      if (approved[id]) {
        const m = JSON.parse(readFileSync("public/chapter-reading/" + id + "/" + approved[id].revision + "/manifest.json"));
        assert(html.includes(m.sourceDigest));
        const header = html.split('data-chapter-reading=""')[1].split("</header>")[0];
        assert(header.includes("<h1") && !header.includes("考點總覽"), route);
        assert(quiz.includes('href="' + route + '#cr-' + id + '-section-'), route);
        const last = m.sections.at(-1);
        await request("/api/chapter-reading/" + id + "/" + last.group + "?published=1&digest=" + m.sourceDigest, auth);
      } else {
        assert(html.includes("data-legacy-chapter") && !quiz.includes("讀本章：") && !quiz.includes("原文出處"), route);
      }
    }
    for (let i = 0; i < chapters.length; i += 4) await Promise.all(chapters.slice(i, i + 4).map(checkChapter));
    console.log(auth ? "一般會員" : "未登入", subjects.size, "科", chapters.length, "章，公開", Object.keys(approved).length);
  }
}

async function verify() {
  const files = ["public/knowledge-data/search.json", "public/quiz-index.json",
    ...readdirSync(".next/static", { recursive: true }).filter(f => f.endsWith(".js")).map(f => ".next/static/" + f)];
  for (const id of [390,403]) {
    const m = JSON.parse(readFileSync("src/lib/chapter-reading/generated/" + id + "/manifest.json"));
    const path = "/chapters/" + id;
    for (const file of approved[id] ? [] : files) {
      const bytes = readFileSync(file);
      for (const marker of [m.sourceDigest, m.revision, m.sections[0].id]) assert(!bytes.includes(marker), "私稿外流 " + file);
    }
    await request("/chapter-reading/" + id + "/" + m.revision + "/manifest.json", "", false, approved[id] ? 200 : 404, false);
    const api = "/api/chapter-reading/" + id + "/";
    const query = "?digest=" + m.sourceDigest;
    const first = m.sections[0].key;
    const s = m.sections.find(s => s.practiceIds.length);
    const practice = api + s.key + query + "&practice=1";
    for (const rsc of [false,true]) {
      const body = await request(path, cookie("admin"), rsc);
      assert(body.includes(m.sourceDigest), "缺私稿 " + body.slice(-240));
      if (!rsc) assert(body.split('data-chapter-reading=""')[1].split("</header>")[0].includes("考點總覽"));
      assert(!body.includes("explanation_text"), "首屏不應夾帶題卡");
      for (const auth of ["", "devmode=1", cookie("member"), cookie("admin",false)]) {
        const legacy = await request(path + "?view=map&previewReading=1", auth, rsc);
        assert.equal(legacy.includes(m.sourceDigest), !!approved[id]);
        assert(!legacy.includes("預覽不寫入帳號與本機紀錄"));
        assert(legacy.includes("data-legacy-chapter"));
        await request(api + first + query, auth, rsc, 404);
        await request(practice, auth, rsc, 404);
      }
    }
    await request(api + first + query + "&check=1", cookie("admin"), false, 204);
    await request(api + first + query + "&check=1", cookie("member"), false, 404);
    const normal = await request(path + "?view=map&legacy=1", cookie("admin"), false, 200, false);
    assert(normal.includes("data-legacy-chapter") && !normal.includes(m.sourceDigest));
    for (const group of m.sections.filter(s => !s.parent)) {
      const chunk = JSON.parse(await request(api + group.key + query, cookie("admin")));
      assert.equal(chunk.sourceDigest, m.sourceDigest);
    }
    for (const section of m.sections.filter(s => s.practiceIds.length)) {
      const data = JSON.parse(await request(api + section.key + query + "&practice=1", cookie("admin")));
      assert.deepEqual(data.questions.map(q => q.id).sort(), [...section.practiceIds].sort());
      assert(data.questions.every(q => q.explanation_text || q.correct_reason));
    }
    await request(api + first + "?digest=old", cookie("admin"), false, 404);
    await request(api + "constructor" + query, cookie("admin"), false, 404);
    const filtered = await request(path + "?from=115-3&to=115-3", cookie("admin"));
    assert(!filtered.includes(s.practiceIds[0]));
    const direct = await request(path, "", false, 200, false);
    assert.equal(direct.includes(m.sourceDigest), !!approved[id]);
    const quiz = await request(path + "?view=quiz", "", false, 200, false);
    assert(!quiz.includes(m.sourceDigest));
    const devQuiz = await request(path + "?view=quiz", cookie("admin"), false, 200, false);
    assert(devQuiz.includes("讀本章：") && devQuiz.includes("原文出處"));
    for (const section of m.sections) {
      if (section.main.length) assert(quiz.includes('id="topic-' + section.topicId + '"'));
      if (section.cross.length && section.parent) assert(quiz.includes('id="topic-' + section.topicId + '-cross"'));
    }
    console.log("通過", id, "HTML、RSC、分段、精選題、題組定位及拒絕");
  }
  for (const rsc of [true,false]) {
    const empty = await request("/chapters/391?view=map&previewReading=1", cookie("admin"), rsc);
    assert(empty.includes("尚無預覽稿"));
  }
  assert.deepEqual([...new Set(requests.filter(r => !r.startsWith("GET ")))], [], "替身收到非讀取請求");
  const quiz = "/chapters/390?view=quiz";
  const target = "105-2_FA_012";
  for (const rsc of [false,true]) {
    const narrow = await request(quiz + "&from=106-1", "", rsc, 200, false);
    const withOne = await request(quiz + "&from=106-1&focus=" + target, "", rsc, 200, false);
    assert(!narrow.includes('"question-' + target + '"'));
    assert(withOne.includes("question-" + target));
    assert(withOne.includes("暫時顯示"));
    const normal = await request(quiz + "&focus=" + target, "", rsc, 200, false);
    assert(!normal.includes("暫時顯示"));
    const disabled = await request(quiz + "&focus=105-1_FA_011", "", rsc, 200, false);
    assert(disabled.includes("未勾選的跨章題"));
    const other = await request(quiz + "&focus=113-1_FA_038", "", rsc, 200, false);
    assert(other.includes("看原卷") && !other.includes("question-113-1_FA_038"));
    const duplicate = await request(quiz + "&from=106-1&focus=" + target + "&focus=" + target, "", rsc, 200, false);
    assert(!duplicate.includes("暫時顯示"));
  }
  console.log("唯讀替身", [...new Set(requests)]);
}
const fixture = process.argv.includes("--fixture")
  ? (await import("./lib/chapter-public-fixture.mjs")).createFixture() : null;
server.listen(3581, host);
await once(server, "listening");
const next = spawn(process.execPath, [resolve("node_modules/next/dist/bin/next"), fixture ? "dev" : "start", "-H", host, "-p", "3500"], {
  cwd: fixture?.dir,
  env: { ...process.env, NODE_OPTIONS: "--import=" + new URL("./lib/chapter-reading-d1-fixture.mjs", import.meta.url).href, NEXT_PUBLIC_SUPABASE_URL: mock, NEXT_PUBLIC_SUPABASE_ANON_KEY: "local-test" }, stdio: "inherit",
});
try {
  for (let i = 0; i < 100; i++) {
    if (next.exitCode != null) throw new Error("Next 啟動失敗");
    if (await fetch(base + "/robots.txt").catch(() => null)) break;
    await sleep(150);
  }
  if (!fixture) {
    const save = process.argv.indexOf("--save-html");
    const compare = process.argv.indexOf("--compare-html");
    if (save >= 0 || compare >= 0) {
      assert.deepEqual(approved, {});
      await snapshot(process.argv[Math.max(save, compare) + 1], compare >= 0);
    } else if (!process.argv.includes("--links-shots")) await verifyPublicRoutes();
    if (save < 0 && !process.argv.includes("--links-shots")) await verify();
    if (process.argv.includes("--links-shots")) {
      const { linkShots } = await import("./lib/chapter-link-shots.mjs");
      await linkShots(base, cookie("admin"));
    }
  }
  else {
    for (const id of [390,397,400]) {
      const route = "/chapters/" + id;
      for (const rsc of [false,true]) {
        for (const mode of ["?view=map&legacy=1","?view=quiz",""]) {
          const start = Date.now();
          const body = await request(route+mode,"",rsc,200,false);
          if (!mode) {
            assert(body.includes("test-"+id));
            if (!rsc) assert(body.split('data-chapter-reading=""')[1].split("</header>")[0].includes("考點總覽"));
      assert(!body.includes("explanation_text"));
          }
          console.log("fixture",id,mode,rsc ? "RSC" : "HTML",Buffer.byteLength(body),Date.now()-start);
        }
      }
    }
  }
  if (process.argv.includes("--r3")) {
    const { answerShots } = await import("./lib/chapter-answer-shots.mjs");
    await answerShots(base, cookie("member", false), process.argv.includes("--fixture"));
    assert.equal(events.length, 1, JSON.stringify(events));
    assert.equal(events[0].c, false);
    assert.equal(events[0].q, "105-2_FA_012");
    console.log("單次錯答事件通過", events.length);
  }
  if (process.argv.includes("--shots")) {
    const { screenshots } = await import("./lib/chapter-reading-shots.mjs");
    await screenshots(base, cookie("admin"));
  }
} finally {
  next.kill("SIGTERM");
  server.close();
  if (fixture) {
    if (next.exitCode === null && !next.signalCode) await once(next,"exit");
    fixture.cleanup();
  }
}

// 比對兩次正式建置的頁面 HTML，排除 Next 串流腳本、資源雜湊與計時標記。
async function snapshot(file, compare) {
  const { createHash } = await import("node:crypto");
  const { writeFileSync } = await import("node:fs");
  const { chapters } = JSON.parse(readFileSync("public/content-data/meta.json"));
  const paths = [...new Set(chapters.map(c => "/subjects/" + encodeURIComponent(c.subject_id))),
    ...chapters.flatMap(c => ["", "?view=quiz", "?view=map&legacy=1"].map(q => "/chapters/" + c.id + q))];
  const hashes = {};
  const previous = compare && JSON.parse(readFileSync(file));
  for (const role of ["guest", "member"]) {
    async function check(path) {
      const html = await request(path, role === "guest" ? "" : cookie(role, false), false, 200, false);
      if (path.endsWith("?view=quiz")) assert.equal(html.includes(uid), role === "member", role + path);
      const body = html.slice(html.indexOf("<body")).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "")
        .replace(/<link\b[^>]*>/g, "").replace(/<!--[^]*?-->/g, "");
      assert(body.length > 100 && !body.includes("讀本章：") && !body.includes("data-chapter-reading-preview"));
      const key = role + path;
      hashes[key] = createHash("sha256").update(body).digest("hex");
      if (compare) assert.equal(hashes[key], previous[key], key);
    }
    for (let i = 0; i < paths.length; i += 4) await Promise.all(paths.slice(i, i + 4).map(check));
    console.log("空清單 HTML", role, paths.length);
  }
  if (!compare) writeFileSync(file, JSON.stringify(hashes));
  else assert.deepEqual(hashes, previous);
}
