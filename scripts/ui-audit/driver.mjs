// UI 操作測試的共用驅動：獨立 Chrome、每個分頁各自的 cookie 與儲存空間、真實滑鼠／觸控／鍵盤事件。
// 需 Node 22+ 與本機 Google Chrome，不需額外套件。
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
export const SIZES = {
  mobile: { width: 390, height: 844, touch: true },
  tablet: { width: 820, height: 1180, touch: true },
  desktop: { width: 1440, height: 900, touch: false },
  landscape: { width: 844, height: 390, touch: true },
  ipadLandscape: { width: 1180, height: 820, touch: true },
  ipad13: { width: 1024, height: 1366, touch: true },
};

// 每一頁都注入：找得到、看得到、點得到，用同一套判斷
const HELPERS = `window.__ui = {
  all(sel) { return [...document.querySelectorAll(sel)].filter(n => n.getClientRects().length && n.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true })); },
  text(n) { return (n.getAttribute("aria-label") || n.innerText || "").replace(/\\s+/g, " ").trim(); },
  // 收合的 <details> 裡面仍有座標，所以用 checkVisibility 判斷。sel 可寫成 "button::文字"，文字以 = 開頭時要完全相同
  find(spec, nth = 0) {
    const cut = spec.indexOf("::");
    const sel = cut < 0 ? spec : spec.slice(0, cut), want = cut < 0 ? "" : spec.slice(cut + 2);
    const list = this.all(sel).filter(n => !want || (want[0] === "=" ? this.text(n) === want.slice(1) : this.text(n).includes(want)));
    return list.at(nth);
  },
  point(n) {
    const r = n.getClientRects()[0], b = r.width && r.height ? r : n.getBoundingClientRect();
    for (const [fx, fy] of [[.5,.5],[.25,.5],[.75,.5],[.5,.25],[.5,.75]]) {
      const x = b.x + b.width * fx, y = b.y + b.height * fy;
      const hit = document.elementFromPoint(x, y);
      if (hit && (n.contains(hit) || hit.contains(n) && hit.closest("a,button,label,summary") === n.closest("a,button,label,summary"))) return { x, y };
    }
    const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    return { covered: hit ? hit.tagName + "." + String(hit.className).slice(0, 80) : "畫面外", x: b.x, y: b.y };
  },
  bar() { return document.querySelector("[data-mobile-top-bar]")?.getBoundingClientRect().bottom ?? 0; },
};`;

export async function launch() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "rnh-ui-audit-"));
  const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
    "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const endpoint = await new Promise((resolve, reject) => {
    let log = "";
    chrome.stderr.on("data", (d) => {
      log += d;
      const m = /ws:\/\/\S+/.exec(log);
      if (m) resolve(m[0]);
    });
    chrome.once("exit", () => reject(Error("Chrome 沒有啟動\n" + log)));
    setTimeout(() => reject(Error("Chrome 啟動逾時")), 15000).unref();
  });
  const ws = new WebSocket(endpoint);
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
  let seq = 0;
  const waiting = new Map(), sessions = new Map();
  ws.onmessage = ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.id) {
      const w = waiting.get(msg.id);
      waiting.delete(msg.id);
      if (msg.error) w?.fail(Error(w.method + "：" + msg.error.message));
      else w?.ok(msg.result);
    } else sessions.get(msg.sessionId)?.(msg);
  };
  const send = (method, params = {}, sessionId) => new Promise((ok, fail) => {
    const id = ++seq;
    waiting.set(id, { ok, fail, method });
    ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });

  async function newPage(base, { size = "mobile", theme = "light", context, init = "" } = {}) {
    const view = SIZES[size];
    const browserContextId = context ?? (await send("Target.createBrowserContext")).browserContextId;
    const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const cdp = (method, params) => send(method, params, sessionId);
    const problems = [], failedRequests = [], dialogs = [];
    const urls = new Map();
    sessions.set(sessionId, ({ method, params }) => {
      if (method === "Runtime.exceptionThrown") problems.push("例外：" + (params.exceptionDetails.exception?.description ?? params.exceptionDetails.text).slice(0, 400));
      if (method === "Runtime.consoleAPICalled" && params.type === "error")
        problems.push("console：" + params.args.map(a => a.value ?? a.description ?? "").join(" ").slice(0, 400));
      if (method === "Log.entryAdded" && params.entry.level === "error") problems.push("log：" + params.entry.text.slice(0, 200) + " " + (params.entry.url ?? ""));
      if (method === "Network.requestWillBeSent") urls.set(params.requestId, params.request.method + " " + params.request.url);
      if (method === "Network.responseReceived" && params.response.status >= 400) failedRequests.push(params.response.status + " " + urls.get(params.requestId));
      if (method === "Page.javascriptDialogOpening") {
        dialogs.push(params.type);
        void cdp("Page.handleJavaScriptDialog", { accept: true });
      }
    });
    await Promise.all(["Page", "Runtime", "Log", "Network"].map(d => cdp(d + ".enable")));
    await cdp("Emulation.setDeviceMetricsOverride", { width: view.width, height: view.height, deviceScaleFactor: 1, mobile: view.touch });
    await cdp("Emulation.setTouchEmulationEnabled", { enabled: view.touch, maxTouchPoints: view.touch ? 5 : 1 });
    await cdp("Page.addScriptToEvaluateOnNewDocument", { source: HELPERS + `
      try { const p = JSON.parse(localStorage.getItem("prefs:v1") || "{}"); if (!p.theme) localStorage.setItem("prefs:v1", JSON.stringify({ ...p, theme: ${JSON.stringify(theme)} })); } catch {}
      ${init}` });

    async function js(expression) {
      const r = await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw Error((r.exceptionDetails.exception?.description ?? r.exceptionDetails.text).slice(0, 300) + "\n於 " + expression.slice(0, 160));
      return r.result.value;
    }
    async function until(expression, label = expression, ms = 12000) {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        if (await js(`Boolean(${expression})`).catch(() => false)) return;
        await sleep(60);
      }
      throw Error("等不到：" + label + "（" + await js("location.pathname+location.search+location.hash").catch(() => "?") + "）");
    }
    /** 捲動停下、版面高度不再變 */
    async function settle(ms = 4000) {
      const end = Date.now() + ms;
      let last = "", same = 0;
      while (Date.now() < end && same < 4) {
        const now = await js("[scrollY,document.documentElement.scrollHeight,location.href,document.querySelectorAll('dialog[open]').length].join()").catch(() => "x" + Math.random());
        same = now === last ? same + 1 : 0;
        last = now;
        await sleep(60);
      }
    }
    async function ready() {
      await until("document.readyState==='complete' && window.__ui", "頁面載入", 40000);
      // 選單鈕、分頁鈕要等 React 接手才有反應
      await until("[...document.querySelectorAll('button,a')].some(n=>Object.keys(n).some(k=>k.startsWith('__reactProps')))", "React 啟動", 30000);
      await settle();
    }
    async function goto(url) {
      await cdp("Page.navigate", { url: new URL(url, base).href });
      await sleep(120);
      await ready();
    }
    const q = (spec, nth = 0) => `__ui.find(${JSON.stringify(spec)},${nth})`;
    async function hit(expression, label) {
      const p = await js(`(()=>{const n=${expression};if(!n)return null;const r=n.getBoundingClientRect();
        const inBox=r.top>=0&&r.bottom<=innerHeight;if(!inBox||__ui.point(n).covered)n.scrollIntoView({block:"center",behavior:"instant"});return true})()`);
      if (!p) throw Error("找不到：" + label);
      const point = await js(`__ui.point(${expression})`);
      if (point.covered) throw Error("點不到（被蓋住）：" + label + " ← " + point.covered);
      return point;
    }
    async function clickAt({ x, y }, count = 1) {
      if (view.touch) {
        for (let i = 0; i < count; i++) {
          await cdp("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
          await cdp("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        }
      } else {
        await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
        for (let i = 1; i <= count; i++) {
          await cdp("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: i });
          await cdp("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: i });
        }
      }
    }
    const KEYS = { Escape: 27, Enter: 13, Tab: 9, ArrowDown: 40, ArrowUp: 38, ArrowLeft: 37, ArrowRight: 39, " ": 32, Home: 36, End: 35 };
    const page = {
      cdp, js, until, settle, ready, goto, q, size, view, base, problems, failedRequests, dialogs, context: browserContextId,
      sleep,
      exists: (spec, nth) => js(`Boolean(${q(spec, nth)})`),
      count: (sel) => js(`__ui.all(${JSON.stringify(sel)}).length`),
      waitFor: (spec, ms) => until(q(spec), spec, ms),
      gone: (spec, ms) => until("!" + q(spec), spec + " 消失", ms),
      async click(spec, { nth = 0, times = 1 } = {}) { await clickAt(await hit(q(spec, nth), spec), times); },
      async clickJs(expression, label = expression, times = 1) { await clickAt(await hit(expression, label), times); },
      clickAt,
      async key(key, modifiers = 0) {
        const code = KEYS[key] ?? key.toUpperCase().charCodeAt(0);
        const text = key === "Enter" ? "\r" : key.length === 1 ? key : undefined;
        await cdp("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", key, code: key.length === 1 && /[a-z]/i.test(key) ? "Key" + key.toUpperCase() : key, windowsVirtualKeyCode: code, text, modifiers });
        await cdp("Input.dispatchKeyEvent", { type: "keyUp", key, windowsVirtualKeyCode: code, modifiers });
      },
      wheel: (deltaY, x = view.width / 2, y = view.height / 2) => cdp("Input.dispatchMouseEvent", { type: "mouseWheel", x, y, deltaX: 0, deltaY }),
      /** 手指滑動；distance 為正＝往下讀（手指往上） */
      async swipe(distance, { x = view.width / 2, axis = "y" } = {}) {
        const y = view.height / 2 + Math.sign(distance) * 200;
        await cdp("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
        for (let i = 1; i <= 10; i++) {
          const move = -distance * i / 10;
          await cdp("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: axis === "x" ? x + move : x, y: axis === "x" ? y : y + move }] });
          await sleep(16);
        }
        await cdp("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      },
      type: (text) => cdp("Input.insertText", { text }),
      async back() { await js("history.back()").catch(() => {}); await sleep(150); await ready(); },
      async forward() { await js("history.forward()").catch(() => {}); await sleep(150); await ready(); },
      async reload() { await cdp("Page.reload"); await sleep(200); await ready(); },
      async offline(on) { await cdp("Network.emulateNetworkConditions", { offline: on, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); },
      async shot(file) {
        const { data } = await cdp("Page.captureScreenshot", { format: "png" });
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, Buffer.from(data, "base64"));
        return file;
      },
      active: () => js("(()=>{const n=document.activeElement;return n?n.tagName+(n.id?'#'+n.id:'')+' '+__ui.text(n).slice(0,40):''})()"),
      async close() { await send("Target.closeTarget", { targetId }).catch(() => {}); sessions.delete(sessionId); },
    };
    return page;
  }

  async function close() {
    ws.close();
    await new Promise((resolve) => {
      if (chrome.exitCode !== null) return resolve();
      chrome.once("exit", resolve);
      chrome.kill("SIGKILL");
      setTimeout(resolve, 3000);
    });
    // Chrome 子程序可能還在寫檔；刪不掉不影響測試結果
    await sleep(300);
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }); } catch {}
  }
  return { newPage, close };
}
