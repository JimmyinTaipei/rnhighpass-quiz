// Node 22. 獨立 Chrome --remote-debugging-port=19366 --user-data-dir=<空目錄>
// node scripts/e3-notes-check.mjs 19366 < steps.txt （每行一組，以空格 | 空格分隔）
// 訪客指令：/learn/abg | click ^參考值的段落筆記 | state | shot guest
// 手動登入後重連：state | shot returned
// 載入檢查：/favorites?tab=knowledge | loading | click ^筆記$ | wait 4000 | trace
// 經同意才在收藏本筆記頁執行 seed 21，會建立 21 則自由筆記。
// 12d：進第 2 頁並展開目標組後執行 returnNote，預期卡片仍在視窗內。
// 編輯器支援 type、enter、paste（以 \n 表示換行）。buttons 印出目前按鈕索引。
// 一般模式限未設定金鑰的測試帳號，登入前 Ctrl-D。CDP 沿用 e3-member-check。
// 需事先同意費用及由本人完成金鑰設定。node scripts/e3-notes-check.mjs 19366 ai
// 設定頁只執行 usage，第三欄 true 表示可貼上新金鑰（未設定）。不開網路與 Console 監聽。
// quiz | size 1440 | click ^筆記 | panel | ask 快速
// 每次重問前先按「重新提問」。ask 快速、ask 仔細、ask 取消合計每程序最多五次。
// 逐項核對，重跑須自行合計上限。第二個獨立設定檔也使用 ai 模式，只執行 usage。
import fs from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { createInterface } from "node:readline";
const base = new URL(
    process.argv[4] || process.env.E3_BASE_URL || "https://quiz.rnhighpass.com",
  ).origin,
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
      throw Error("畫面不符");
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

const [target] = await targets();
if (!target || base !== "https://quiz.rnhighpass.com")
  throw Error("請先開測試站");
const c = createCdp(target.webSocketDebuggerUrl);
await c.ready;
const { send } = c;
const js = (exp) =>
  c.evalJs(`(()=>{
 if(location.origin!=='https://quiz.rnhighpass.com'||/^\\/(settings|me|auth)/.test(location.pathname)) throw Error()
 const all=s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length&&!e.closest('[inert]'))
 const b=all('button,a,summary,[role=button],[role=tab],[role=menuitem]'), l=e=>e.ariaLabel||e.innerText.trim()||e.title
 const m=document.querySelector('main'), ed=all('[aria-label="筆記內容"]')[0]
 return (${exp})})()`);
let calls = 0;
async function run(line) {
  for (const part of line.split(" | ")) {
    const [k, ...args] = part.split(" "),
      v = args.join(" "),
      q = JSON.stringify(v);
    if (k === "panel" && process.argv[3] === "ai") {
      await js(
        `(()=>{const e=b.find(e=>l(e)==='問 AI'&&e.hasAttribute('aria-expanded'));if(!e)throw Error();e.click()})()`,
      );
      await wait(700);
      continue;
    }
    if (k === "refreshUsage" && process.argv[3] === "ai") {
      await send("Page.navigate", { url: base + "/settings" });
      await wait(3500);
      await run("usage");
      continue;
    }
    if (k === "logout" && process.argv[3] === "ai") {
      await c.goto(base + "/stats", 1300);
      await js("b.find(e=>l(e)==='登出').click()");
      await wait(600);
      await js(
        "b.find(e=>l(e)==='登出'&&e.closest('dialog,[role=dialog]')).click()",
      );
      await wait(2500);
      console.log(await js("!b.some(e=>l(e)==='登出')"));
      continue;
    }
    if (k === "usage") {
      console.log(
        await c.evalJs(`(()=>{if(location.origin!=='https://quiz.rnhighpass.com'||location.pathname!='/settings')throw Error();
      return [document.querySelector('[aria-label^="本月估價"]')?.ariaLabel,Array.from(document.querySelectorAll('p')).find(e=>e.textContent.startsWith('快速 ')&&e.textContent.includes('次 · 仔細'))?.textContent,!!document.querySelector('input[placeholder="貼上金鑰"]')]})()`),
      );
      continue;
    }
    if (k === "quiz" && process.argv[3] === "ai") {
      await c.goto(base + "/chapters/411/quiz", 1600);
      continue;
    }
    await js("true");
    if (k === "settings") {
      await send("Page.navigate", { url: base + "/settings" });
      await wait(2500);
      continue;
    }

    if (k === "dark" || k === "light") {
      await send("Emulation.setEmulatedMedia", {
        features: [{ name: "prefers-color-scheme", value: k }],
      });
      await wait(500);
      console.log(await js("getComputedStyle(document.body).backgroundColor"));
      continue;
    }
    if (k === "color" && ["柔和奶黃", "薄荷綠", "霧藍", "淡粉紅"].includes(v)) {
      await run(
        "click ^筆記選單 | click ^背景色 | click ^" +
          v +
          " | wait 1150 | shot " +
          v.length +
          "bg",
      );
      continue;
    }
    if (
      k === "ask" &&
      process.argv[3] === "ai" &&
      ["快速", "仔細", "取消"].includes(v) &&
      ++calls <= 5
    ) {
      const mode = v === "取消" ? "快速" : v;
      await js(
        `(()=>{const panel=all('section').find(e=>e.querySelector('textarea')&&e.querySelector('strong')?.innerText.includes('問 AI'));if(!panel)throw Error();const input=panel.querySelector('textarea');input.focus();input.select()})()`,
      );
      await send("Input.insertText", { text: "請用一句話說明這題的考點。" });
      await run("click ^" + mode);
      await js(
        `(()=>{const e=b.find(e=>l(e)==='問 AI'&&e.closest('section')?.querySelector('textarea'));if(!e||e.disabled)throw Error();e.scrollIntoView({block:'center'});e.click()})()`,
      );
      await wait(400);
      if (mode === "仔細" && (await js("b.some(e=>l(e)==='確認並提問')")))
        await run("click ^確認並提問");
      let last = "";
      for (let i = 0; i < 370; i++) {
        const msg = await js(
          "m.innerText.split('\\n').filter(t=>/回答中 |本次 .*秒|仍可能計費|提問失敗|已取消|AI 產生/.test(t)).map(t=>t.slice(0,70)).slice(-5).join(' ')",
        );
        if (msg !== last) {
          console.log(msg);
          last = msg;
        }
        if (i === 1) await run("shot pending" + calls);
        if (v === "取消" && i === 1 && msg.includes("回答中"))
          await run("click ^取消$");
        if (i > 1 && !msg.includes("回答中")) break;
        await wait(500);
      }
      await run(
        "scroll 99999 | shot answer" +
          calls +
          " | buttons AI|存|追加|重新|再問|回答|取消",
      );
      continue;
    }

    if (k.startsWith("/") && new URL(k, base).origin === base)
      await c.goto(base + k, 1400);
    else if (k === "wait") await wait(+v);
    else if (k === "returnNote") {
      const target = await js(`(() => {
        const links = all("details[open] a").filter(e => l(e) === "看原文");
        if (location.pathname !== "/favorites" || links.length !== 1) throw Error();
        const link = links[0];
        link.scrollIntoView({ block: "end", behavior: "instant" });
        return { id: link.closest("details").querySelector("[id^=book-note-]").id,
          url: location.href, path: new URL(link.href).pathname, y: scrollY };
      })()`);
      await run("shot return-leave | click ^看原文$ | wait 3000");
      if (await js("location.pathname") !== target.path) throw Error("未進入原文");
      await run("click ^返回$ | wait 4200 | shot return-back");
      const [y, visible] = await js(`(() => {
        const note = document.getElementById(${JSON.stringify(target.id)});
        const box = note?.getBoundingClientRect();
        return [scrollY, location.href === ${JSON.stringify(target.url)} &&
          !!note?.closest("details[open]") && box.top < innerHeight && box.bottom > 0];
      })()`);
      console.log("12d", target.y, y, visible);
      if (!visible) throw Error("返回後目標筆記未展開或不在畫面內");
    }
    else if (k === "size")
      await send("Emulation.setDeviceMetricsOverride", {
        width: +v,
        height: +v === 390 ? 844 : 900,
        mobile: false,
        deviceScaleFactor: 1,
      });
    else if (k === "shot" && /^[\w-]+$/.test(v)) {
      const { data } = await send("Page.captureScreenshot", {
        format: "jpeg",
        quality: 85,
        clip: {
          x: await js("innerWidth===1440?255:0"),
          y: await js("scrollY"),
          width: await js("innerWidth===1440?1185:innerWidth"),
          height: await js("innerHeight"),
          scale: 1,
        },
      });
      fs.writeFileSync(out + "/" + v + ".jpg", Buffer.from(data, "base64"));
    } else if (k === "buttons")
      console.log(
        await js(
          `b.map((e,i)=>i+' '+l(e).slice(0,30)).filter(t=>new RegExp(${q}).test(t)).slice(-45)`,
        ),
      );
    else if (k === "state")
      console.log(
        await js(
          '[location.pathname+location.hash,scrollY,all("dialog,[role=dialog]").map(e=>e.innerText.slice(0,100)),m?.innerText.slice(0,140)]',
        ),
      );
    else if (k === "click") {
      if (
        !(await js(
          `(()=>{const e=/^[0-9]+$/.test(${q})?b[+${q}]:b.find(e=>new RegExp(${q}).test(l(e)));if(!e||e.disabled||/登入|登出|問 AI/.test(l(e)))return false;e.click();return true})()`,
        ))
      )
        throw Error(part);
    } else if (k === "type" || k === "title") {
      await js(
        k === "type"
          ? "ed.focus()"
          : 'all("input[placeholder^=留空]")[0].focus()',
      );
      await send("Input.insertText", { text: v.replaceAll("\\n", "\n") });
    } else if (k === "paste") {
      await js(
        `(()=>{ed.focus();const d=new DataTransfer();d.setData('text/plain',${JSON.stringify(v.replaceAll("\\n", "\n"))});ed.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))})()`,
      );
    } else if (k === "enter") {
      for (const type of ["rawKeyDown", "keyUp"])
        await send("Input.dispatchKeyEvent", {
          type,
          key: "Enter",
          code: "Enter",
          windowsVirtualKeyCode: 13,
        });
    } else if (k === "select") {
      const [i, j] = v.split(" ").map(Number);
      await js(
        `(()=>{const e=all('select')[${i}];e.selectedIndex=${j};e.dispatchEvent(new Event('change',{bubbles:true}))})()`,
      );
    } else if (k === "fields")
      console.log(
        await js(
          "all('select').map(e=>Array.from(e.options,o=>o.text).slice(0,12))",
        ),
      );
    else if (k === "scroll")
      await js(`scrollTo({top:${Number(v)},behavior:'instant'})`);
    else if (k === "search") {
      await js("all('input[placeholder^=篩選標題]')[0].focus()");
      await send("Input.insertText", { text: v });
    } else if (k === "bottom")
      await js(`b[${+v}].scrollIntoView({block:'end',behavior:'instant'})`);
    else if (k === "summary")
      console.log(
        await js(
          `[location.pathname+location.search,scrollY,m?.innerText.split('\\n').filter(t=>/共 .*組|頁$|Astra|已存|清理/.test(t)).slice(0,30), all('[role=status],[role=alert],dialog,[role=dialog]').map(e=>e.innerText.slice(0,100)),ed?.innerText]`,
        ),
      );
    else if (k === "mark")
      await js(
        `(()=>{const boxes=all('input[type=checkbox]').filter(e=>e.closest('label')?.innerText.includes('Astra-E36-'));if(boxes.length<2)throw Error();boxes.slice(0,2).forEach(e=>e.click())})()`,
      );
    else if (k === "focus")
      console.log(await js("b.indexOf(document.activeElement)"));
    else if (k === "loading") {
      await js(
        `(()=>{window.e36=[];const start=performance.now();function sample(){const t=document.querySelector('main')?.innerText.match(/共 [0-9]+ 組/);const n=t?t[0].trim():'等待';if(window.e36.at(-1)?.[1]!==n)window.e36.push([Math.round(performance.now()-start),n]);if(performance.now()-start<6500)requestAnimationFrame(sample)}sample()})()`,
      );
    } else if (k === "trace") console.log(await js("window.e36"));
    else if (k === "reload") {
      await send("Page.reload");
      await wait(2400);
    } else if (["seed", "subjectSeed"].includes(k) && +v <= 30) {
      for (let i = 1; i <= +v; i++) {
        const id =
          (k === "seed" ? "Astra-E36-" : "Astra-MS-") +
          String(i).padStart(2, "0");
        await run(
          "click ^新增自由筆記$ | wait 350 | title " +
            id +
            (k === "subjectSeed" ? " | select 0 7 | type " : " | type ") +
            id +
            " 練習 | click ^儲存$ | wait 2300",
        );
        if (!(await js(`m.innerText.includes('${id}')&&!ed`))) throw Error(id);
        console.log(id);
      }
    } else throw Error(k);
    await wait(270);
  }
}
try {
  if (process.argv[3] !== "ai") await send("Runtime.enable");
  if (process.argv[3] !== "ai") await send("Log.enable");
  if (process.argv[3] !== "ai") await run("size 1440");
  for await (const line of createInterface({ input: process.stdin })) {
    try {
      await run(line);
    } catch (e) {
      console.log("STOP", e.message);
      if (!process.stdin.isTTY) throw e;
    }
    console.log(
      "done",
      ...new Set(
        [...c.consoleErrors.splice(0), ...c.exceptions.splice(0)].map((s) =>
          s.replace(/https?:\/\/\S+/g, "[URL]"),
        ),
      ),
    );
  }
} finally {
  await send("Emulation.clearDeviceMetricsOverride").catch(() => {});
  c.close();
}
