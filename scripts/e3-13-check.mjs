#!/usr/bin/env node
// Node 22，從 repo 根目錄執行 node scripts/e3-13-check.mjs 3
// 使用三個獨立 --user-data-dir 與 --remote-debugging-port=9631、9632、9633。
// 每個設定檔只開一個正式站首頁，1、2 手動登入同一專屬測試帳號，3 訪客。
// 會員測項須加 --test-account，會實際寫入。2 清除 B 的站內 session，手動重登後跑 2check。
// 4 需第六題尚未收藏。4report 會真的送出測試回報，請勿重複送。
// 6 需已有 200 收藏及 100 筆記，會下載 Markdown。7mock 需無既有模擬進度。
// 依照腳本輸出、截圖人工核對，5 的金鑰操作一律另外手動測試。
// 以 e3-member-check 的 CDP 流程獨立執行，不擷取請求本文、憑證或設定頁。
import fs from "node:fs";

import { setTimeout as wait } from "node:timers/promises";
const base = "https://quiz.rnhighpass.com",
  root =
    "../e3-截圖-astra-" +
    new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Taipei" });
fs.mkdirSync(root, { recursive: true });
const out = fs.mkdtempSync(root + "/E313-");
console.log(out);
const pool = {};
async function connect(i) {
  const t = (
    await (await fetch("http://127.0.0.1:963" + i + "/json/list")).json()
  ).find(
    (t) =>
      t.type === "page" &&
      t.url.startsWith(base + "/") &&
      !/^\/(settings|auth|me)/.test(new URL(t.url).pathname),
  );
  if (!t) throw Error("請回測驗站");
  const ws = new WebSocket(t.webSocketDebuggerUrl),
    p = new Map(),
    stats = {},
    errors = new Set();
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const s = (method, params = {}) =>
    new Promise((r, j) => {
      p.set(++id, [r, j]);
      ws.send(JSON.stringify({ id, method, params }));
    });
  ws.onmessage = (e) => {
    const { id, method: m, params: a, result, error } = JSON.parse(e.data);
    if (id) {
      p.get(id)?.[error ? 1 : 0](error || result);
      p.delete(id);
      return;
    }
    if (m === "Network.requestWillBeSent") {
      const u = new URL(a.request.url);
      if (
        a.request.method === "POST" ||
        /\.supabase\.(co|in)$/.test(u.hostname) ||
        u.pathname.startsWith("/api/")
      ) {
        const k =
          a.request.method + " " + u.pathname.split("/").slice(0, 5).join("/");
        stats[k] = (stats[k] || 0) + 1;
      }
    }
    if (m === "Fetch.requestPaused") {
      stats.blocked = (stats.blocked || 0) + 1;
      s("Fetch.fulfillRequest", { requestId: a.requestId, responseCode: 404 });
    }
    let msg =
      m === "Log.entryAdded" && a.entry.level === "error"
        ? a.entry.text
        : m === "Runtime.exceptionThrown"
          ? a.exceptionDetails.exception?.description
          : m === "Runtime.consoleAPICalled" && a.type === "error"
            ? a.args.map((a) => a.value || a.description).join(" ")
            : "";
    if (msg)
      errors.add(
        msg
          .split("\n")[0]
          .replace(/[\w.-]{30,}/g, "…")
          .slice(0, 300),
      );
  };
  for (let k of ["Page", "Runtime", "Log", "Network"]) await s(k + ".enable");
  await s("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 900,
    mobile: false,
    deviceScaleFactor: 1,
  });
  const j = async (x) => {
    const a = await s("Runtime.evaluate", {
      expression: `(async()=>{if(['/settings','/auth','/me'].includes(location.pathname)||location.origin!=='${base}')throw Error('站外')
const all=s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length&&!e.closest('[inert]')),btn=all('button,a,summary,[role=button]'),lab=e=>e.innerText?.trim()||e.ariaLabel||e.title||'',main=document.querySelector('main')||document.body,b=r=>btn.find(e=>r.test(lab(e))),w=t=>new Promise(r=>setTimeout(r,t))
return (${x})})()`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (a.exceptionDetails)
      throw Error(a.exceptionDetails.exception?.description.split("\n")[0]);
    return a.result.value;
  };
  if (!(await j(i === "3" ? "!!b(/^登入$/)" : "!!b(/^登出$/)"))) {
    ws.close();
    throw Error("請確認設定檔登入狀態，從首頁或統計頁開始");
  }
  return (pool[i] = { s, j, stats, errors, ws });
}
async function run(i, line) {
  const { s, j, stats, errors } = pool[i] || (await connect(i));
  for (let x of line.split(" | ")) {
    const v = x.slice(x.indexOf(" ") + 1),
      log = (a) => console.log(i, JSON.stringify(a));
    if (x === "seed") await seed(i, j);
    else if (x.startsWith("/")) {
      await s("Page.navigate", { url: base + x });
      await wait(2200);
    } else if (/^\d+$/.test(x)) await wait(+x);
    else if (x === "text") log(await j("main.innerText.slice(0,550)"));
    else if (x === "btn")
      log(await j("btn.map(lab).slice(-55).map(x=>x.slice(0,25))"));
    else if (x.startsWith("js ")) log(await j(v));
    else if (x.startsWith("cdp "))
      log(await s(v.split(" ")[0], JSON.parse(v.slice(v.indexOf(" ") + 1))));
    else if (x.startsWith("shot ")) {
      if (!/^[\w-]+$/.test(v) || !(await j("true"))) throw Error("shot");
      fs.writeFileSync(
        out + "/" + v + i + ".jpg",
        Buffer.from(
          (await s("Page.captureScreenshot", { format: "jpeg", quality: 85 }))
            .data,
          "base64",
        ),
      );
    } else if (x === "log") {
      log([stats, [...errors]]);
      errors.clear();
      for (let k in stats) delete stats[k];
    } else if (["slow", "off", "on"].includes(x))
      await s("Network.emulateNetworkConditions", {
        offline: x === "off",
        latency: x === "slow" ? 2000 : 0,
        downloadThroughput: x === "slow" ? 50000 : -1,
        uploadThroughput: x === "slow" ? 50000 : -1,
      });
    else if (x.startsWith("jump ")) {
      await j(
        `(()=>{let e=all('select[aria-label^=跳到]')[0];e.selectedIndex=${+v - 1};e.dispatchEvent(new Event('change',{bubbles:true}))})()`,
      );
      await wait(550);
    } else if (x.startsWith("c ") || x.startsWith("five ")) {
      log(
        await j(
          `(async()=>{let e=b(/${v}/);if(!e)throw Error("missing");for(let n=0;n<${x.startsWith("five") ? 5 : 1};n++){e.click();await w(60)}return lab(e).slice(0,25)})()`,
        ),
      );
      await wait(450);
    } else throw Error(x);
  }
}
// seed 只補到門檻，仍須先確認是可拋棄的測試帳號。
async function seed(i, j) {
  const counts = async () =>
    await j(
      String.raw`[Number(main.innerText.match(/題目\s+(\d+)/)?.[1]),Number(main.innerText.match(/已存 (\d+) 則/)?.[1])]`,
    );
  let [favorites, notes] = await counts();
  if (!Number.isInteger(favorites) || !Number.isInteger(notes))
    throw Error("無法核對起始數量");
  const batch = Date.now();
  for (let n = notes; n < 100; n++) {
    const label = "Astra13-" + batch + "-" + n;
    await run(
      i,
      `c ^新增自由筆記$ | js all('[aria-label=筆記內容]')[0].focus() | cdp Input.insertText {"text":"${label}"} | 350 | c ^儲存$ | 2200`,
    );
    if (
      !(await j(`main.innerText.includes('${label}')`)) ||
      (await counts())[1] !== n + 1
    )
      throw Error("筆記數量待核對");
  }
  for (const ch of [412, 413]) {
    if (favorites >= 200) break;
    await run(i, "/chapters/" + ch + "/quiz");
    const total = await j("all('select[aria-label^=跳到]')[0].length");
    for (let n = 1; n <= total && favorites < 200; n++) {
      await run(i, "jump " + n);
      if (await j("!!b(/^取消收藏這一題$/)")) continue;
      await run(i, "c ^收藏這一題$ | 1100");
      if (!(await j("!!b(/^取消收藏這一題$/)"))) throw Error("收藏待核對");
      favorites++;
    }
  }
  await run(i, "/favorites?tab=notes | shot counts");
  console.log(await counts());
}
const cases = {
  seed: ["1 /favorites?tab=notes | seed"],
  1: [
    "12 /stats | js main.innerText.slice(0,140) | shot stats | /chapters/411/quiz",
    "1 jump 4",
    "2 jump 5",
    "12 c ^A\\s | c 瀏覽作答情形 | c ^交卷$ | 1600 | c ^交卷$ | 2500 | shot result | /stats | js main.innerText.slice(0,140) | shot after | /mistakes | shot mistakes",
  ],
  2: [
    "2 /stats | js main.innerText.slice(0,140) | shot stats | /chapters/411/quiz | jump 7 | c 更多：作答設定 | c ^交卷後顯示$ | js b(/^關閉$/)?.click() | 500 | c ^B\\s | shot before | js document.cookie.split(';').map(x=>x.trim().split('=')[0]).filter(k=>/^sb-.*-auth-token(\\.\\d+)?$/.test(k)).map(k=>{document.cookie=k+'=;path=/;max-age=0;secure';return true}) | c 瀏覽作答情形 | c ^交卷$ | 900 | c ^交卷$ | 3200 | shot expire | js [main.innerText.slice(0,200),document.body.innerText.slice(-100),btn.filter(e=>/登入/.test(lab(e))).map(lab)] | log | cdp Page.bringToFront {}",
  ],
  3: [
    '3 /chapters/411/quiz | cdp Network.setCacheDisabled {"cacheDisabled":true} | cdp Fetch.enable {"patterns":[{"urlPattern":"*/_next/static/*","resourceType":"Script"}]} | c ^A\\s | c 瀏覽作答情形 | c ^交卷$ | 1600 | c ^交卷$ | 2000 | shot result | c ^知識庫$ | 2500 | shot nav | log | cdp Fetch.disable {}',
    '3 /chapters/411/quiz | c ^A\\s | c 看詳解 | cdp Network.setCacheDisabled {"cacheDisabled":true} | cdp Fetch.enable {"patterns":[{"urlPattern":"*/_next/static/*","resourceType":"Script"}]} | c ^護理緒論 | 1600 | shot panel | cdp Fetch.disable {} | c ^再試一次$ | 2200 | shot retry | js history.back() | 1200 | c 瀏覽作答情形 | c ^交卷$ | 1600 | c ^交卷$ | 1800 | shot back',
  ],
  4: [
    "2 /stats | js main.innerText.slice(0,140) | shot stats | /chapters/411/quiz | jump 6 | js void(window.posts=[],new PerformanceObserver(l=>posts.push(...l.getEntries().filter(e=>e.initiatorType==='fetch').map(e=>[new URL(e.name).pathname,e.responseStatus]))).observe({type:'resource'})) | slow | five ^收藏這一題$ | 4800 | shot fav | on | c ^A\\s | c 瀏覽作答情形 | c ^交卷$ | 950 | slow | five ^交卷$ | 6500 | shot submit | js posts | on | /stats | js main.innerText.slice(0,140) | shot after",
  ],
  5: [
    "1 /chapters/411/quiz | jump 8 | c 更多：作答設定 | c ^交卷後顯示$ | js b(/^關閉$/)?.click() | 500 | js void(Storage.prototype.setItem=((f)=>function(...a){if(this===localStorage)throw new DOMException('E3 quota','QuotaExceededError');return f.apply(this,a)})(Storage.prototype.setItem)) | off | c ^B\\s | c 瀏覽作答情形 | c ^交卷$ | 1600 | c ^交卷$ | 2800 | shot offline | on | 2500 | js b(/^再試一次$/)?.click() | 2500 | shot retry",
  ],
  6: [
    "1 cdp Page.bringToFront {} | /favorites | js void(window.measure=async(f,test=()=>true)=>{let t=performance.now(),n=performance.getEntriesByType('resource').length;f();do{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}while(!test()&&performance.now()-t<5000);return [Math.round(performance.now()-t),!!test(),performance.getEntriesByType('resource').length-n]}) | js measure(()=>b(/^全部展開$/).click(),()=>main.innerText.split('收藏').length>180) | js measure(()=>scrollTo({top:document.body.scrollHeight,behavior:'instant'}),()=>scrollY>500) | shot long | log | js location.assign(b(/匯出本科 PDF/).href) | 3200 | js performance.getEntriesByType('paint').map(e=>e.startTime) | shot print",
    "1 /favorites?tab=notes | js void(window.measure=async(f,test=()=>true)=>{let t=performance.now(),n=performance.getEntriesByType('resource').length;f();do{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}while(!test()&&performance.now()-t<5000);return [Math.round(performance.now()-t),!!test(),performance.getEntriesByType('resource').length-n]}) | js measure(()=>scrollTo({top:document.body.scrollHeight,behavior:'instant'}),()=>scrollY>200) | js scrollTo(0,0) | js window.prevCount=main.innerText.match(/共 [0-9]+ 組/)?.[0] | js measure(()=>b(/^自由筆記$/).click(),()=>main.innerText.includes('共 ')&&/共 [0-9]+ 組/.test(main.innerText)&&main.innerText.match(/共 [0-9]+ 組/)[0]!==window.prevCount) | js main.innerText.slice(220,300) | js measure(()=>((e,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,v);e.dispatchEvent(new Event('input',{bubbles:true}))})(all('input[placeholder^=篩選]')[0],'Astra13-046'),()=>main.innerText.includes('共 1 組')) | js main.innerText.slice(-130) | shot search | c 清除篩選 | 1500 | js measure(()=>b(/^匯出 Markdown/).click(),()=>document.body.innerText.includes(\"已下載 Markdown\")) | shot export",
  ],
  7: [
    '1 /chapters/411/quiz | jump 9 | c 更多：作答設定 | c ^交卷後顯示$ | js b(/^關閉$/)?.click() | 500 | c ^B\\s | c 下一題 | cdp Emulation.setFocusEmulationEnabled {"enabled":false} | cdp Target.createTarget {"url":"about:blank"} | 750 | js document.visibilityState | js void(Date.now=((f)=>()=>f()+1860000)(Date.now)) | cdp Page.bringToFront {} | 1300 | c 瀏覽作答情形 | shot bgMember | js document.body.innerText.slice(-170) | c ^交卷$ | 1600 | c ^交卷$ | 2200 | shot bgDone | js main.innerText.slice(0,240) | log | /stats | js main.innerText.slice(0,140) | shot stats',
  ],
  8: [
    '1 /stats | js [main.innerText.match(/\\d+\\/\\d+\\t\\d+\\t\\d+/g),main.innerText.match(/連續學習\\s*\\d+ 天/)?.[0]] | /chapters/411/quiz | jump 10 | c 更多：作答設定 | c ^立即顯示$ | js b(/^關閉$/)?.click() | 500 | cdp Emulation.setTimezoneOverride {"timezoneId":"Asia/Taipei"} | js void(window.RealDate=Date,window.offset=new Date().setHours(0,-1,0,0)-Date.now(),window.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[RealDate.now()+offset]))}static now(){return RealDate.now()+offset}}) | js new Date().toString() | c ^C\\s | 1600 | shot late | c 下一題 | js offset+=120000 | js new Date().toString() | c ^B\\s | 1600 | shot early | c 瀏覽作答情形 | c ^交卷$ | 1700 | c ^交卷$ | 1800 | js main.innerText.slice(0,130) | log | /stats | js [main.innerText.match(/\\d+\\/\\d+\\t\\d+\\t\\d+/g),main.innerText.match(/連續學習\\s*\\d+ 天/)?.[0]] | shot midStats | / | js main.innerText.slice(0,95) | shot midHome',
  ],
  "2check": [
    "2 /stats | js main.innerText.slice(0,140) | shot stats | 3500 | /stats | js main.innerText.slice(0,140) | shot retry",
  ],
  "4report": [
    '2 /chapters/411/quiz | jump 6 | c 回報題目問題 | js void(window.posts=[],new PerformanceObserver(l=>posts.push(...l.getEntries().filter(e=>e.initiatorType===\'fetch\').map(e=>[new URL(e.name).pathname,e.responseStatus]))).observe({type:\'resource\'})) | c ^網站問題$ | js all("textarea")[0].focus() | cdp Input.insertText {"text":"E3-13 Astra 正式站連點測試，非題目問題，請忽略。"} | slow | five ^送出回報$ | 5200 | shot report | js [posts,document.body.innerText.slice(-120)] | log | on | /report | js main.innerText.match(/E3-13 Astra/g)?.length | shot reports',
  ],
  "7mock": [
    '3 /mock-exam/115-3/BM | c ^確定$ | c 先不登入 | 1700 | js all("input[name^=q-]")[0].click() | 550 | shot before | js void(Date.now=((f)=>()=>f()+1860000)(Date.now)) | 1700 | shot after | js main.innerText.slice(0,60)',
  ],
};
const key = process.argv[2];
if (!Object.hasOwn(cases, key))
  throw Error("選擇 " + Object.keys(cases).join(", "));
if (!["3", "7mock"].includes(key) && !process.argv.includes("--test-account"))
  throw Error("只限測試帳號");
try {
  for (let line of cases[key]) {
    const ids = [...line.split(" ")[0]];
    const results = await Promise.allSettled(
      ids.map((i) => run(i, line.slice(line.indexOf(" ") + 1) + " | log")),
    );
    for (const r of results) if (r.status === "rejected") throw r.reason;
  }
} finally {
  for (const c of Object.values(pool)) {
    await c.s("Fetch.disable").catch(() => {});
    await c
      .s("Network.emulateNetworkConditions", {
        offline: false,
        latency: 0,
        downloadThroughput: -1,
        uploadThroughput: -1,
      })
      .catch(() => {});
    await c.s("Emulation.clearDeviceMetricsOverride").catch(() => {});
    c.ws.close();
  }
}
