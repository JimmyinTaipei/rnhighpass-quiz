#!/usr/bin/env node
/**
 * Node 22+ and Chrome. CDP transport follows scripts/shot.mjs.
 * node scripts/e3-guest-check.mjs --base https://quiz.rnhighpass.com
 * Optional --suite guest|learn|matrix|chapter|cards|filters|keys|drawer
 * One JSON object per observation. Pass --out to isolate rerun evidence.
 * Use only with the quiz site. All browser state is temporary.
 */
import { parseArgs } from "node:util";
import { setTimeout as wait } from "node:timers/promises";
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const DEFAULT_CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "google-chrome",
  "chromium",
].filter(Boolean);

function findChrome() {
  for (const candidate of DEFAULT_CHROME_CANDIDATES) {
    if (candidate.startsWith("/") ? fs.existsSync(candidate) : true) {
      if (candidate.startsWith("/")) return candidate;
    }
  }
  return "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      const port = typeof addr === "object" && addr ? addr.port : 9236;
      server.close(() => resolve(port));
    });
  });
}

async function waitForCdp(port) {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await res.json();
      const page = targets.find((t) => t.type === "page");
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {
      // 等待 Chrome 啟動
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Chrome CDP 啟動逾時");
}

function createCdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let nextId = 1;
  const pending = new Map();
  const consoleErrors = [];
  const exceptions = [];

  const ready = new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve);
    ws.addEventListener("error", reject);
  });

  ws.addEventListener("message", (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method === "Runtime.consoleAPICalled" && msg.params?.type === "error") {
      consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description).join(" "));
    } else if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") {
      consoleErrors.push(msg.params.entry.text + " " + (msg.params.entry.url || ""));
    } else if (msg.method === "Runtime.exceptionThrown") {
      exceptions.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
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

  return { ready, send, evalJs, goto, consoleErrors, exceptions, close: () => ws.close() };
}

const {
  values: { base, suite, out },
} = parseArgs({
  options: {
    out: { type: "string", default: "docs/specs/reports/e3-astra" },
    suite: { type: "string", default: "all" },
    base: { type: "string", default: "https://quiz.rnhighpass.com" },
  },
});
if (!["all", "guest", "learn", "matrix", "chapter", "cards", "filters", "keys", "drawer"].includes(suite))
  throw Error("未知測試組 " + suite);
const origin = new URL(base);
if (origin.username || origin.password || !["https:", "http:"].includes(origin.protocol))
  throw Error("請使用不含認證資訊的站台網址");
const port = await getFreePort(),
  profile = fs.mkdtempSync(path.join(os.tmpdir(), "e3-"));
const chrome = spawn(
  findChrome(),
  [
    "--headless=new",
    "--disable-background-networking",
    "--disable-gpu",
    "--remote-debugging-port=" + port,
    "--user-data-dir=" + profile,
    "about:blank",
  ],
  { stdio: "ignore" },
);
let cdp;
try {
  cdp = createCdp(await waitForCdp(port));
  const { send, evalJs: js } = cdp;
  await cdp.ready;
  for (const mode of ["Runtime", "Page", "Log", "Network"]) await send(mode + ".enable");
  await send("Network.setBlockedURLs", {
    urls: ["*ecpay.com.tw*", "*docs.google.com/forms*", "*accounts.google.com*", "*/api/ai/*"],
  });
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `
 addEventListener('submit',e=>e.preventDefault(),true)
 window.print=()=>{}
 window.$$=(q)=>Array.from(document.querySelectorAll(q)).filter(e=>e.getClientRects().length && getComputedStyle(e).visibility!=='hidden')
 window.label=e=>e.innerText?.trim()||e.getAttribute('aria-label')||e.title||''
 window.btn=()=>$$('button,a,summary,[role=button]')
 window.visible=e=>e.getBoundingClientRect().height>0 && !e.closest('[inert]')
 window.pick=r=>btn().find(e=>visible(e)&&r.test(label(e)))
 window.main=()=>document.querySelector('main')||document.body
  `,
  });
  let width = 1440;
  const size = (w) => {
    width = w;
    return send("Emulation.setDeviceMetricsOverride", {
      width,
      height: width <= 500 ? 844 : 900,
      deviceScaleFactor: 1,
      mobile: width <= 500,
    });
  };
  const go = async (p) => {
    await wait(1050);
    const u = new URL(p, base);
    if (u.origin !== new URL(base).origin) throw Error("站外");
    await cdp.goto(u.href, 650);
    if ((await js("location.origin")) !== u.origin) throw Error("未載入 " + p);
  };

  // Keep evidence only for failures, changed expectations and manual checks.
  const dir = out;
  fs.mkdirSync(dir, { recursive: true });
  const body = () => js("document.body.innerText");
  const main = () => js("main().innerText");
  const url = () => js("location.href");
  const sleep = () => wait(400);
  async function until(exp, n = 35) {
    for (let i = 0; i < n; i++) {
      try {
        if (await js(exp)) return true;
      } catch {}
      await wait(200);
    }
    return false;
  }
  const key = async (key, shift = false) => {
    for (const type of [key === "Enter" ? "keyDown" : "rawKeyDown", "keyUp"])
      await send("Input.dispatchKeyEvent", {
        type,
        key,
        code: key,
        ...(type === "keyDown" ? { text: "\r", unmodifiedText: "\r" } : {}),
        windowsVirtualKeyCode: { Tab: 9, Escape: 27, Enter: 13 }[key],
        modifiers: shift ? 8 : 0,
      });
  };
  const esc = async () => {
    await key("Escape");
    await sleep();
  };
  const element = (r) => (r instanceof RegExp ? "pick(" + r + ")" : r);
  async function click(r, nav = false, delay = 380) {
    if (nav) await wait(1050);
    const name = await js(
      "(()=>{const e=" +
        element(r) +
        ";if(!e||e.disabled)return '';if(e.closest('form')||/登入|前往贊助|Google|AI/.test(label(e))||e.origin&&e.origin!==location.origin||e.target==='_blank')throw Error('禁止操作');e.scrollIntoView({block:'center',behavior:'instant'});e.focus({preventScroll:true});e.click();return label(e)||'✓'})()",
    );
    if (nav) await wait(1750);
    else if (delay) await wait(delay);
    return name;
  }
  const login = () =>
    js(
      "btn().filter(e=>/^(使用 Google )?登入$/.test(label(e))).map(e=>e.href||e.dataset.next||'動態網址').join('、')",
    );
  const manual = "需人看",
    revised = "🟡 預期可能過時";
  const seen = new Map();
  async function record(id, action, expected, actual, status, severity = "中", shot = "") {
    const href = await url();
    const result = status === true ? "通過" : status === false ? "❌ 失敗" : (status ?? manual);
    if (!shot && result !== "通過") {
      const slug = id.replaceAll(".", "-") + "-" + width;
      let n = seen.get(slug) || 0;
      do {
        shot = path.join(dir, slug + "-" + ++n + ".jpg");
      } while (fs.existsSync(shot));
      seen.set(slug, n);
      const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 84 });
      fs.writeFileSync(shot, Buffer.from(data, "base64"));
    }
    const errors = [...cdp.consoleErrors.splice(0), ...cdp.exceptions.splice(0)];
    console.log(
      JSON.stringify({
        step: "E3-" + id,
        width,
        url: href,
        action,
        expected,
        actual,
        result,
        severity: result === "通過" ? "—" : severity,
        shot,
        errors,
      }),
    );
    return shot;
  }
  async function block(id, title, fn) {
    try {
      await fn();
    } catch (e) {
      await record(id, title, "完成操作", "測試中斷 " + e.message.slice(0, 180), manual);
    }
  }
  const media = (theme) =>
    send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
  const chapter = "/chapters/411",
    table = "/tables/tbl_acid_base_disorders";
  const linkK = "$$('main a[href^=\"/k/\"]').find(e=>visible(e)&&label(e))";
  const dialog = "$$('[role=dialog],dialog[open]').at(-1)";

  const scroll = async (exp) => {
    await js("(" + exp + ")?.scrollIntoView({block:'center',behavior:'instant'})");
    await sleep();
  };
  const overflow = () => js("document.documentElement.scrollWidth-document.documentElement.clientWidth");
  const themeState = () =>
    js(
      "[document.documentElement.dataset.theme||'system',matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light',getComputedStyle(document.body).backgroundColor,getComputedStyle(document.documentElement).backgroundColor].join(' ')",
    );
  async function keyboard(page) {
    // Walk the actual tab sequence, stopping at wrap or a bounded sample for long articles.
    const stats = await js(
      "window.visited=new Set();$$('button:not(:disabled)').filter(e=>visible(e)&&e.tabIndex>=0).length",
    );
    let ring = 0;
    for (let i = 0; i < Math.min(240, stats * 3 + 35); i++) {
      await key("Tab");
      const state = await js(
        "(()=>{const e=document.activeElement;if(e===document.body)return 0;if(visited.has(e))return -1;visited.add(e);const s=getComputedStyle(e);return +(s.outlineStyle!=='none'||s.boxShadow!=='none')})()",
      );
      if (state < 0) break;
      ring += state;
    }
    await sleep();
    const count = await js("[...visited].filter(e=>e.matches('button')).length");
    await record(
      "8.5",
      page + " 鍵盤 Tab",
      "按鈕可達且焦點清楚",
      "走到 " +
        count +
        " 個按鈕，起始候選 " +
        stats +
        "，有外框或陰影的焦點 " +
        ring +
        "，最多 240 次，需核對焦點可見性與未走到的項目",
      manual,
      "低",
    );
    await js("scrollTo({top:0,behavior:'instant'})");
  }
  async function panel(theme) {
    if (!(await js("!!" + linkK))) return record("8.6", "開知識面板", "有可操作的連結", "未定位連結", manual);
    await wait(1050);
    await js("window.trigger=" + linkK + ';trigger.focus();trigger.scrollIntoView({block:"center"})');
    await key("Enter");
    if (!(await until("!!" + dialog)))
      return record("8.6", "Enter 開知識面板", "面板開啟", "未找到對話框", manual);
    await until("!(" + dialog + ")?.innerText.includes('載入中')");
    await wait(650);
    const position = () =>
      js("JSON.stringify((" + dialog + ")?.getBoundingClientRect().toJSON(),['x','y','width','height'])");
    const before = await position();
    const full = await js("pick(/完整頁面/)?.pathname");
    let leak = 0;
    for (const backwards of [true, false])
      for (let i = 0; i < 12; i++) {
        await key("Tab", backwards);
        if (!(await js("(" + dialog + ")?.contains(document.activeElement)"))) leak++;
      }
    const evidence = full
      ? ""
      : await record("4.7", "Enter 開知識面板", "有完整頁入口", before + " 未找到連結", manual, "低");

    await esc();
    const closed = await js("!(" + dialog + ")"),
      back = await js("document.activeElement===trigger");
    await record(
      "8.6",
      theme + " 正反 Tab 各 12 次、Esc",
      "焦點留在面板並歸還",
      "跑出 " + leak + " 次，關閉 " + closed + "，歸還 " + back,
      closed && back && !leak,
      "中",
      closed && back && !leak ? "" : evidence,
    );
    if (width === 1440 && closed) {
      await click(linkK, true);
      await until("!!" + dialog);
      const opened = await js("!!" + dialog);
      for (const type of ["mousePressed", "mouseReleased"])
        await send("Input.dispatchMouseEvent", { type, x: 8, y: 90, button: "left", clickCount: 1 });
      await sleep();
      await record(
        "4.7",
        "點暗處",
        "關閉",
        "開啟 " + opened + "，關閉 " + (await js("!(" + dialog + ")")),
        opened && (await js("!(" + dialog + ")")),
      );
    }
    await esc();
  }
  async function matrix() {
    for (const [page, p, check] of [
      ["首頁", "/", "開始讀書"],
      ["章節", chapter, "跨章"],
      ["知識", "/learn/arrhythmias", "心律不整"],
      ["比較表", table, "酸"],
      ["訪客作答", chapter + "/quiz", "沒登入"],
      ["404", "/chapters/999999", "找不到"],
    ]) {
      await size(390);
      await go(p);
      for (const theme of ["light", "dark"]) {
        await media(theme);
        for (const w of [390, 500, 768, 1024, 1440]) {
          await size(w);
          await sleep();
          const title = page + " " + theme;
          const dx = await overflow();
          const ok = (await body()).includes(check);
          const side = await js("$$('aside').map(e=>[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight])");
          const data =
            "橫溢 " +
            dx +
            "px，側欄寬高差 " +
            JSON.stringify(side) +
            "，含「" +
            check +
            "」" +
            ok +
            "，" +
            (await themeState());
          await record("8.1", title, "頁面內容正常、無水平捲軸", data, ok ? dx <= 0 : manual, "低");
          await record("8.9", title + " 切系統外觀", "配色、裁切、背景與側欄可讀", data, manual, "低");
          if (page === "知識") {
            await scroll("$$('img').find(e=>/心電|ECG|心律/.test(e.alt))||$$('main img')[0]");
            await record(
              "8.9",
              title + " 圖片",
              "心電圖外淺框",
              await js("$$('main img').slice(0,2).map(e=>e.alt).join('、')"),
              manual,
              "低",
            );
            await js("scrollTo({top:0,behavior:'instant'})");
          }
          if (page === "章節" || page === "知識") {
            if ([768, 1024].includes(w)) {
              const back = await js("btn().filter(e=>visible(e)&&/^返回/.test(label(e))).length");
              const toc = await click(/^(開啟)?(章節|本頁)?目錄$/);
              await record(
                "8.2",
                title + " 開目錄",
                "頂欄單一返回、抽屜無遮擋",
                "返回 " + back + "，入口 " + toc + "，彈層 " + (await js("!!" + dialog)),
                !toc && w === 1024 ? revised : manual,
                "低",
              );
              await esc();
              if (toc)
                await record(
                  "8.5",
                  title + " Esc",
                  "收目錄",
                  "入口 " + toc + "，殘留對話框 " + (await js("!!" + dialog)),
                  await js("!(" + dialog + ")"),
                );
            }
            await keyboard(title);
            if (page === "章節") await block("8.6", title, () => panel(theme));
          }
          if (["訪客作答", "章節", "知識", "比較表"].includes(page)) {
            await js("scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})");
            await sleep();
            await record(
              "8.3",
              title + " 捲到底",
              "浮動按鈕並排無重疊",
              "訪客可見項目 " +
                (await js(
                  "btn().filter(e=>/回到頂端|返回|答案表|作答情形|^目錄$/.test(label(e))).map(label).slice(0,6).join('、')",
                )),
              manual,
              "低",
            );
            await js("scrollTo({top:0,behavior:'instant'})");
          }
          if (w === 1440) {
            await size(390);
            await sleep();
            const diff = await overflow();
            await record(
              "8.10",
              title + " 390→1440→390",
              "還原排版",
              "回到 390，橫溢 " + diff + "px",
              diff > 0 ? false : manual,
              "低",
            );
          }
        }
      }
    }
  }
  // A keyboard-only pass from a fresh document. Wait for the panel animation
  // and content before measuring its bounds, including the phone breakpoint.
  async function tabTo(selector) {
    for (let i = 0; i < 280; i++) {
      await key("Tab");
      if (await js("document.activeElement===(" + selector + ")")) return true;
    }
    return false;
  }
  async function keyboardPass() {
    for (const p of [chapter, "/learn/arrhythmias"]) {
      await size(768);
      await go(p);
      const reached = await tabTo("pick(/^目錄$/)");
      if (reached) {
        await sleep();
        await key("Enter");
      }
      const open = reached && (await until("!!" + dialog));
      await sleep();
      if (open) await esc();
      const closed = await js("!(" + dialog + ")");
      await record(
        "8.5",
        "只按 Tab→Enter→Esc",
        "目錄可達、能開關",
        "抵達 " + reached + "，開啟 " + open + "，關閉 " + closed,
        reached ? open && closed : manual,
      );
      if (p !== chapter || suite === "drawer") continue;
      await size(1440);
      await sleep();
      const found = await tabTo(linkK);
      if (!found) {
        await record("4.7", "Tab 找章節連結", "開啟面板", "未定位", manual);
        continue;
      }
      await wait(1050);
      await key("Enter");
      await until("!!(" + dialog + ") && !(" + dialog + ").innerText.includes('載入中')", 50);
      for (const mode of ["light", "dark"]) {
        await media(mode);
        for (const w of [1440, 500, 390, 768, 1024, 1440]) {
          await size(w);
          await wait(850);
          const state = await js(
            "(()=>{let e=" +
              dialog +
              ";if(!e)return '未見面板';let r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round).join(',')+' '+(pick(/完整頁面/)?.pathname||'未見完整頁')+' '+e.innerText.length+' 字'})()",
          );
          await record(
            "4.7",
            mode + " 面板連續縮放",
            "桌面平板置中，手機底部面板，完整頁連結",
            "左、上、寬、高 " + state,
            manual,
            "低",
          );
        }
      }
      await esc();
    }
  }
  if (["keys", "drawer"].includes(suite)) await keyboardPass();

  if (["matrix", "all"].includes(suite)) {
    await matrix();
    await keyboardPass();
    await media("light");
  }

  const firstQ = "$$('[data-chain-id]').find(e=>visible(e)&&e.innerText.includes('選項'))";
  const qid = () => js("(" + firstQ + ")?.dataset.chainId");
  async function home() {
    await go("/");
    if (!(await body()).includes("先逛逛")) {
      await js("localStorage.removeItem('home:first-visit-dismissed:v1')");
      await go("/");
    }
    const text = await body();
    const choices = ["你正在準備哪種考試", "準備國考", "準備學校考試", "先逛逛"].filter((t) => text.includes(t));
    await record("1.1", "首次進站", "3 秒看懂用途", "可見 " + choices.join("、") + "。判讀首屏", manual, "低");
    const clicked = await click(/^先逛逛$/);
    await go("/");
    const gone = !(await body()).includes("先逛逛");
    await record(
      "1.1",
      "選先逛逛、重載",
      "三選一消失",
      "找到 " + choices.length + "/4 段，重載後消失 " + gone,
      choices.length === 4 && !!clicked && gone,
    );
  }
  async function trendBar() {
    const bar = await click(/^112 年 \d+ 題$/);
    const tip = () => js("main().innerText.includes('112 年 1 題')");
    const open = await tip();
    await esc();
    const closed = !(await tip());
    const note = (await main()).match(/只算[^\n]+/)?.[0];
    await record(
      "4.11",
      "點 112 年長條、Esc",
      "112 年 1 題浮標，Esc 收起，標明主章",
      [bar, open, closed, note].join(" / "),
      open && closed && note ? revised : manual,
    );
  }
  async function chapterFlow() {
    await go("/subjects");
    await click(/^內外$/, true);
    await click("pick(/^Ch01/)", true);
    await until("!!pick(/考點總覽/)");
    const names = await js("$$('main a[href^=\"/k/\"]').filter(visible).map(label).slice(0,2)");
    await record(
      "1.2",
      "科目→內外→Ch01",
      "考點地圖與小節摘要",
      "考點總覽 " + names.join("、"),
      names.length ? revised : false,
    );
    if (width === 1440) await trendBar();
    const panelName = await click(linkK, true);
    await until("!!" + dialog);
    await sleep();
    const summary = await js("(" + dialog + ")?.innerText||''");
    await record(
      "1.2",
      "展開第一個考點連結",
      "有摘要且非整理中",
      panelName + " " + summary.slice(0, 105),
      summary.length > 45 && !summary.includes("整理中"),
    );
    await esc();
    await until("location.pathname==='/chapters/411'");
    await click(/題目瀏覽|^題目$/, true);
    await until("!!pick(/直接顯示答案/)");
    await click(/^(全部)?展開$/);
    const counts = (await main()).match(/[\d,]+ 題/)?.[0];
    await record("1.3", "切題目並展開", "各節題數好懂", counts || "未找到", counts ? manual : false);
    const option = await click(/^A\s*選項/);
    await sleep();
    const id = await qid();
    const detail = await js("(" + firstQ + ")?.innerText||''");
    await record(
      "1.3",
      "展開小節選 A",
      "能答且顯示詳解",
      id + " " + option.slice(0, 6) + " " + detail.slice(-80),
      !!option && /正解/.test(detail) && /詳解/.test(detail),
    );
    if (width === 1440) {
      await record(
        "1.7",
        "找只做沒做過、只做錯題",
        "原地登入說明",
        "篩選入口 " +
          (await js(
            "btn().filter(e=>/沒做過|只做錯題/.test(label(e))).map(label).join('、')||'未見，僅有梯次範圍'",
          )),
        revised,
      );
      await auditText(detail);
      const old = await url();
      const tag = await click(/^肥胖$/);
      const opened = (await body()).includes("看這個疾病的題目") && old === (await url());
      await outside();
      const shut = !(await body()).includes("看這個疾病的題目");
      await record(
        "4.5",
        "詳解點肥胖、點外面",
        "原地開卡並關閉",
        tag + " 原地開啟 " + opened + "，關閉 " + shut,
        tag ? opened && shut : manual,
      );
      const t = "pick(/^護理緒論/)";
      await scroll(t);
      const y = await js("scrollY");
      const entry = await click(t);
      if (entry) {
        await until("!!pick(/看完整頁面/)");
        const full = await click(/看完整頁面/, true);
        if (full) {
          await back();
          if (new URL(await url()).pathname.startsWith("/k/")) await esc();
          await until("location.pathname==='/chapters/411'");
          await wait(900);
          const restored = await js(
            "$$('[data-chain-id]').find(e=>e.dataset.chainId===" +
              JSON.stringify(id) +
              ")?.innerText.includes('【考點】')",
          );
          const dy = (await js("scrollY")) - y;
          await record(
            "4.4",
            "詳解→知識面板→完整頁→上一頁",
            "同題保留詳解與位置",
            id + " 詳解 " + restored + "，捲動差 " + dy + "px",
            restored && Math.abs(dy) < 20 ? true : manual,
          );
        } else await record("4.4", "點詳解表格", "有完整頁入口", "未定位入口", manual);
        await esc();
      } else await record("4.4", "找詳解表格", "能開啟", "未定位", manual);
    }
  }
  async function outside() {
    for (const type of ["mousePressed", "mouseReleased"])
      await send("Input.dispatchMouseEvent", { type, x: 3, y: 4, button: "left", clickCount: 1 });
    await sleep();
  }
  async function back() {
    await wait(1050);
    await js("history.back()");
    await wait(1900);
  }
  async function auditText(text) {
    const hit =
      text.match(/(?:[pP]\.\s*\d{2,}|第\s*\d+\s*頁|\([^()\n]{0,20}[\u4e00-\u9fff][^()\n]{0,20}\))/g) || [];
    await record(
      "4.14",
      "抽查正文或詳解",
      "無課本頁碼，中文括號全形",
      text.length + " 字，疑似 " + hit.length + " 處 " + hit.slice(0, 3).join("、"),
      hit.length || text.length < 100 ? manual : true,
      "低",
    );
  }
  async function guardMark(r) {
    const name = await click(r);
    const dialogText = await js("(" + dialog + ")?.innerText||''");
    await esc();
    const pressed = await js("pick(" + r + ")?.getAttribute('aria-pressed')");
    await record(
      "1.5",
      "點 " + r.source + " 再 Esc",
      "只要求登入，未選取",
      dialogText.slice(0, 92) + " aria-pressed=" + pressed,
      !name || pressed === null ? manual : /登入/.test(dialogText) && pressed === "false",
    );
  }
  async function enter(p, entry) {
    await go(p);
    const label = await click(entry, true);
    await until("!!pick(/不會，看答案/)");
    const info = (await main()).match(/沒登入[^\n]+/)?.[0];
    const auth = await login();
    const good = !!(label && info?.includes("離開後不會保存") && auth && /\/quiz/.test(await url()));
    await record(
      "1.4",
      p + " → " + label,
      "直接作答、訪客提示與登入",
      info + "；登入 " + auth,
      good ? (/刷本章|前往刷題|刷相關考題|刷本篇/.test(label) ? revised : true) : false,
      good ? "低" : "高",
    );
    return good;
  }
  async function reportLink() {
    const id = await qid();
    await click(/^回報題目問題$/);
    await until("!!document.querySelector('a[href^=\"https://docs.google.com/forms/\"]')");
    const href = await js("document.querySelector('a[href^=\"https://docs.google.com/forms/\"]')?.href");
    const value = href && new URL(href).searchParams.get("entry.245569202");
    await record(
      "1.9",
      "開回報視窗、只讀網址",
      "表單預填當題 ID",
      id + " → " + href,
      !!id && value?.split(" ")[0] === id,
    );
    await esc();
  }
  async function finish() {
    // All answer actions are local guest controls. No form submissions.
    const n = await js("$$('select').find(s=>s.innerText.includes('未答'))?.options.length||11");
    for (let i = 0; i < Math.min(n, 220); i++) {
      if (await js("!!pick(/^不會，看答案$/)")) await click(/^不會，看答案$/, false, 160);
      if (await js("!!pick(/^交卷$/)")) break;
      if (!(await click(/^下一題/, false, 180))) break;
    }
    await click(/^交卷$/);
    if ((await body()).includes("確定要交卷"))
      await click("$$('dialog button,[role=dialog] button').find(e=>label(e)==='交卷')");
    await wait(700);
    return await main();
  }
  async function rounds() {
    for (let i = 1; i <= 4; i++) {
      if (i > 1) await go(chapter + "/quiz");
      if (i === 1) {
        await reportLink();
        await guardMark(/^收藏這一題$/);
      }
      await click(/^B\s*選項/);
      const wrong = (await main()).includes("答錯");
      if (i === 1) {
        await guardMark(/^觀念不熟$/);
        await click(/^離開$/);
        const leave = await js("(" + dialog + ")?.innerText||''");
        await record("1.6", "作答中按離開", "離開後這輪不會保存", leave, leave.includes("離開後這輪不會保存"));
        await esc();
      }
      await js("scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})");
      await sleep();
      // 臨時測驗與公開題卡的額度不同，見 docs/網站/提示/登入提示.md。
      const msg = (await main()).split("\n").filter((x) => x.includes("登入"));
      await record(
        "1.8",
        "第 " + i + " 輪首題選 B",
        "前三輪詳解下提示，第 4 輪消失",
        "答錯 " + wrong + "，登入文案 " + JSON.stringify(msg),
        wrong ? (msg.length > 0 === i < 4 ? true : revised) : manual,
      );
      const result = await finish();
      const text = result.split("\n").filter((x) => /補存|登入|正確率/.test(x));
      if (i === 1)
        await record(
          "1.6",
          "答完 Ch01 交卷",
          "成績與這輪不會補存",
          text.join(" "),
          /正確率/.test(result) && /不會補存/.test(result) && !result.includes("未答題數"),
          "高",
        );
      await record(
        "1.8",
        "第 " + i + " 輪成績",
        "前三輪提示，第 4 輪消失",
        text.join(" "),
        /正確率/.test(result) ? (/登入/.test(result) === i < 4 ? true : revised) : manual,
      );
    }
  }
  async function support() {
    await go("/support");
    for (const [name, code] of Object.entries({
      100: "DBBBECA",
      300: "D94E00C",
      500: "254F3C5",
      "1,000": "6AD0710",
      自訂: "95CE59D",
    })) {
      const chip = await click(
        "$$('[aria-label=贊助金額] button').find(e=>label(e).replace('NT$','').trim()===" +
          JSON.stringify(name) +
          ")",
      );
      const a = await js("(()=>{const a=pick(/^前往贊助/);return [a?.href,a?.target,a&&label(a)]})()");
      await record(
        "1.10",
        "只選金額 " + name,
        "綠界網址及金額參數",
        chip + " " + a.join(" ") + " 參數 " + ((a[0] && new URL(a[0]).search) || "無"),
        chip &&
          a[0] === "https://p.ecpay.com.tw/" + code &&
          a[1] === "_blank" &&
          a[2].includes(name === "自訂" ? "贊助" : name)
          ? revised
          : false,
      );
    }
  }
  async function missing() {
    for (const p of ["/exams/999-1/BM", "/chapters/999999"]) {
      await go(p);
      for (const mode of ["light", "dark"]) {
        await media(mode);
        await sleep();
        const text = await body();
        const ok =
          /找不到/.test(text) &&
          (await js("!!document.querySelector('a[href=\"/\"]')&&!!document.querySelector('a[href=\"/search\"]')"));
        await record(
          "1.12",
          mode + " 亂打網址",
          "中文 404、首頁搜尋與可讀配色",
          text.slice(0, 95),
          ok ? manual : false,
          "低",
        );
      }
    }
    await media("light");
  }
  async function publicCards() {
    await size(1440);
    for (const flag of ["unanswered", "wrong"]) {
      const p = chapter + "/quiz?" + flag + "=1";
      await go(p);
      const text = await main(),
        auth = await login();
      await record(
        "1.7",
        "直接開 " + flag,
        "留在原頁並要求登入",
        text.slice(0, 100) + " " + auth,
        new URL(await url()).searchParams.get(flag) === "1" && !!auth && text.includes("登入後"),
      );
    }
    for (let i = 1; i <= 4; i++) {
      await go(chapter + "?view=quiz");
      await click(/^(全部)?展開$/);
      await until("!!pick(/^B\\s*選項/)");
      const id = await qid();
      const opt = await click(/^B\s*選項/);
      await wait(650);
      const text = await js("(" + firstQ + ")?.innerText||''");
      const hint = text.includes("登入後會記住這題");
      const wrong = /正解\s*A|選項 A：[^]*正解[^]*選項 B/.test(text);
      await scroll(firstQ);
      await record(
        "1.8",
        "公開題卡第 " + i + " 次選 B",
        "1–3 顯示，第 4 次消失",
        id + " 正解 A " + wrong + "，提示 " + hint + "，" + text.slice(-42),
        opt && wrong ? hint === i <= 3 : manual,
      );
    }
  }
  if (suite === "cards") await publicCards();

  async function guest() {
    for (const w of [1440, 390]) {
      await size(w);
      await block("1.1", "首頁", home);
      await block("1.2", "章節", chapterFlow);
      if (await enter(chapter, /^(刷本章|開始測驗)$/)) {
        if (w === 1440) await block("1.6", "訪客四輪", rounds);
        else {
          await click(/^A\s*選項/);
          await guardMark(/^不確定$/);
        }
      }
      await enter("/diseases/糖尿病", /^前往刷題|^全部題$/);
      await enter("/learn/heart-failure", /刷(本篇)?相關考題/);
      await block("1.11", "心衰竭", heart);
      if (w === 1440) {
        for (const p of ["/quiz", "/mistakes", "/favorites", "/stats"]) {
          await go(p);
          const text = await main(),
            auth = await login();
          await record(
            "1.7",
            "直接開 " + p,
            "原地登入說明與按鈕",
            text.slice(0, 115) + " " + auth,
            new URL(await url()).pathname === p && !!auth && text.includes("登入"),
          );
        }
        await support();
        await missing();
      } else await record("1.13", "重走 1、3、4、11", "手機可讀", "各步見 390 列，核對手機版", manual, "低");
    }
  }

  async function search(term, slug, id) {
    await go("/search?q=" + term);
    const e = "$$('main a').find(e=>e.pathname==='/learn/" + slug + "')";
    const found = await until("!!" + e, 90);
    const list = await js("$$('main a').map(e=>e.pathname).slice(0,4)");
    const clicked = found && (await click(e, true));
    await until("!!document.querySelector('main .kb-link')");
    const text = await main();
    const count = text.match(/本段練習・\s*\d+\s*題/)?.[0];
    // 頁首題數（「（依章節對照）」小字已在第 116 節刪除，改認「相關考題 N 題」）
    const related = text.match(/相關考題\s*\d+\s*題/)?.[0]?.replace(/\s+/g, " ");
    const good =
      clicked && list[0] === "/learn/" + slug && text.includes(term) && !!related && !!count;
    await record(
      id,
      "搜尋 " + term + "，點文章",
      "知識優先、正確文章、相關考題數與本段練習",
      "前四連結 " + list + "，標題 " + clicked + "，" + related + "，" + count,
      !!good,
    );
    return !!clicked;
  }
  async function inline(id) {
    const el = "$$('main a.kb-link').find(visible)";
    await scroll(el);
    const y = await js("scrollY"),
      start = await url();
    const point = await js("(()=>{const r=(" + el + ").getClientRects()[0];return {x:r.x+4,y:r.y+5}})()");
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", ...point });
    await wait(750);
    const clicked = await js("label(" + el + ")");
    const preview = await js("$$('[role=tooltip]').at(-1)?.innerText");
    if (preview) await click("$$('[role=tooltip] a').at(-1)", true);
    else await click(el, true);
    const target = await url();
    if (target !== start) await back();
    const diff = (await js("scrollY")) - y;
    await record(
      id,
      "文中連結→前往→上一頁",
      "預覽、可前往並回原位",
      clicked + "，預覽 " + preview?.slice(0, 36) + "，前往 " + target + "，捲動差 " + diff + "px",
      preview && target !== start && (await url()) === start && Math.abs(diff) < 30 ? true : manual,
    );
  }
  async function mobileTable() {
    const target = "$$('main .kb-table-wrap')[0]";
    await scroll(target);
    const result = await js(
      "(()=>{const t=" +
        target +
        ";if(!t)return null;t.click();t.scrollLeft=100;return [t.scrollLeft,$$('button.kb-table-expand').length,t.clientWidth,t.scrollWidth]})()",
    );
    await sleep();
    await record(
      "1.11",
      "點行內表格並橫捲",
      "可讀表格",
      "捲動量、放大鈕數、容器寬、表寬 " + JSON.stringify(result),
      result?.[0] && !result[1] ? revised : manual,
      "低",
    );
  }
  async function heart() {
    if (!(await search("心衰竭", "heart-failure", "1.11"))) return;
    for (const [what, selector, test] of [
      ["表格", "button.kb-table-expand", "關閉表格"],
      ["圖片", "button[aria-label^=放大檢視]", "縮小"],
    ]) {
      if (width < 768 && what === "表格") {
        await mobileTable();
        continue;
      }
      const name = await click("$$('" + selector + "')[0]");
      await sleep();
      const open = await js("!!pick(/" + test + "/)");
      await record("1.11", "點" + what, "開啟放大", name + " 開啟 " + open, !!name && open);
      await esc();
    }
    await inline("1.11");
    if (width < 768) await click(/目錄$/);
    const toc = await click("$$('nav a[href*=\"#\"]').filter(visible)[2]", true);
    await record(
      "1.11",
      "點目錄",
      "跳至指定段落",
      toc + "，Y=" + (await js("scrollY")),
      toc && (await js("scrollY>0")) ? true : manual,
    );
    await auditText(await main());
  }
  if (suite === "chapter") {
    await size(390);
    await chapterFlow();
    await enter("/learn/heart-failure", /刷(本篇)?相關考題/);
    await go("/learn/heart-failure");
    await mobileTable();
    await size(1440);
    await chapterFlow();
  }
  if (["guest", "all"].includes(suite)) {
    await guest();
    await publicCards();
  }

  async function diabetes() {
    if (!(await search("糖尿病", "diabetes", "4.1"))) return;
    await auditText(await main());
    await inline("4.2");
    await practice();
  }
  async function foundation() {
    await go("/learn/chest-tube");
    const basics = await click("$$('details.kb-basics summary')[0]");
    const link = await js("$$('.kb-basics[open] a').find(e=>label(e).includes('看完整頁面'))?.href");
    await scroll("$$('.kb-basics[open]')[0]");
    await record(
      "4.2",
      "胸管展開想打好基礎",
      "底部看完整頁面",
      basics.slice(0, 32) + " " + (link || "無完整頁連結，本文補充"),
      link ? true : basics ? revised : manual,
    );
  }
  async function practice() {
    if (new URL(await url()).pathname !== "/learn/diabetes") await go("/learn/diabetes");
    const quiz = await click(/刷(本篇)?相關考題/, true);
    if (!(await until("!!pick(/不會，看答案/)")))
      return record("4.2", "相關考題", "作答後可回原頁", "入口 " + quiz, manual);
    const total = await js("$$('select').find(s=>s.innerText.includes('未答'))?.options.length");
    const result = await finish();
    const done = result.includes("正確率");
    if (done) await click(/^返回$/, true);
    await record(
      "4.2",
      quiz + " 做完返回",
      "回到糖尿病文章",
      "總題數 " + total + "，有成績 " + done + "，落點 " + (await url()),
      done && new URL(await url()).pathname === "/learn/diabetes" ? revised : manual,
    );
  }
  async function learn() {
    await go("/learn");
    const first = await click("$$('main a[href^=\"/learn/system/\"]')[0]", true);
    await record("4.3", "知識庫→系統", "能判斷閱讀起點", first + " " + (await main()).slice(0, 100), manual);
  }
  async function abg() {
    await go("/learn/abg");
    const name = await click(
      "$$('button.kb-table-expand').find(e=>e.getAttribute('aria-label')?.includes('原發問題'))",
    );
    const star = await js("$$('.kb-table-reader button').map(label).filter(x=>x.includes('收藏'))");
    const opened = await click(/^開啟獨立頁面$/, true);
    const yes = new URL(await url()).pathname.startsWith("/tables/tbl_");
    await record(
      "4.6",
      "動脈血氣分析→判讀步驟→獨立頁",
      "/tables/tbl_…，檢查訪客星號",
      name +
        " " +
        opened +
        "，彈窗 " +
        star +
        "，獨立頁 " +
        (await js("btn().map(label).filter(x=>x.includes('收藏')).slice(0,4)")) +
        "，登入後同步未測",
      yes ? revised : manual,
    );
  }
  async function compare() {
    await size(500);
    await go(chapter + "?view=quiz");
    const name = await click(/人體正常老化/);
    await until("!!document.querySelector('dialog table,[role=dialog] table')");
    const data = await js(
      "(()=>{let d=" +
        dialog +
        ";if(!d)return null;let s=[d,...d.querySelectorAll('*')].find(e=>e.scrollWidth>e.clientWidth&&['auto','scroll'].includes(getComputedStyle(e).overflowX));if(s)s.scrollLeft=90;return {scroll:s?.scrollLeft,width:s?.scrollWidth,cells:[...d.querySelectorAll('tr:first-child>*')].slice(0,6).map(e=>e.clientWidth),italic:d.querySelectorAll('i,em').length,raw:/\\*[^*\\n]+\\*/.test(d.innerText)}})()",
    );
    await record(
      "4.13",
      "500 開比較表、水平捲動",
      "可橫捲，欄寬正常、出處斜體無裸星號",
      name + " " + JSON.stringify(data),
      data?.raw ? false : manual,
      "低",
    );
    await js("(" + dialog + ")?.querySelector('em,i')?.scrollIntoView({block:'center'})");
    await sleep();
    await record(
      "4.13",
      "查看出處",
      "斜體正確",
      await js("(" + dialog + ")?.innerText.slice(-95)||'未找到彈窗'"),
      manual,
      "低",
    );
    await esc();
  }
  async function select(re) {
    const result = await js(
      "(()=>{for(let e of $$('select')){let o=[...e.options].find(o=>" +
        re +
        ".test(o.text));if(o){e.value=o.value;e.dispatchEvent(new Event('change',{bubbles:true}));return o.text}}})()",
    );
    await wait(1400);
    return result;
  }
  async function disease() {
    await size(1440);
    await go("/diseases");
    const controls = await js("btn().map(label).filter(t=>/每頁|下一頁|展開全部/.test(t)).slice(0,4)");
    await record(
      "4.8",
      "疾病索引找分頁",
      "編號、換頁、每頁筆數",
      "控制 " +
        JSON.stringify(controls) +
        "，下拉數 " +
        (await js("$$('select').length")) +
        "，常見疾病格與左側清單",
      revised,
    );
    await go("/diseases/糖尿病");
    const filters = await js("$$('select').map(e=>e.options[0]?.text)");
    await record(
      "4.8",
      "找作答狀態",
      "可篩作答狀態",
      "訪客下拉選單 " + filters.join("、") + "，作答狀態限登入",
      revised,
    );
    for (const order of ["新到舊", "舊到新"]) {
      const opt = await select(new RegExp(order));
      await until("location.search.includes('sort=new')===" + (order === "新到舊"), 55);
      await wait(850);
      const ids = await js("$$('[data-chain-id]').filter(visible).map(e=>e.dataset.chainId)");
      const rank = ["BM", "FA", "MS", "OP", "PC"];
      const sorted = ids.toSorted((a, b) => {
        const [s, g, n] = a.replace("_makeup", "m").split("_"),
          [t, h, m] = b.replace("_makeup", "m").split("_");
        return (
          s.localeCompare(t) * (order === "新到舊" ? -1 : 1) ||
          rank.indexOf(g) - rank.indexOf(h) ||
          Number(n) - Number(m)
        );
      });
      await record(
        "4.8",
        "切 " + order,
        "同梯按考科、題號遞增",
        "首組 " + ids.join("、"),
        !opt || ids.length < 2 ? manual : ids.join() === sorted.join(),
      );
    }
    await size(390);
    await go("/diseases/思覺失調症");
    const page = await select(/每頁 10 題/);
    const group = await select(/121.130/);
    const bounds = await js(
      "btn().filter(e=>/上一組|下一組/.test(e.getAttribute('aria-label')||label(e))).map(e=>[e.getBoundingClientRect().left,e.getBoundingClientRect().right])",
    );
    await record(
      "4.9",
      "選 10 題一組、第 13 組",
      "翻頁鈕在視窗內",
      page + " " + group + " 按鈕左右界 " + JSON.stringify(bounds) + "，橫溢 " + (await overflow()),
      page && group && bounds.length >= 2
        ? bounds.every(([l, r]) => l >= 0 && r <= 390) && (await overflow()) <= 0
        : manual,
    );
  }
  async function trends() {
    await size(390);
    await go("/exams/trends");
    for (const type of ["題數", "佔比"]) {
      const toggle = await click(new RegExp("^" + type));
      for (const n of [3, 5, 10]) {
        const year = await click(new RegExp("^近 " + n + " 年"));
        const header = (await main()).match(/章・近 \d+ 年[^\n]*/)?.[0];
        const dx = await overflow();
        await record(
          "4.10",
          "切 " + type + " " + n + " 年",
          "區間更新、無橫溢",
          toggle + " " + header + " 溢出 " + dx,
          !!year && !!toggle && !!header?.includes("章・近 " + n + " 年") && dx <= 0,
        );
      }
    }
    const name = await click("$$('summary').find(e=>label(e).includes('章節策略分析'))");
    await record(
      "4.10",
      "展開章節策略分析",
      "手機無跑版",
      name.slice(0, 40) + " 開啟 " + (await js("$$('details[open]').length")) + " 橫溢 " + (await overflow()),
      manual,
      "低",
    );
  }
  async function appearance() {
    await size(1440);
    await go("/");
    for (const mode of ["dark", "light", "system"]) {
      await media(mode === "dark" ? "light" : "dark");
      await js(
        "(()=>{const p=JSON.parse(localStorage.getItem('prefs:v1')||'{}');p.theme='" +
          mode +
          "';localStorage.setItem('prefs:v1',JSON.stringify(p));document.cookie='theme=" +
          mode +
          ";path=/'})()",
      );
      await go("/");
      const state = await themeState();
      await record(
        "8.9",
        "以暫存偏好設定 " + mode + " 後重載",
        "保留外觀設定",
        state,
        state.startsWith(mode + " "),
      );
    }
    await media("dark");
    await go(chapter);
    const href = await js("pick(/匯出本章 PDF/)?.href");
    if (href && new URL(href).pathname === "/print/questions") await go(href);
    await send("Emulation.setEmulatedMedia", {
      media: "print",
      features: [{ name: "prefers-color-scheme", value: "dark" }],
    });
    await sleep();
    const colors = await js(
      "[document.documentElement,document.body,main()].map(e=>getComputedStyle(e).backgroundColor)",
    );
    await record(
      "4.12",
      "深色系統→匯出本章 PDF 連結、模擬列印",
      "有按鈕、列印白底",
      href + " html/body/main " + colors.join(" / "),
      href && colors.includes("rgb(255, 255, 255)") ? true : manual,
    );
  }
  if (suite === "filters") {
    await disease();
    await size(1440);
    await foundation();
  }
  if (["learn", "all"].includes(suite)) {
    await size(1440);
    for (const [id, fn] of [
      ["4.3", learn],
      ["4.6", abg],
      ["4.13", compare],
      ["4.8", disease],
      ["4.10", trends],
      ["8.9", appearance],
      ["4.2", foundation],
      ["4.1", diabetes],
    ]) {
      await media("light");
      await block(id, fn.name, fn);
    }
  }
} finally {
  cdp?.close();
  if (chrome.exitCode === null)
    await new Promise((r) => {
      chrome.once("exit", r);
      chrome.kill();
      setTimeout(r, 3000).unref();
    });
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
