import { createInterface } from "node:readline";
// Node 22. Launch dedicated Chrome with --user-data-dir=<fresh-dir> --remote-debugging-port=0
// After manual login + DEV + AI setup, open /learn/abg.
// node scripts/e3-zero-check.mjs <fresh-dir> widths
import fs from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
const [, , profile, task, arg] = process.argv;
const port = parseInt(fs.readFileSync(profile + "/DevToolsActivePort", "utf8"));
const base = "https://quiz.rnhighpass.com";
const out =
  "../e3-截圖-astra-" +
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Taipei" });
fs.mkdirSync(out, { recursive: true });
if (task === "guest") {
  await fetch("http://127.0.0.1:" + port + "/json/new?" + base + "/learn/abg", {
    method: "PUT",
  });
  await wait(2500);
}
const pages = await (
  await fetch("http://127.0.0.1:" + port + "/json/list")
).json();
const tab = pages.filter(
  (p) =>
    p.type === "page" &&
    [
      base + "/learn/abg",
      base + "/chapters/411",
      base + "/favorites?tab=notes",
    ].includes(p.url.split("#")[0]),
)[Number(process.argv[5] || 0)];
if (!tab) throw Error("Open /learn/abg");
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const queue = new Map();
const log = console.log;
try {
  // steps 會操作正式站。只在獲授權後重跑，ask 會計費。互動模式每行一組，Ctrl-D 結束。
  // node scripts/e3-zero-check.mjs <fresh-dir> interactive
  // size 1440|front|wake|ready|marks|startpaint|paint 0|marks|clean|marks
  // size 390|range 血紅素|direct 問 AI|wait 1500|focusask phone|ask 快速 sample 為什麼？
  // size 1440|match 酸鹼的調節機轉的段落筆記|wait 2000|click 問 AI|ask 仔細 careful 說明調節速度
  // size 1440|match 表格筆記｜動脈血氣分析｜酸鹼|wait 2000|click 問 AI|ask 快速 fast 比較三者
  // clean 只清本程序在空白文章上成功建立的螢光，請保持在原頁。中途退出時須手動清理。
  const created = new Set();
  let armed = false;
  const samples =
    "白質：濃度高，是體內最|回收 HCO₃⁻、H⁺ 與磷|身體用三道防線|泌尿道感染|把 pH 維持在|內外科護理學|四個緩衝系統|重碳酸鹽系統|細胞外液|20:1 pH 就正常|看比值不看總量|磷酸鹽系統|腎小管液中重要|細胞內與血漿|血紅素|氯離子移動|腎臟三個機轉|可滴定酸|與氨結合成銨|送回血液|腎小管不能排出|在代償之前|酸鹼與鉀互相影響|高血鉀|飢餓|酸".split(
      "|",
    );
  const ranges = "[...CSS.highlights].flatMap(([k,h])=>[...h].map(r=>[k,r]))";
  const marks = () => js(ranges + ".map(([k,r])=>[k,String(r)])");
  async function editmark(t) {
    const expr =
      ranges + ".find(([k,r])=>String(r)===" + JSON.stringify(t) + ")[1]";
    await js(
      expr +
        '.startContainer.parentElement.scrollIntoView({block:"center",behavior:"instant"})',
    );
    await wait(300);
    const [x, y] = await js(
      "((r)=>[r.x+5,r.y+r.height/2])(" + expr + ".getClientRects()[0])",
    );
    await mouse("mousePressed", x, y);
    await mouse("mouseReleased", x, y);
    await wait(250);
    if (!(await js('!!btn("清除")'))) throw Error("edit " + t);
  }
  ws.onmessage = ({ data }) => {
    const { method, params, id, result, error } = JSON.parse(data);
    if (queue.has(id)) {
      queue.get(id)(result, error);
      queue.delete(id);
    }
    let msg;
    if (method === "Runtime.consoleAPICalled" && params.type === "error")
      msg = params.args.map((a) => a.value ?? a.description).join(" ");
    if (method === "Runtime.exceptionThrown")
      msg = params.exceptionDetails.exception?.description;
    if (method === "Log.entryAdded" && params.entry.level === "error")
      msg = params.entry.text;
    if (msg && !/key|token|authorization|[a-z0-9_-]{32}/i.test(msg))
      log("Console", msg);
  };
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error(method)), 20000);
      queue.set(++id, (r, e) => {
        clearTimeout(timer);
        e ? reject(Error(e.message)) : resolve(r);
      });
      ws.send(JSON.stringify({ method, id, params }));
    });
  }
  const js = async (code) => {
    const r = await send("Runtime.evaluate", {
      expression:
        '(()=>{const all=s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length), label=e=>e.ariaLabel||e.innerText.trim(), buttons=all("button"), btn=t=>buttons.find(e=>label(e)===t);return (' +
        code +
        ")})()",
      returnByValue: true,
    });
    if (r.exceptionDetails)
      throw Error(r.exceptionDetails.exception.description.split("\n")[0]);
    return r.result.value;
  };
  async function shot(name) {
    if (
      !(await js('["/learn/abg","/chapters/411"].includes(location.pathname)'))
    )
      throw Error("Unexpected page");
    fs.writeFileSync(
      out + "/e30-" + name + ".png",
      Buffer.from((await send("Page.captureScreenshot")).data, "base64"),
    );
  }
  async function size(width) {
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height: width === 390 ? 844 : 900,
      deviceScaleFactor: 1,
      mobile: width === 390,
    });
    await wait(500);
  }
  async function go(path) {
    await send("Page.navigate", { url: base + path });
    await wait(2200);
    if (
      !(await js(
        "location.pathname===" +
          JSON.stringify(path) +
          '&&!!document.querySelector("h1")',
      ))
    )
      throw Error(path);
  }
  await send("Runtime.enable");
  await send("Log.enable");
  if (task === "widths" || task === "guest") {
    for (const path of ["/chapters/411", "/learn/abg"]) {
      await go(path);
      for (const w of [767, 768, 1023, 1024]) {
        await size(w);
        log(
          path,
          w,
          await js(
            'all("button,a,nav,aside").filter(e=>/返回|目錄|上一頁/.test(label(e).slice(0,12))||e.matches("aside")).map(e=>[label(e).slice(0,12),Math.round(e.getBoundingClientRect().x),Math.round(e.getBoundingClientRect().y)])',
          ),
          await js("document.documentElement.scrollWidth"),
        );
        await shot(path.split("/")[1] + w);
      }
    }
    await size(1440);
  }
  const click = async (expr) => {
    await js(
      "(" + expr + ').scrollIntoView({block:"center",behavior:"instant"})',
    );
    await wait(150);
    await js("(" + expr + ").click()");
    await wait(400);
  };
  async function mouse(type, x, y) {
    await send("Input.dispatchMouseEvent", {
      type,
      x,
      y,
      button: "left",
      buttons: type === "mouseReleased" ? 0 : 1,
      clickCount: type === "mouseMoved" ? 0 : 1,
    });
  }
  async function drag(q, scope = "[data-hl-section=regulation]") {
    const expr =
      "(" +
      function (q, scope) {
        const root = document.querySelector(scope),
          it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let s = "",
          n,
          chars = [];
        while ((n = it.nextNode())) {
          if (!n.parentElement.getClientRects().length) continue;
          for (let i = 0; i < n.length; i++) {
            s += n.data[i];
            chars.push([n, i]);
          }
        }
        let i = s.indexOf(q);
        if (q === "酸") {
          i = s.indexOf("代謝性酸中毒") + 3;
        }
        if (i < 0) throw Error(q);
        const at = (j, edge) => {
          const [n, k] = chars[j],
            r = new Range();
          r.setStart(n, k);
          r.setEnd(n, k + 1);
          const a = r.getBoundingClientRect();
          return [edge ? a.right - 1 : a.left + 1, a.y + a.height / 2];
        };
        return [at(i, false), at(i + q.length - 1, true)];
      } +
      ")(" +
      JSON.stringify(q) +
      "," +
      JSON.stringify(scope) +
      ")";
    const [[, y]] = await js(expr);
    await js("scrollBy({top:" + y + '-innerHeight/2,behavior:"instant"})');
    await wait(300);
    const [[a, b], [x, y2]] = await js(expr);
    await mouse("mousePressed", a, b);
    await mouse("mouseMoved", a + 6, b);
    await mouse("mouseMoved", x, y2);
    await mouse("mouseReleased", x, y2);
    await wait(300);
    log(
      q,
      await js(
        '[String(getSelection()),all("[data-hl-menu] button").map(label),all("[data-hl-menu]")[0]?.innerText]',
      ),
    );
  }
  if (task === "steps" || task === "interactive")
    for await (const line of arg
      ? [arg]
      : createInterface({ input: process.stdin })) {
      try {
        for (const step of line.split("|")) {
          const [op, ...rest] = step.trim().split(" "),
            v = rest.join(" ");
          if (op === "size") await size(+v);
          else if (op === "rect")
            log(
              await js(
                'all("[data-hl-menu]").map(e=>[e.innerText,e.getBoundingClientRect().toJSON()])',
              ),
            );
          else if (op === "wake") await send("Page.captureScreenshot");
          else if (op === "readerNote") {
            await click(
              'all("dialog button,[role=dialog] button").find(e=>label(e).startsWith("表格筆記"))',
            );
            await wait(2000);
            await shot("readerCorrect");
          } else if (op === "quiz") {
            await click(
              'all(".kb-questions summary").find(e=>e.innerText.includes("3 題"))',
            );
            await wait(1000);
            log(
              await js('all(".kb-questions[open]")[0].innerText.slice(0,120)'),
            );
            await drag("液", ".kb-questions[open]");
            await shot("question");
          } else if (op === "cross") {
            await js(
              'document.querySelector("[data-hl-section=interpretation]").scrollIntoView({behavior:"instant"})',
            );
            await wait(800);
            await js(
              '(()=>{const r=new Range(),a=all("[data-hl-section=regulation] li").at(-1),b=all("[data-hl-section=interpretation] li")[0];r.setStart(a,0);r.setEnd(b,1);getSelection().removeAllRanges();getSelection().addRange(r)})()',
            );
            await wait(600);
            log(await js('all("[data-hl-menu]").map(e=>e.innerText)'));
            await shot("cross");
          } else if (op === "ready") {
            for (
              let i = 0;
              i < 40 && !(await js("CSS.highlights.size===4"));
              i++
            ) {
              if (i % 5 === 0) await send("Page.captureScreenshot");
              await wait(500);
            }
            if (!(await js("CSS.highlights.size===4")))
              throw Error("Highlights not loaded");
          } else if (op === "qinfo")
            log(
              await js("buttons.slice(19,32).map(label)"),
              await js(
                'all("[data-hl-section=regulation]")[0].parentElement.innerText.slice(-180)',
              ),
            );
          else if (op === "removefree") {
            const row =
              'all("details[open]").find(e=>e.querySelector("summary")?.innerText.includes("E30-Astra-1216-測試"))';
            if (
              !(await js(
                row + '?.querySelectorAll("[id^=book-note-]").length===1',
              ))
            )
              throw Error("Check free title");
            await click(
              "[..." +
                row +
                '.querySelectorAll("button")].find(e=>label(e)==="筆記選單")',
            );
            await click('btn("刪除")');
            await wait(400);
            log(
              await js(
                'all("dialog,[role=dialog],[role=alertdialog]").map(e=>e.innerText.slice(-100))',
              ),
            );
          } else if (op === "check")
            log(
              await js(
                '[location.pathname,CSS.highlights.size,document.querySelector("button[title*=DEV]")?.title,all("label").filter(e=>e.innerText.includes("螢光")).map(e=>e.querySelector("input")?.checked),all("[role=alert]").map(e=>e.innerText),document.body.innerText.includes("E30-Astra-1216-測試")]',
              ),
            );
          else if (op === "failure") {
            await send("Network.enable", { maxPostDataSize: 0 });
            try {
              await send("Network.setBlockedURLs", {
                urls: ["*quiz.rnhighpass.com/learn/abg*"],
              });
              await js('all("[data-hl-menu] button")[0].click()');
              await wait(1000);
              log(
                await js(
                  'all("[role=status],[role=alert]").map(e=>e.textContent).filter(Boolean)',
                ),
              );
              await shot("blocked");
            } finally {
              await send("Network.setBlockedURLs", { urls: [] });
              await send("Network.disable");
            }
          } else if (op === "freebook") {
            await send("Page.navigate", { url: base + "/favorites?tab=notes" });
            await wait(4200);
            const target =
              'all("summary,button").find(e=>e.innerText.includes("E30-Astra-1216-測試"))';
            await click(target);
            await wait(500);
            log(
              await js('all("[id^=book-note-] button").map(label).slice(0,12)'),
            );
          } else if (op === "direct") {
            await js("btn(" + JSON.stringify(v) + ").click()");
            await wait(650);
          } else if (op === "range") {
            await js("getSelection().removeAllRanges()");
            const expr =
              "(" +
              function (q) {
                const it = document.createTreeWalker(
                  document.querySelector("[data-hl-section=regulation]"),
                  NodeFilter.SHOW_TEXT,
                );
                let n;
                while ((n = it.nextNode())) {
                  let i = n.data.indexOf(q);
                  if (i < 0) continue;
                  const r = new Range();
                  r.setStart(n, i);
                  r.setEnd(n, i + q.length);
                  return r;
                }
              } +
              ")(" +
              JSON.stringify(v) +
              ")";
            await js(
              expr +
                '.startContainer.parentElement.scrollIntoView({block:"center",behavior:"instant"})',
            );
            await wait(900);
            await js("getSelection().addRange(" + expr + ")");
            await wait(550);
            log(
              await js(
                '[String(getSelection()),all("[data-hl-menu] button").map(label)]',
              ),
            );
          } else if (op === "menu")
            log(
              await js(
                'all("[role=menuitem], [role=alertdialog] button").map(label)',
              ),
              await js("buttons.slice(-12).map(label)"),
            );
          else if (op === "focusask") {
            await js(
              'all("textarea").at(-1).scrollIntoView({behavior:"instant",block:"center"})',
            );
            await wait(400);
            await shot(v);
          } else if (op === "appendtext") {
            await js('all("textarea").at(-1).focus()');
            await js(
              '((e)=>e.setSelectionRange(e.value.length,e.value.length))(all("textarea").at(-1))',
            );
            await send("Input.insertText", {
              text: "\n\n" + v.replaceAll("\\n", "\n"),
            });
            await wait(500);
          } else if (op === "selectanswer") {
            await js(
              '((e)=>{const r=document.createRange();r.selectNodeContents(e);getSelection().removeAllRanges();getSelection().addRange(r)})(all("[data-answer] p")[0])',
            );
            await wait(500);
            log(await js('btn("儲存選取").disabled'));
          } else if (op === "title") {
            await js(
              'all("dialog input:not([type]),[role=dialog] input:not([type]),dialog input[type=text],[role=dialog] input[type=text]").at(-1).select()',
            );
            await send("Input.insertText", { text: v });
          } else if (op === "front") await send("Page.bringToFront");
          else if (op === "more")
            log(
              await js("buttons.slice(-10).map(label)"),
              await js(
                'all("dialog select,[role=dialog] select").map(e=>e.selectedOptions[0]?.innerText.slice(0,30))',
              ),
            );
          else if (op === "startpaint") {
            if (
              (await js('!!all("[role=dialog],dialog").length')) ||
              (await marks()).length ||
              !(await js("CSS.highlights.size===4"))
            )
              throw Error("Need empty ABG page");
            armed = true;
          } else if (op === "single") {
            await drag("代謝性酸中毒");
          } else if (op === "dark" || op === "light") {
            await send("Emulation.setEmulatedMedia", {
              features: [{ name: "prefers-color-scheme", value: op }],
            });
            await wait(400);
          } else if (op === "hide") {
            await js(
              'all("label").find(e=>e.innerText.includes("暫時隱藏螢光")).click()',
            );
            await wait(450);
          } else if (op === "offline" || op === "online")
            await send("Network.emulateNetworkConditions", {
              offline: op === "offline",
              latency: 0,
              downloadThroughput: -1,
              uploadThroughput: -1,
            });
          else if (op === "color")
            await js('all("[data-hl-menu] button")[' + Number(v) + "].click()");
          else if (op === "tap") {
            await send("Page.bringToFront");
            const expr = "btn(" + JSON.stringify(v) + ")";
            await js(
              expr + '.scrollIntoView({block:"center",behavior:"instant"})',
            );
            await wait(350);
            const [x, y] = await js(
              "((r)=>[r.x+r.width/2,r.y+r.height/2])(" +
                expr +
                ".getBoundingClientRect())",
            );
            await mouse("mousePressed", x, y);
            await mouse("mouseReleased", x, y);
            await wait(450);
          } else if (op === "marks") log(await marks());
          else if (op === "paint") {
            if (!armed || !(await js('location.pathname==="/learn/abg"')))
              throw Error("Run startpaint first");
            for (const [i, q] of samples.entries()) {
              if (i < +v) continue;
              const before = await marks();
              if (
                q !== "酸" &&
                before.some(([k, t]) => t.includes(q) || q.includes(t))
              )
                throw Error("overlap");
              await drag(q);
              if (
                !(await js(
                  "String(getSelection())===" +
                    JSON.stringify(q) +
                    '&&all("[data-hl-menu] button").length>=4',
                ))
              ) {
                await shot("miss" + i);
                continue;
              }
              await js('all("[data-hl-menu] button")[' + (i % 4) + "].click()");
              for (
                let j = 0;
                j < 30 && (await marks()).length === before.length;
                j++
              )
                await wait(200);
              const after = await marks();
              if (
                after.length === before.length + 1 &&
                after.some((m) => m[1] === q)
              )
                created.add(q);
              log(
                i,
                after.length,
                after.find(([k, t]) => t === q),
                await js('all("[role=alert]").map(e=>e.innerText)'),
              );
              if (after.length === before.length || [3, 12, 21].includes(i))
                await shot("paint" + i);
            }
          } else if (op === "editmark") await editmark(v);
          else if (op === "clean") {
            for (const [k, t] of await marks()) {
              if (!created.has(t)) continue;
              await editmark(t);
              await js('btn("清除").click()');
              for (
                let j = 0;
                j < 25 && (await marks()).some((m) => m[1] === t);
                j++
              )
                await wait(200);
              if ((await marks()).some((m) => m[1] === t)) throw Error(t);
              created.delete(t);
              log("cleared", t);
            }
          } else if (op === "answer") {
            log(
              await js(
                'all("[data-answer]").map(e=>[e.querySelectorAll(".katex").length,e.querySelectorAll("li li").length,e.innerText.slice(0,230)])',
              ),
            );
            await js(
              'all("[data-answer]")[0].scrollIntoView({block:"start",behavior:"instant"})',
            );
            await wait(300);
            await shot(v);
          } else if (op === "status")
            log(
              await js(
                'all("[role=status],[role=alert]").map(e=>e.textContent).filter(Boolean)',
              ),
              await js('all("dialog button,[role=dialog] button").map(label)'),
            );
          else if (op === "dev") {
            log(
              await js("buttons.slice(0,5).map(label)"),
              await js('document.querySelector("button[title*=DEV]")?.title'),
            );
            if (
              await js(
                'document.querySelector("button[title*=DEV]")?.title==="開啟 DEV mode"',
              )
            ) {
              await js('document.querySelector("button[title*=DEV]").click()');
              await wait(2500);
            }
          } else if (op === "ask") {
            const [mode, name, ...question] = rest;
            if (await js('!!btn("重新提問")')) await click('btn("重新提問")');
            await click(
              "buttons.find(e=>label(e).startsWith(" +
                JSON.stringify(mode) +
                "))",
            );
            await js('all("textarea").at(-1).select()');
            await send("Input.insertText", { text: question.join(" ") });
            await click('buttons.filter(e=>label(e)==="問 AI").at(-1)');
            if (await js('!!btn("確認並提問")')) {
              await shot(name + "confirm");
              await click('btn("確認並提問")');
            }
            let prev = "";
            for (let i = 0; i < 400; i++) {
              const clock = await js(
                "document.body.innerText.match(/回答中 [0-9]+ 秒.{0,12}/)?.[0]",
              );
              if (!clock) break;
              if (clock !== prev && i < 7) log(name, clock);
              prev = clock;
              if (i === 3) await shot(name + "clock");
              if (name === "cancel" && i === 4) {
                await click('btn("取消")');
                break;
              }
              await wait(500);
            }
            log(
              name,
              await js(
                'all("[role=status]").map(e=>e.textContent).filter(Boolean)',
              ),
              await js('all("[data-answer]")[0]?.innerText.slice(0,90)'),
            );
            await shot(name);
          } else if (op === "match")
            await click(
              "buttons.find(e=>label(e).startsWith(" + JSON.stringify(v) + "))",
            );
          else if (op === "esc") {
            for (const type of ["keyDown", "keyUp"])
              await send("Input.dispatchKeyEvent", {
                type,
                key: "Escape",
                code: "Escape",
                windowsVirtualKeyCode: 27,
              });
            await wait(350);
          } else if (op === "controls")
            log(
              await js(
                "buttons.map((e,i)=>[i,label(e)]).filter(([i,t])=>/AI|放大閱讀|段落筆記|表格筆記/.test(t)).slice(0,13)",
              ),
              await js("[...CSS.highlights].map(([k,h])=>[k,h.size])"),
            );
          else if (op === "shot") await shot(v);
          else if (op === "drag") await drag(v);
          else if (op === "click")
            await click("btn(" + JSON.stringify(v) + ")");
          else if (op === "b") await click("buttons[" + Number(v) + "]");
          else if (op === "wait") await wait(+v);
          else if (op === "reload") await go("/learn/abg");
          else if (op === "info")
            log(
              await js(
                "buttons.map((e,i)=>[i,label(e).slice(0,30)]).filter(([i,t])=>/筆記|表格|AI|放大|目錄/.test(t)).slice(0,35)",
              ),
              await js(
                'all("[data-hl-section=regulation]")[0]?.innerText.slice(0,550)',
              ),
            );
          else if (op === "panel")
            log(
              await js("buttons.map((e,i)=>[i,label(e)]).slice(-20)"),
              await js('all("textarea").map(e=>e.placeholder)'),
              await js(
                'all("dialog,[role=dialog]").map(e=>e.innerText.slice(-350))',
              ),
            );
          else throw Error(op);
        }
      } catch (e) {
        log(e.message);
        if (arg) process.exitCode = 1;
      }
      log("done");
    }
} finally {
  ws.close();
}
