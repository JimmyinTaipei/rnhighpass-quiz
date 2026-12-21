#!/usr/bin/env node
/**
 * 共用 Headless Chrome CDP 截圖工具（無額外相依套件，需 Node 22+ 與本機 Google Chrome）。
 *
 * 常用參數：
 *   --base <url>         基底網址（預設 http://localhost:3400）
 *   --out <dir>          輸出資料夾（預設 docs/specs/round-1206）
 *   --urls <list>        逗號分隔路徑或 name=url（例：home=/,plan=/plan?demo-plan=active）
 *   --theme <mode>       light | dark | both（預設 light）
 *   --width <px>         視窗寬度（預設 1440）
 *   --height <px>        視窗高度（預設 900；width <= 500 未指定高度時自動 844）
 *   --mobile             等同 --width 390 --height 844 --device-mobile
 *   --ls <json>          預設寫入的 localStorage 鍵值 JSON（物件值自動 JSON.stringify）
 *   --clear-ls           進入目標頁前先清空 localStorage
 *   --wait <ms>          載入完成後額外等待毫秒（預設 600）
 *   --full               全頁截圖（預設僅擷取目前視窗）
 *   --shots <file|->     進階批次清單 JSON（支援每張獨立 url / theme / width / localStorage / click / eval / evalOnLoad）
 *   --port <cdpPort>     Chrome DevTools 連線埠（預設自動分配）
 */

import { pathToFileURL } from "node:url";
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

function parseArgs(argv) {
  const opts = {
    base: "http://localhost:3400",
    out: "docs/specs/round-1206",
    urls: [],
    theme: "light",
    width: 1440,
    height: null,
    mobile: false,
    ls: null,
    clearLs: false,
    wait: 600,
    full: false,
    shots: null,
    port: null,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) throw new Error(`缺少參數值：${arg}`);
      return argv[++i];
    };
    if (arg === "--base") opts.base = next();
    else if (arg === "--out") opts.out = next();
    else if (arg === "--urls") opts.urls.push(...next().split(",").map((s) => s.trim()).filter(Boolean));
    else if (arg === "--theme") opts.theme = next();
    else if (arg === "--width") opts.width = Number(next());
    else if (arg === "--height") opts.height = Number(next());
    else if (arg === "--mobile") {
      opts.mobile = true;
      opts.width = 390;
      opts.height = 844;
    } else if (arg === "--ls") opts.ls = JSON.parse(next());
    else if (arg === "--clear-ls") opts.clearLs = true;
    else if (arg === "--wait") opts.wait = Number(next());
    else if (arg === "--full") opts.full = true;
    else if (arg === "--shots") opts.shots = next();
    else if (arg === "--port") opts.port = Number(next());
    else if (!arg.startsWith("-")) opts.urls.push(arg);
    else throw new Error(`未知參數：${arg}`);
  }

  if (opts.height === null) {
    opts.height = opts.width <= 500 ? 844 : 900;
  }
  return opts;
}

function slugFromUrl(rawUrl) {
  const u = new URL(rawUrl, "http://localhost");
  const cleanPath = u.pathname === "/" ? "home" : u.pathname.replace(/^\/+|\/+$/g, "").replace(/[^\w-]+/g, "-");
  const query = u.search ? `-${u.search.slice(1).replace(/[^\w-]+/g, "-")}` : "";
  return `${cleanPath}${query}`;
}

function buildJobs(opts) {
  if (opts.shots) {
    const raw =
      opts.shots === "-"
        ? fs.readFileSync(0, "utf8")
        : fs.readFileSync(opts.shots, "utf8");
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : parsed.shots;
    if (!Array.isArray(list)) throw new Error("--shots 必須為陣列或含 shots 陣列");
    return list.map((item, idx) => ({
      name: item.name ?? `shot-${idx + 1}.png`,
      url: item.url ?? "/",
      theme: item.theme ?? opts.theme,
      width: item.width ?? opts.width,
      height: item.height ?? ((item.width ?? opts.width) <= 500 ? 844 : opts.height),
      mobile: item.mobile ?? (item.width ?? opts.width) <= 500,
      clearLs: item.clearLs ?? opts.clearLs,
      ls: item.ls ?? opts.ls,
      click: item.click ?? null,
      roundTrip: item.roundTrip ?? null,
      evalBefore: item.evalBefore ?? null,
      evalOnLoad: item.evalOnLoad ?? null,
      evalAfter: item.evalAfter ?? null,
      wait: item.wait ?? opts.wait,
      full: item.full ?? opts.full,
    }));
  }

  const urls = opts.urls.length > 0 ? opts.urls : ["/"];
  const themes = opts.theme === "both" ? ["light", "dark"] : [opts.theme];
  const jobs = [];
  for (const entry of urls) {
    const eq = entry.indexOf("=");
    const explicitName = eq > 0 && !entry.startsWith("/") ? entry.slice(0, eq) : null;
    const url = explicitName ? entry.slice(eq + 1) : entry;
    const baseName = explicitName ?? slugFromUrl(url);
    for (const theme of themes) {
      jobs.push({
        name: `${baseName}-${theme}-${opts.width}.png`,
        url,
        theme,
        width: opts.width,
        height: opts.height,
        mobile: opts.mobile || opts.width <= 500,
        clearLs: opts.clearLs,
        ls: opts.ls,
        click: null,
        evalBefore: null,
        evalOnLoad: null,
        evalAfter: null,
        wait: opts.wait,
        full: opts.full,
      });
    }
  }
  return jobs;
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
      consoleErrors.push(JSON.stringify(msg.params.args));
    } else if (msg.method === "Runtime.exceptionThrown") {
      exceptions.push(JSON.stringify(msg.params.exceptionDetails));
    }
  });

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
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

function fullTarget(base, rawUrl) {
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  const normalizedBase = base.replace(/\/+$/, "");
  const normalizedPath = rawUrl.startsWith("/") ? rawUrl : `/${rawUrl}`;
  return `${normalizedBase}${normalizedPath}`;
}

async function applyThemeAndStorage(cdp, job) {
  const lsPayload = job.ls ? JSON.stringify(job.ls) : "null";
  await cdp.evalJs(`(() => {
    if (${job.clearLs ? "true" : "false"}) {
      localStorage.clear();
    }
    const entries = ${lsPayload};
    if (entries && typeof entries === "object") {
      for (const [k, v] of Object.entries(entries)) {
        if (v === null || v === undefined) localStorage.removeItem(k);
        else localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
      }
    }
    const theme = ${JSON.stringify(job.theme)};
    if (theme === "dark" || theme === "light") {
      let prefs = {};
      try {
        prefs = JSON.parse(localStorage.getItem("prefs:v1") || "{}") || {};
      } catch {}
      prefs.theme = theme;
      localStorage.setItem("prefs:v1", JSON.stringify(prefs));
      document.cookie = "theme=" + theme + "; path=/";
      document.documentElement.setAttribute("data-theme", theme);
    }
  })()`);
}

export async function runShots(argv, cases, interact) {
  const opts = parseArgs(argv);
  const jobs = cases ?? buildJobs(opts);
  fs.mkdirSync(opts.out, { recursive: true });

  const cdpPort = opts.port ?? (await getFreePort());
  const chromePath = findChrome();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "rnhighpass-shot-"));

  const chrome = spawn(
    chromePath,
    [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      `--remote-debugging-port=${cdpPort}`,
      `--user-data-dir=${userDataDir}`,
      `--window-size=${opts.width},${opts.height}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  const results = [];
  try {
    const wsUrl = await waitForCdp(cdpPort);
    const cdp = createCdp(wsUrl);
    await cdp.ready;
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Emulation.setEmulatedMedia", { features: [] });

    // 先進同 origin 頁面以便操作 localStorage／cookie
    await cdp.goto(fullTarget(opts.base, "/"), 200);

    for (const job of jobs) {
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: job.width,
        height: job.height,
        deviceScaleFactor: 1,
        mobile: Boolean(job.mobile),
      });

      if (interact) await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: Boolean(job.mobile) });
      if (job.evalBefore) {
        await cdp.evalJs(job.evalBefore);
      }

      await applyThemeAndStorage(cdp, job);
      // evalOnLoad：每次載入新文件時、頁面程式跑之前執行（例：改寫 fetch("/api/me") 假裝登入）；這張拍完就移除
      const onLoad = job.evalOnLoad
        ? await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: job.evalOnLoad })
        : null;
      const targetUrl = fullTarget(opts.base, job.url);
      await cdp.goto(targetUrl, job.wait);

      if (job.theme === "dark" || job.theme === "light") {
        await cdp.evalJs(
          `document.documentElement.setAttribute("data-theme", ${JSON.stringify(job.theme)})`,
        );
      }

      if (job.click) {
        await cdp.evalJs(`(() => {
          const sel = ${JSON.stringify(job.click)};
          const el = document.querySelector(sel);
          if (!el) throw new Error("找不到點擊目標：" + sel);
          el.click();
        })()`);
        await new Promise((r) => setTimeout(r, 400));
      }

      if (job.roundTrip) {
        // 真正跨文件後再按上一頁，等頁面載入和錨點展開完成。
        const until = async (expression) => {
          for (let i = 0; i < 100; i++) {
            await new Promise(r => setTimeout(r, 100));
            if (await cdp.evalJs(expression).catch(() => false)) return;
          }
          throw new Error("往返等待逾時 " + expression);
        };
        await cdp.evalJs(`document.querySelector(${JSON.stringify(job.roundTrip.click)}).click()`);
        await until(job.roundTrip.arrived);
        await cdp.evalJs("history.back()");
        await until(job.roundTrip.returned);
        await new Promise(r => setTimeout(r, job.wait));
      }
      if (onLoad) await cdp.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: onLoad.identifier });

      let evalOutput = interact ? await interact(cdp, job) : null;
      if (job.evalAfter) {
        evalOutput = await cdp.evalJs(job.evalAfter);
      }

      let captureOptions = { format: "png" };
      if (job.full) {
        const metrics = await cdp.send("Page.getLayoutMetrics");
        const contentSize = metrics.cssContentSize ?? metrics.contentSize;
        if (contentSize) {
          captureOptions = {
            format: "png",
            captureBeyondViewport: true,
            clip: {
              x: 0,
              y: 0,
              width: Math.ceil(contentSize.width),
              height: Math.ceil(contentSize.height),
              scale: 1,
            },
          };
        }
      }

      const { data } = await cdp.send("Page.captureScreenshot", captureOptions);
      const outFile = path.join(
        opts.out,
        job.name.endsWith(".png") ? job.name : `${job.name}.png`,
      );
      fs.writeFileSync(outFile, Buffer.from(data, "base64"));

      results.push({
        file: outFile,
        url: targetUrl,
        theme: job.theme,
        width: job.width,
        height: job.height,
        evalOutput,
      });
    }

    console.log(
      JSON.stringify(
        {
          shots: results,
          consoleErrors: cdp.consoleErrors,
          exceptions: cdp.exceptions,
        },
        null,
        2,
      ),
    );
    cdp.close();
    if (cdp.consoleErrors.length > 0 || cdp.exceptions.length > 0) {
      process.exitCode = 1;
    }
  } finally {
    // 12-11：以前 kill 完就立刻刪，Chrome 子程序還在寫檔，設定檔資料夾常刪不乾淨
    //（12-07 起累積 74 個、約 870 MB 在系統暫存區）。改成等 Chrome 真的結束再刪，並重試幾次
    await new Promise((resolve) => {
      if (chrome.exitCode !== null) return resolve();
      chrome.once("exit", resolve);
      chrome.kill("SIGKILL");
      setTimeout(resolve, 3000);
    });
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {
      // 忽略 Chrome 尚未釋放檔案鎖的清理錯誤
    }
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) runShots(process.argv.slice(2)).catch((err) => {
  console.error(err);
  process.exit(1);
});
