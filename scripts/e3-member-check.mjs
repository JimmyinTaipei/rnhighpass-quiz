#!/usr/bin/env node
/**
 * Node 22+. 只用獨立測試設定檔，使用者手動登入後才連接，不存登入資訊。
 * node scripts/e3-member-check.mjs <本機 CDP port> <步驟> [站點 origin]（或設 E3_BASE_URL）
 * 9.1–9.8、7.1–7.10、guest、3.9 每次選一項。9.2 可能登出，建議最後跑。
 * 測驗、收藏、取消標記會透過 UI 寫入測試帳號。9.1 準備 9.3/4 的資料。
 * 不給步驟可逐行操作，例如 /stats | state 或 off | note | on。Ctrl-D 結束。
 * state 印出路徑、Y、標題、返回/離開位置、對話框數、載入指標數。
 * CHECK、按鈕找不到或中斷時核對畫面。動態題序、捲動和文案須人工判讀。
 */
import fs from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { createInterface } from "node:readline";
const base = new URL(process.argv[4] || process.env.E3_BASE_URL || "https://quiz.rnhighpass.com").origin,
  port = Number(process.argv[2]);
if (!Number.isInteger(port) || port < 1 || port > 65535)
  throw Error("需要獨立 Chrome 的 CDP port");
const root =
  "../e3-截圖-astra-" +
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Taipei" });
fs.mkdirSync(root, { recursive: true });
const out = fs.mkdtempSync(root + "/run-");
console.log(out);
const targets = async () =>
  (
    await (await fetch("http://127.0.0.1:" + port + "/json/list")).json()
  ).filter((t) => t.type === "page" && t.url.startsWith(base + "/"));
function createCdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let nextId = 1;
  const pending = new Map();
  const consoleErrors = [],
    requests = [];
  const exceptions = [];

  const ready = new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve);
    ws.addEventListener("error", reject);
  });

  ws.addEventListener("message", (event) => {
    const msg = JSON.parse(event.data);
    if (msg.method === "Network.requestWillBeSent") {
      const u = new URL(msg.params.request.url);
      if (/\.supabase\.(co|in)$/.test(u.hostname)) requests.push("supabase");
    }
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (
      msg.method === "Runtime.consoleAPICalled" &&
      msg.params?.type === "error"
    ) {
      consoleErrors.push(
        msg.params.args.map((a) => a.value ?? a.description).join(" "),
      );
    } else if (
      msg.method === "Log.entryAdded" &&
      msg.params.entry.level === "error"
    ) {
      consoleErrors.push(msg.params.entry.text);
    } else if (msg.method === "Runtime.exceptionThrown") {
      exceptions.push(
        msg.params.exceptionDetails.exception?.description ||
          msg.params.exceptionDetails.text,
      );
    }
  });

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(Error("CDP 逾時 " + method));
      }, 45000);
      pending.set(id, {
        resolve: (v) => {
          clearTimeout(timer);
          resolve(v);
        },
        reject: (e) => {
          clearTimeout(timer);
          reject(e);
        },
      });
      ws.send(JSON.stringify({ id, method, params }));
    });

  const evalJs = async (expression) => {
    const res = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`JS 執行失敗：${JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result?.value;
  };

  const goto = async (fullUrl, waitMs) => {
    await send("Page.navigate", { url: fullUrl });
    await new Promise((r) => setTimeout(r, 900));
    await evalJs(`new Promise(r => {
      if (document.readyState === 'complete') r();
      else window.addEventListener('load', r, { once: true });
    })`);
    await new Promise((r) => setTimeout(r, waitMs));
  };

  return {
    requests,
    ready,
    send,
    evalJs,
    goto,
    consoleErrors,
    exceptions,
    close: () => ws.close(),
  };
}
const tabs = [];
async function attach(t) {
  if (!t) throw Error("未找到指定測試站");
  const c = createCdp(t.webSocketDebuggerUrl);
  tabs.push(c);
  await c.ready;
  for (const m of ["Runtime", "Page", "Log", "Network"])
    await c.send(m + ".enable");
  await c.send("Network.setBlockedURLs", {
    urls: ["*/api/ai/*", "*ecpay.com.tw*", "*docs.google.com/forms*"],
  });
  await size(c, 1440);
  return c;
}
function size(c, width) {
  return c.send("Emulation.setDeviceMetricsOverride", {
    width,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
}
const pages = await targets();
let c = await attach(pages.find((t) => t.url === base + "/stats") || pages[0]);
const send = (m, p) => c.send(m, p);
const js = (exp) =>
  c.evalJs(`(()=>{if(location.origin!==${JSON.stringify(base)})throw Error('站外')
 const all=s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length&&!e.closest('[inert]'))
 const main=document.querySelector('main'), btn=all('button,a,summary,[role=button]'),lab=e=>e.innerText?.trim()||e.ariaLabel||e.title||''
 return (${exp})})()`);
const net = (mode) =>
  send("Network.emulateNetworkConditions", {
    offline: mode === "off",
    latency: mode === "slow" ? 2000 : 0,
    downloadThroughput: mode === "slow" ? 50000 : -1,
    uploadThroughput: mode === "slow" ? 50000 : -1,
  });
async function shot(name) {
  const top = name.startsWith("header");
  const { data } = await send("Page.captureScreenshot", {
    format: "jpeg",
    quality: 82,
    clip: {
      x: top
        ? 0
        : (await js(
              "location.pathname.startsWith('/mock-exam')||innerWidth<1024",
            ))
          ? 0
          : 255,
      y: await js("scrollY"),
      width: top
        ? 1440
        : await js(
            "innerWidth-(location.pathname.startsWith('/mock-exam')||innerWidth<1024?0:255)",
          ),
      height: top ? 270 : 890,
      scale: 1,
    },
  });
  fs.writeFileSync(out + "/" + name + ".jpg", Buffer.from(data, "base64"));
}
async function run(line) {
  for (const a of line.trim().split(" | ")) {
    const [k, ...rest] = a.split(" "),
      v = rest.join(" "),
      q = JSON.stringify(v);
    if (
      ["shot", "screen", "history"].includes(k) &&
      !/^[-a-zA-Z0-9_]+$/.test(v)
    )
      throw Error("檔名");
    if (k.startsWith("/")) {
      if (new URL(a, base).origin !== base) throw Error("站外");
      await c.goto(base + a, 1200);
    } else if (k === "new") {
      if (!v.startsWith("/") || new URL(v, base).origin !== base)
        throw Error("站外");
      const { targetId } = await send("Target.createTarget", { url: base + v });
      await wait(1800);
      c = await attach((await targets()).find((t) => t.id === targetId));
    } else if (k === "tab") {
      c = tabs[+v];
      await send("Page.bringToFront");
      await wait(400);
    } else if (["off", "on", "slow"].includes(k)) await net(k);
    else if (k === "wait") await wait(+v);
    else if (k === "size") await size(c, +v);
    else if (k === "shot") await shot(v);
    else if (k === "back") {
      await js("history.back()");
      await wait(1500);
    } else if (k === "reload") {
      await send("Page.reload");
      await wait(2500);
    } else if (k === "esc") {
      for (const type of ["rawKeyDown", "keyUp"])
        await send("Input.dispatchKeyEvent", {
          type,
          key: "Escape",
          code: "Escape",
          windowsVirtualKeyCode: 27,
        });
      await wait(400);
    } else if (
      k === "info" &&
      (await js("!/^\\/(me|settings|auth|favorites)/.test(location.pathname)"))
    )
      console.log(
        await js(
          `[location.pathname+location.search,scrollY,btn.some(e=>lab(e)==='登出'),main?.innerText.slice(0,${+v || 350})]`,
        ),
      );
    else if (k === "buttons")
      console.log(
        await js(
          `btn.filter(e=>main?.contains(e)||e.closest('dialog,[role=dialog]')).map(e=>lab(e).slice(0,28)).filter(t=>new RegExp(${q}).test(t)).slice(0,35)`,
        ),
      );
    else if (k === "msg")
      console.log(
        await js(
          `document.body.innerText.split('\\n').filter(t=>new RegExp(${q}).test(t)).slice(0,10)`,
        ),
      );
    else if (k === "count") console.log(c.requests.splice(0));
    else if (k === "screen") {
      if ((await c.evalJs("location.protocol")) !== "chrome-error:")
        throw Error("僅允許 Chrome 錯誤頁全圖");
      const { data } = await send("Page.captureScreenshot", {
        format: "jpeg",
        quality: 82,
      });
      fs.writeFileSync(out + "/" + v + ".jpg", Buffer.from(data, "base64"));
    } else if (k === "guest") {
      const version = await (
        await fetch("http://127.0.0.1:" + port + "/json/version")
      ).json();
      const browser = createCdp(version.webSocketDebuggerUrl);
      await browser.ready;
      try {
        const { browserContextId } = await browser.send(
          "Target.createBrowserContext",
          { disposeOnDetach: false },
        );
        const { targetId } = await browser.send("Target.createTarget", {
          browserContextId,
          url: base + "/subjects",
        });
        await wait(2300);
        c = await attach((await targets()).find((t) => t.id === targetId));
      } finally {
        browser.close();
      }
    } else if (k === "jump") {
      await js(
        `(()=>{const e=all('select[aria-label^=跳到]')[0];e.selectedIndex=${Number(v) - 1};e.dispatchEvent(new Event('change',{bubbles:true}))})()`,
      );
      await wait(500);
    } else if (k === "long") {
      await c.goto(base + "/search?q=" + "護理".repeat(300), 1600);
    } else if (k === "history") {
      for (let i = 0; i < 5; i++) {
        await run("back | state");
        await shot(v + i);
      }
    } else if (k === "note") {
      console.log(
        await js(
          `[location.pathname,location.search,btn.filter(e=>lab(e)==='看原文').length,btn.filter(e=>/^(空間管理|先匯出全部|重新匯出|重新讀取|下一頁)/.test(lab(e))).map(e=>[lab(e),e.disabled]),all('main textarea').length]`,
        ),
      );
    } else if (k === "anchor") {
      await js(
        `btn.find(e=>new RegExp(${q}).test(lab(e))).scrollIntoView({block:'center',behavior:'instant'})`,
      );
      await wait(350);
      await run("state");
    } else if (k === "radio")
      await js(
        'location.pathname.startsWith("/mock-exam/")&&all("input[name^=q-]")[0].click()',
      );
    else if (k === "dialog") {
      if (
        !(await js(
          `(()=>{let e=all('dialog button,[role=dialog] button').find(e=>lab(e)===${q});if(!e||e.disabled||!['登出','交卷','離開','確定','確定離開'].includes(lab(e))||lab(e)==='登出'&&navigator.onLine)return false;e.click();return true})()`,
        ))
      )
        throw Error("對話框 " + v);
      await wait(550);
    } else if (k === "state")
      console.log(
        await js(
          `[location.pathname,scrollY,main?.querySelector('h1')?.innerText,btn.filter(e=>/^(返回|離開|回上一頁)$/.test(lab(e))).map(e=>[lab(e),Math.round(e.getBoundingClientRect().y),getComputedStyle(e).position]),all('dialog,[role=dialog]').length,all('[aria-busy=true],[role=status],.animate-pulse').length]`,
        ),
      );
    else if (k === "routes")
      console.log(
        await js(
          `all('a').map(e=>e.getAttribute('href')).filter(x=>new RegExp(${q}).test(x)).slice(0,15)`,
        ),
      );
    else if (k === "measure") {
      const stats = async () => {
        await run("/stats | wait 1200");
        const n = await js(
          `main.innerText.match(/題次[^\\n]*\\s*([\\d,]+)/)?.[1]??(main.innerText.includes("還沒有作答紀錄")?"0":null)`,
        );
        if (n === null) throw Error("無法確認統計");
        return Number(n.replaceAll(",", ""));
      };
      const start = await stats();
      c.requests.length = 0;
      const rounds = [];
      for (let i = 1; i <= 5; i++) {
        const counts = [];
        for (const p of ["/", "/plan", "/mistakes", "/quiz"]) {
          const before = c.requests.length;
          await run("link " + p + " | wait 2000");
          const dest = await js("location.pathname");
          if (dest !== p && !(p === "/plan" && dest === "/plan/new"))
            throw Error("未到 " + p + "，停在 " + dest);
          if (!(await js("btn.some(e=>lab(e)==='登出')")))
            throw Error("未登入或仍在載入");
          counts.push(c.requests.length - before);
          console.log(i, p, dest, counts.at(-1));
        }
        rounds.push(counts);
      }
      await wait(2500);
      const total = c.requests.length,
        late = total - rounds.flat().reduce((a, b) => a + b, 0);
      await shot("39end");
      const end = await stats();
      console.log({
        rounds,
        total,
        late,
        start,
        end,
        delta: end - start,
        pass: start === end && total === rounds[0].reduce((a, b) => a + b, 0),
      });
    } else if (k === "throttle") {
      for (const p of [
        "/",
        "/plan",
        "/mistakes",
        "/quiz",
        "/favorites",
        "/stats",
      ]) {
        await net("slow");
        try {
          await send("Page.navigate", { url: base + p });
          await wait(2600);
          await run("state | shot slow-" + (p.slice(1) || "home"));
        } finally {
          await net("on");
        }
        await wait(2800);
        await run("state");
      }
    } else if (k === "scroll") {
      await js("scrollTo({top:" + Number(v) + ',behavior:"instant"})');
      await wait(450);
    } else if (k === "click" || k === "link" || k === "double") {
      const ok = await js(
        `(()=>{const e=btn.find(e=>${k === "link" ? 'e.getAttribute("href")===' + q : "new RegExp(" + q + ").test(lab(e))"});if(!e||e.disabled||e.origin&&e.origin!==location.origin||/刪除|清除並登出|登入|AI|贊助/.test(lab(e))||lab(e)==='登出'&&navigator.onLine)return false;e.click();if(${k === "double"})e.click();return true})()`,
      );
      if (!ok) throw Error("未按 " + a);
      await wait(400);
    } else throw Error(a);
  }
}
function log() {
  for (const t of tabs) {
    const errors = [
      ...t.consoleErrors.splice(0),
      ...t.exceptions.splice(0),
    ].map((s) =>
      s
        .replace(/https?:\/\/\S+/g, (u) =>
          /^https:\/\/quiz\.rnhighpass\.com\/(?:_next\/static\/|favorites\?tab=notes[.,]?$|stats[.,]?$|k\/delirium[.,]?$)/.test(
            u,
          )
            ? u
            : "[URL]",
        )
        .replace(/[\w.-]{45,}/g, "[…]"),
    );
    if (errors.length) console.log([...new Set(errors)].slice(0, 5));
  }
}
try {
  if (process.argv[3]) await suite(process.argv[3]);
  else
    for await (const line of createInterface({ input: process.stdin })) {
      try {
        await run(line);
      } catch (e) {
        console.log(e.message.slice(0, 120));
      }
      log();
      console.log("done");
    }
} finally {
  log();
  for (c of tabs) {
    await net("on").catch(() => {});
    await send("Emulation.clearDeviceMetricsOverride").catch(() => {});
    c.close();
  }
}

// Run one case at a time. Abort on missing controls instead of guessing a new
// target. Separate logout because it can really invalidate the test session.
async function suite(id) {
  const quiz = "/chapters/411/quiz",
    answer = String.raw`click ^A\s*選項`;
  const submit =
    "click 瀏覽作答情形 | dialog 交卷 | wait 850 | click ^交卷$ | wait 2100";
  const runCase = async (line) => {
    try {
      await run(line);
    } finally {
      log();
    }
  };
  const check = async (name, expr) => {
    const ok = await js(expr);
    console.log(name, ok ? "OK" : "CHECK");
    if (!ok) throw Error(name);
  };
  const stats = async (label) => {
    await runCase("/stats | wait 1200 | shot " + label);
    const counts = await js(
      String.raw`(()=>{const t=main.innerText;if(t.includes('還沒有作答紀錄'))return [0,0];return [/題次[^\n]*\s*([\d,]+)/,/去錯題管理 →\s*([\d,]+)/].map(r=>Number(t.match(r)?.[1]?.replaceAll(',','')))})()`,
    );
    if (!counts.every(Number.isFinite)) throw Error("統計尚未載入");
    return counts;
  };
  if (id === "guest")
    return runCase(
      "guest | click ^內外$ | wait 1800 | click ^Ch01 | wait 1800 | scroll 650 | link /k/dementia?s=nursing | wait 2000 | click 完整頁面 | wait 2000 | history 73g",
    );
  await runCase("/stats | wait 1100");
  await check(
    "請先在獨立 Chrome 手動登入測試帳號",
    `btn.some(e=>lab(e)==='登出')`,
  );
  if (id === "headers") {
    await runCase("/chapters/411 | scroll 700 | state | shot header71");
    await runCase(
      "/search?q=酸鹼 | wait 1800 | link /tables/tbl_acid_base_disorders?returnTo=%2Fsearch%3Fq%3D%25E9%2585%25B8%25E9%25B9%25BC | wait 2200 | state | shot header79",
    );
    await runCase(
      "/favorites | off | link /favorites?tab=notes | wait 2500 | on",
    );
    return runCase("/stats");
  }
  if (id === "3.9") return runCase("measure");
  if (id === "9.7") return runCase("throttle");
  if (id === "9.2") {
    await runCase(
      "off | click ^登出$ | dialog 登出 | wait 6500 | msg 登出失敗 | shot 92retry",
    );
    const warned = await js(
      "document.body.innerText.includes('登出失敗，請檢查網路後再試')",
    );
    await runCase("on | /stats | shot 92stats");
    if (!warned) throw Error("未見登出失敗提示");
    return check("保留登入", `btn.some(e=>lab(e)==='登出')`);
  }
  if (id === "9.1" || id === "9.6") {
    const before = await stats(id.replace(".", "") + "before");
    await runCase(quiz);
    if (id === "9.1") {
      if (await js("main.innerText.includes('不會，看答案')"))
        await runCase("click 更多：作答設定 | click ^交卷後顯示$ | esc");
      await check("交卷後顯示", `!main.innerText.includes('不會，看答案')`);
      await runCase(
        answer +
          String.raw` | click ^不確定$ | click 下一題 | click ^B\s*選項 | click 下一題 | click ^B\s*選項 | off | ` +
          submit +
          " | shot 91off",
      );
      await check("暫存", `main.innerText.includes('作答先存在這台裝置')`);
      await runCase("on | wait 2500 | reload");
    } else {
      await runCase(
        "jump 4 | new " +
          quiz +
          " | jump 5 | " +
          answer +
          " | click 瀏覽作答情形 | dialog 交卷 | tab 0 | " +
          answer +
          " | click 瀏覽作答情形 | dialog 交卷 | wait 850 | click ^交卷$ | tab 1 | click ^交卷$ | wait 2200 | shot 96b | tab 0 | shot 96a | /mistakes | shot 96wrong",
      );
    }
    const after = await stats(id.replace(".", "") + "after");
    const delta = after.map((n, i) => n - before[i]);
    console.log({
      before,
      after,
      delta,
      pass: delta[0] === (id === "9.1" ? 3 : 2),
      review: "錯題增量須對照重做前狀態",
    });
    return;
  }
  if (id === "9.3") {
    const p = "/mistakes?tab=unsure";
    const count = () =>
      js(
        String.raw`Number(main.innerText.match(/不確定但答對（(\d+)）/)?.[1])`,
      );
    await runCase(p + " | shot 93before");
    const before = await count();
    if (before !== 1) throw Error("限單筆測試標記，請確認題目後個別操作");
    await runCase(
      "off | click ^取消不確定$ | msg 同步|暫存 | shot 93off | on | wait 3000 | reload | shot 93after",
    );
    console.log("不確定增量", (await count()) - before);
    return;
  }
  if (id === "9.4") {
    await runCase("/mistakes | click ^重做本科錯題 | wait 2300");
    if (!(await js("main.innerText.includes('不會，看答案')")))
      await runCase("click 更多：作答設定 | click ^立即顯示$ | esc");
    const letter = await js(
      `main.innerText.includes('105-2-內外-41')?'D':main.innerText.includes('105-1-內外-9')?'C':''`,
    );
    if (!letter) throw Error("重做順序不同，需核對題號");
    await runCase(
      "off | click ^" + letter + "\\s*選項 | msg 待同步|移出 | shot 94",
    );
    await check(
      "答對待同步",
      `document.body.innerText.includes('答對了，紀錄待同步')&&!document.body.innerText.includes('已移出錯題')`,
    );
    return runCase("on | wait 2500");
  }
  if (id === "9.5") {
    await runCase(
      "/mock-exam/select | wait 3500 | click ^基礎醫學 | wait 2600 | click ^確定$ | radio | wait 500 | click ^提前交卷 | off | click ^確定交卷$ | wait 4500 | shot 95off | msg 重試|補送",
    );
    const retry = await js("main.innerText.includes('重試儲存這次成績')");
    await runCase(
      "on" +
        (retry ? " | click ^重試儲存這次成績$" : "") +
        " | wait 3500 | shot 95online | msg 儲存|記錄",
    );
    return;
  }
  if (id === "9.8") {
    await runCase("/favorites | off | link /favorites?tab=notes | wait 2300");
    if (await c.evalJs("location.protocol==='chrome-error:'")) {
      await runCase("screen 98error");
      throw Error("退回 Chrome 斷線頁");
    }
    await runCase("note | shot 98off | click ^重新讀取$");
    await check("離線仍停在原頁", `location.pathname==='/favorites' && !location.search && main.innerText.includes('目前離線')`);
    await runCase("on | click ^重新讀取$ | wait 2600 | shot 98notes");
    await check("重試進入筆記", `location.search==='?tab=notes' && !main.innerText.includes('目前離線')`);
    await runCase("click ^空間管理$ | off | note | shot 98space");
    if (await js(`btn.some(e=>lab(e).startsWith('先匯出全部')&&!e.disabled)`))
      await runCase(
        "click ^先匯出全部 | wait 1300 | msg 匯出失敗|重新匯出 | shot 98export",
      );
    return;
  }
  const detail = async () => {
    await runCase("wait 1900");
    if (await js("btn.some(e=>lab(e)==='看詳解')"))
      await runCase("click ^看詳解$ | wait 1200");
  };
  if (id === "7.1") {
    for (const p of ["/", "/learn", "/quiz", "/search", "/me", "/subjects"])
      await runCase(p + " | state");
    return runCase(
      "click ^內外$ | wait 1700 | click ^Ch01 | wait 1700 | scroll 700 | state | shot header71 | link /k/dementia?s=nursing | wait 2000 | click 完整頁面 | wait 2500 | state | click ^返回$ | wait 2200 | esc | wait 1800 | state | shot 71restore | click ^返回$ | wait 1600 | state | click ^返回$ | wait 1600 | state",
    );
  }
  if (id === "7.2") {
    // 疾病題序隨機，先找有相關知識頁的指定題，再作答一次。
    for (const [path, source, href, name] of [
      [quiz, "105-1-內外-9", "/k/delirium", "72chapter"],
      ["/diseases/肥胖/quiz", "112-3-精社-44", "/k/child-growth-development", "72disease"],
    ]) {
      await runCase(path);
      if (path === quiz) await runCase("jump 2");
      else {
        const count = await js("main.querySelector('select[aria-label^=跳到]').length");
        for (let i = 1; i < count; i++) {
          if (await js(`main.innerText.includes('${source}')`)) break;
          await runCase("jump " + (i + 1));
        }
      }
      await check(source, `main.innerText.includes('${source}')`);
      await runCase(String.raw`click ^C\s*選項`);
      await detail();
      const snapshot = `JSON.stringify([location.href,main.querySelector('select[aria-label^=跳到]')?.ariaLabel,
        all('main [role=radio]').map(e=>[lab(e),e.ariaChecked])])`;
      const before = await js(snapshot);
      await check("已選 C", "all('main [role=radio]')[2]?.ariaChecked==='true'");
      await runCase("msg 尚有 | shot " + name + "Before | link " + href + " | wait 3200");
      const panel = `location.pathname==='${href}' && all('[role=dialog]').length===1 && !history.state?.quizGuard`;
      await check("打開面板", panel);
      await shot(name + "Panel");
      if (path !== quiz) {
        await runCase("click 完整頁面 | wait 3200");
        await check("完整頁面", "location.pathname.startsWith('/learn/')");
        await runCase("back | wait 900");
        await check("回到面板", panel);
      }
      await runCase("esc | wait 1500 | msg 尚有 | shot " + name + "After");
      await check("一次 Esc 回到原題、進度與選項不變",
        `!all('[role=dialog]').length && history.state?.quizGuard && main.innerText.includes('${source}') && ${snapshot}===${JSON.stringify(before)}`);
    }
    return;
  }
  if (id === "7.3") {
    await runCase(
      "/ | link /subjects | wait 1700 | click ^內外$ | wait 1700 | click ^Ch01 | wait 1800 | link " +
        quiz +
        " | wait 2100 | " +
        answer +
        " | wait 1800 | " +
        submit,
    );
    await check("交卷完成", "main.innerText.includes('測驗結束')");
    return runCase("shot 73submitted | history 73finished");
  }
  if (id === "7.4" || id === "7.6") {
    await runCase("new " + quiz + " | state | " + answer);
    await detail();
    if (id === "7.6")
      return runCase(
        String.raw`scroll 540 | state | shot 76start | click 瀏覽作答情形 | esc | state | shot 76close | click 瀏覽作答情形 | click ^\[3\] | wait 900 | state | msg 尚有 | shot 76jump`,
      );
    await runCase(
      "link /k/nursing-concepts-health | wait 2400 | esc | wait 2000 | state",
    );
    if (await js("location.pathname.startsWith('/k/')"))
      await runCase("esc | wait 1800");
    await runCase("click ^離開$ | shot 74confirm");
    await runCase(
      ((await js("btn.some(e=>lab(e)==='保留進度並離開')"))
        ? "click ^保留進度並離開$"
        : "dialog 離開") + " | wait 2000 | state | shot 74exit",
    );
    return;
  }
  if (id === "7.5")
    return runCase(
      quiz +
        " | state | " +
        answer +
        " | wait 1900 | " +
        submit +
        " | size 768 | wait 900 | state | shot 75tablet",
    );
  if (id === "7.7")
    return runCase("/favorites?tab=notes | wait 1800 | note | shot 77");
  if (id === "7.8") {
    await runCase("/favorites?tab=knowledge | wait 1200 | shot 78before");
    await check("需尚未收藏心臟血管", `!main.innerText.includes('心臟血管')`);
    await runCase("new /learn/heart-failure");
    for (let i = 0; i < 40; i++) {
      if (await js("btn.some(e=>lab(e)==='收藏這一頁'&&!e.disabled)")) break;
      await wait(250);
    }
    await runCase(
      "click ^收藏這一頁$ | wait 1500 | tab 0 | /favorites?tab=knowledge&sys=cardiovascular | wait 1600 | shot 78after",
    );
    return check(
      "篩選保留",
      `location.search.includes('sys=cardiovascular')&&main.innerText.includes('系統：心臟血管')&&main.innerText.includes('心衰竭')`,
    );
  }
  if (id === "7.9")
    return runCase(
      "/search?q=酸鹼 | wait 2000 | link /tables/tbl_acid_base_disorders?returnTo=%2Fsearch%3Fq%3D%25E9%2585%25B8%25E9%25B9%25BC | wait 2000 | state | shot header79 | shot 79",
    );
  if (id === "7.10")
    return runCase(
      "/chapters/999999 | state | shot 710c | " +
        quiz +
        "?q=999999 | msg 尚有 | shot 710q | jump 1 | double ^下一題 | msg 尚有 | shot 710double | long | state | shot 710long",
    );
  throw Error(
    "使用 node scripts/e3-member-check.mjs PORT 9.1 … 9.8 / 7.1 … 7.10 / guest / 3.9",
  );
}
