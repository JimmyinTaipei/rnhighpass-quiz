// 抽屜、對話框、面板、選單、浮動按鈕、頂欄、搜尋篩選、表格捲動、圖片放大、列印。
const CH = "/chapters/390", KB = "/learn/heart-failure";
const isOpen = "document.querySelector('dialog[open]')";
const isPanel = "document.querySelector('[role=dialog][aria-modal]:not(dialog)')";
const locked = "(getComputedStyle(document.documentElement).overflowY==='hidden'||getComputedStyle(document.body).overflowY==='hidden')";

/** 關掉以後：捲動鎖解除、真的捲得動、焦點回到開啟的按鈕、位置沒跑掉 */
async function afterClose(page, check, how, y0) {
  await page.until(`!${isOpen}&&!${isPanel}`, how + "後關閉", 4000).catch(() => check(false, how + "：沒有關閉"));
  await page.settle();
  check(!(await page.js(locked)), how + "：頁面還鎖著不能捲");
  check(await page.js("document.activeElement===window.__opener"), `${how}：焦點沒有回到開啟的按鈕，在 ${await page.active()}`);
  check(Math.abs((await page.js("scrollY")) - y0) < 3, `${how}：捲動位置從 ${y0} 變成 ${await page.js("scrollY")}`);
  const from = await page.js("scrollY");
  if (await page.js("document.documentElement.scrollHeight>innerHeight+300")) {
    const by = from > 400 ? -250 : 250;
    if (page.view.touch) await page.swipe(by); else await page.wheel(by);
    await page.sleep(400);
    check(Math.abs((await page.js("scrollY")) - from) > 60, how + "：關閉後捲不動");
  }
}
async function open(page, spec) {
  await page.waitFor(spec);
  if (spec.includes("放大")) {
    // 表格工具列要滑過（手機點一下表格）才出現；圖片延後載入，先捲過去等版面穩定
    await page.js(`${page.q(spec)}.scrollIntoView({block:"center",behavior:"instant"})`);
    await page.sleep(700);
    const box = await page.js(`(()=>{const n=${page.q(spec)}.closest(".kb-table-block")?.querySelector("td,th");if(!n)return null;const r=n.getBoundingClientRect();return{x:r.x+12,y:r.y+r.height/2}})()`);
    if (box && page.view.touch) await page.clickAt(box);
    else if (box) await page.cdp("Input.dispatchMouseEvent", { type: "mouseMoved", ...box });
    await page.sleep(300);
  }
  // 先捲到定位再記住位置，點擊時就不會再捲
  await page.js(`(()=>{const n=${page.q(spec)};if(__ui.point(n).covered)n.scrollIntoView({block:"center",behavior:"instant"});window.__opener=n})()`);
  await page.settle();
  const y0 = await page.js("scrollY");
  await page.clickJs("window.__opener", spec);
  await page.until(`${isOpen}||${isPanel}`, spec + " 打開", 8000);
  await page.settle();
  return y0;
}
const inside = "(document.querySelector('dialog[open]')??document.querySelector('[role=dialog][aria-modal]'))";

const OVERLAYS = [
  ["目錄抽屜", KB, "#reader-toc-slot button", ["mobile"]],
  ["章節目錄抽屜", CH, "#reader-toc-slot button", ["mobile"]],
  ["章節回報", CH, "button::建議改進"],
  ["題目回報", CH + "?view=quiz", "button::回報題目問題"],
  ["知識頁回報", KB, "button::建議改進"],
  ["作答設定", CH + "/quiz", "button::作答設定"],
  ["瀏覽作答情形", CH + "/quiz", "button::瀏覽作答情形"],
  ["寫整卷", "/exams/114-2/MS", "button[aria-haspopup]::寫整卷"],
  ["表格放大閱讀", CH, "button::放大閱讀", ["tablet", "desktop"]],
  ["圖片放大", KB, "button::放大檢視:Frank"],
];

export const cases = [
  ...OVERLAYS.map(([name, url, spec, sizes]) => ({
    name: name + "：Esc、關閉鈕、背景", sizes,
    async run(page, { check, note }) {
      await page.goto(url);
      let y = await open(page, spec);
      check(await page.js(`${inside}?.contains(document.activeElement)||document.activeElement===${inside}`), "開啟後焦點沒有進到浮層，在 " + await page.active());
      check(await page.js(locked), "開啟時背景還能捲");
      const box = await page.js(`(()=>{const r=${inside}.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom].map(Math.round)})()`);
      check(box[0] >= -1 && box[2] <= page.view.width + 1 && box[1] >= -1 && box[3] <= page.view.height + 1, "浮層超出畫面 " + box);
      // Tab 不能跑到背景
      for (let i = 0; i < 4; i++) await page.key("Tab");
      check(await page.js(`${inside}.contains(document.activeElement)`), "Tab 跑到背景：" + await page.active());
      await page.key("Escape");
      await afterClose(page, check, "Esc", y);

      y = await open(page, spec);
      const close = `[...${inside}.querySelectorAll("button")].find(n=>/^(關閉|取消|關閉放大|回到作答|繼續作答)/.test(__ui.text(n))&&n.getClientRects().length)`;
      if (await page.js(`Boolean(${close})`)) {
        await page.clickJs(close, "關閉鈕");
        await afterClose(page, check, "關閉鈕", y);
      } else check(false, "找不到關閉鈕");

      y = await open(page, spec);
      const r = await page.js(`(()=>{const r=${inside}.getBoundingClientRect();return{l:r.left,t:r.top,r:r.right,b:r.bottom}})()`);
      const gap = r.t > 12 ? { x: page.view.width / 2, y: r.t / 2 } : r.l > 12 ? { x: r.l / 2, y: page.view.height / 2 } : null;
      if (gap) {
        await page.sleep(450); // 剛開的 0.4 秒內點背景不算關閉（防連點）
        await page.clickAt(gap);
        await afterClose(page, check, "點背景", y);
      } else { note("佔滿畫面，沒有背景可點"); await page.key("Escape"); }
    },
  })),
  {
    // 第二下會落在剛出現的背景上，不能把視窗又關掉
    name: "連點兩次開啟鈕只開一層",
    async run(page, { check }) {
      await page.goto(CH);
      await page.click("button::建議改進", { times: 2 });
      await page.sleep(500);
      const layers = await page.js("document.querySelectorAll('dialog[open]').length");
      check(layers === 1, `開了 ${layers} 層`);
      if (layers) await page.key("Escape");
      await page.until(`!${isOpen}`, "關閉");
      await page.settle();
      check(!(await page.js(locked)), "關閉後頁面還鎖著");
    },
  },
  {
    name: "知識面板：開啟、Esc、關閉鈕、背景、返回鍵、完整頁面",
    async run(page, { check }) {
      const opener = `[...document.querySelectorAll('main a[href^="/k/"]')].find(n=>n.checkVisibility())`;
      await page.goto("/chapters/441?view=map&legacy=1");
      if (!(await page.js(`Boolean(${opener})`))) return check(false, "章節頁沒有開面板的連結");
      const openPanel = async () => {
        await page.js(`(()=>{const n=${opener};n.scrollIntoView({block:"center",behavior:"instant"});window.__opener=n})()`);
        await page.settle();
        const y = await page.js("scrollY");
        await page.clickJs("window.__opener", "面板連結");
        await page.until(isPanel, "面板打開", 10000);
        await page.until(`${isPanel}.querySelector("[data-panel-scroll] article,[data-panel-scroll] h1,[data-panel-scroll] h2,[data-panel-scroll] h3")`, "面板內容", 15000);
        await page.settle();
        return y;
      };
      let y = await openPanel();
      check(await page.js("location.pathname.startsWith('/k/')"), "網址沒有換成 /k/");
      await page.key("Escape");
      await afterClose(page, check, "Esc", y);
      y = await openPanel();
      await page.clickJs(`[...${isPanel}.querySelectorAll("button")].find(n=>__ui.text(n)==="關閉")`, "關閉鈕");
      await afterClose(page, check, "關閉鈕", y);
      y = await openPanel();
      const top = await page.js(`${isPanel}.getBoundingClientRect().top`);
      await page.sleep(450);
      await page.clickAt({ x: page.view.width / 2, y: Math.max(4, top / 2) });
      await afterClose(page, check, "點背景", y);
      y = await openPanel();
      await page.js("history.back()");
      await afterClose(page, check, "返回鍵", y);
      await openPanel();
      await page.clickJs(`[...${isPanel}.querySelectorAll("a")].find(n=>/完整頁面/.test(n.textContent))`, "完整頁面");
      await page.until("location.pathname.startsWith('/learn/')", "到完整頁面");
      await page.ready();
      check(!(await page.js(locked)), "到完整頁面後不能捲");
      await page.back();
      check((await page.js("location.pathname")).match(/^\/(k|chapters)\//), "返回後在 " + await page.js("location.pathname"));
    },
  },
  {
    name: "疊兩層：面板裡再開對話框，Esc 只關上面那層",
    async run(page, { check }) {
      await page.goto("/chapters/441?view=map&legacy=1");
      await page.clickJs(`[...document.querySelectorAll('main a[href^="/k/"]')].find(n=>n.checkVisibility())`, "面板連結");
      await page.until(isPanel, "面板打開", 10000);
      const report = `[...${isPanel}.querySelectorAll("button")].find(n=>n.checkVisibility()&&/建議改進|放大檢視/.test(__ui.text(n)))`;
      await page.until(report, "面板裡的按鈕", 15000);
      await page.settle();
      await page.clickJs(report, "面板裡的按鈕");
      await page.waitFor("dialog[open]");
      await page.settle();
      await page.key("Escape");
      await page.until(`!${isOpen}`, "上層關閉");
      await page.settle();
      check(await page.js(`Boolean(${isPanel})&&location.pathname.startsWith("/k/")`), "Esc 把下面的面板也關了");
      check(await page.js(locked), "下層還開著，背景卻能捲了");
      await page.key("Escape");
      await page.until(`!${isPanel}`, "面板關閉");
      await page.settle();
      check(!(await page.js(locked)), "兩層都關了，頁面還鎖著");
    },
  },
  {
    name: "回到頂端、展開收合全部",
    async run(page, { check }) {
      for (const url of [KB, CH, CH + "?view=quiz"]) {
        await page.goto(url);
        const inToc = page.size !== "desktop";
        for (const [label, want] of [["全部收合", false], ["全部展開", true]]) {
          if (inToc) { await page.click("#reader-toc-slot button"); await page.waitFor("dialog[open]"); await page.settle(); }
          await page.clickJs(`[...(document.querySelector("dialog[open]")??document).querySelectorAll("button")].find(n=>n.checkVisibility()&&__ui.text(n)==="${label}")`, url + " " + label);
          if (inToc) { await page.key("Escape"); await page.until(`!${isOpen}`, "抽屜關閉"); }
          await page.settle();
          const state = await page.js(`(()=>{const l=[...document.querySelectorAll('main details[data-topic][id^=topic-]')].map(d=>d.open);
            const b=[...document.querySelectorAll('main button[data-cr-toggle],main [data-cr-toggle] button[aria-expanded], main section>div>[data-kb-heading]>button[aria-expanded]')].filter(n=>n.checkVisibility()).map(n=>n.getAttribute('aria-expanded')==='true');return l.length?l:b})()`);
          check(state.length && state.every((s) => s === want), `${url} ${label}：${state.filter((s) => s === want).length}／${state.length} 個符合`);
        }
        for (let i = 0; i < 6; i++) { if (page.view.touch) await page.swipe(400); else await page.wheel(500); await page.sleep(120); }
        const y = await page.js("scrollY");
        if (!check(y > page.view.height, `${url}：捲不下去（${y}）`)) continue;
        // 按鈕只在捲動中出現，底下剛好有題卡按鈕時會讓開，再捲一點就回來
        for (let i = 0; i < 5 && !(await page.js(`(()=>{const n=${page.q("button::=回到頂端")};return !!n&&+getComputedStyle(n).opacity>.9&&!__ui.point(n).covered})()`)); i++) { if (page.view.touch) await page.swipe(120); else await page.wheel(120); await page.sleep(250); }
        await page.click("button::=回到頂端");
        await page.until("scrollY<2", "回到頂端", 4000).catch(() => check(false, `${url}：按回到頂端後停在別處`));
      }
    },
  },
  {
    name: "章節選單與下一章",
    async run(page, { check }) {
      await page.goto(CH + "?view=quiz&from=110-1&to=114-2");
      const openPicker = async () => {
        if (page.size !== "desktop") { await page.click("#reader-toc-slot button"); await page.waitFor("dialog[open]"); await page.settle(); }
        await page.clickJs(`[...(document.querySelector("dialog[open]")??document).querySelectorAll("button")].find(n=>n.checkVisibility()&&/^換章節/.test(__ui.text(n)))`, "章節選單");
        await page.settle();
      };
      await openPicker();
      const link = `[...document.querySelectorAll('a[href^="/chapters/"]')].filter(n=>n.checkVisibility()&&/^\\/chapters\\/\\d+$/.test(n.pathname)&&n.pathname!==location.pathname&&n.closest("dialog,aside,[role=listbox],[role=menu]"))[2]`;
      const to = await page.js(`(${link})?.pathname`);
      if (!check(to, "選單裡沒有別章")) return;
      await page.clickJs(link, "選別章");
      await page.until(`location.pathname===${JSON.stringify(to)}`, "換到 " + to);
      await page.ready();
      check(!(await page.js(`Boolean(${isOpen})`)), "換章後抽屜還開著");
      check((await page.js("location.search")).includes("view=quiz") && (await page.js("location.search")).includes("from=110-1"), "換章後範圍或模式不見：" + await page.js("location.search"));
      check((await page.js("scrollY")) < 5, "換章後沒有回到最上面");
      await openPicker();
      await page.key("Escape");
      await page.settle();
      check((await page.js("location.pathname")) === to, "選單按 Esc 換頁了");
    },
  },
  {
    name: "範圍切換（章節頁與設定頁）",
    async run(page, { check }) {
      await page.goto(CH + "?view=quiz");
      const cards = () => page.js("[...document.querySelectorAll('main details[data-topic]>summary')].map(n=>Number(/(\\d+) 題/.exec(n.textContent)?.[1]??0)).reduce((a,b)=>a+b,0)");
      const before = await cards();
      await page.js(`(()=>{const s=__ui.find("select::從哪一次")??[...document.querySelectorAll("select")].find(n=>/從/.test(n.getAttribute("aria-label")));const o=[...s.options].find(o=>/^114/.test(o.value)||/114/.test(o.textContent));
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(s,o.value);setTimeout(()=>s.dispatchEvent(new Event("change",{bubbles:true})),50)})()`);
      await page.until("location.search.includes('from=')", "範圍寫進網址");
      await page.ready();
      const after = await cards();
      check(after < before && after >= 0, `選 114 年起，題數 ${before} → ${after}`);
      await page.goto("/settings#scope");
      await page.click("button::=最近 3 年");
      await page.settle();
      await page.goto(CH + "?view=quiz");
      const scoped = await cards();
      check(scoped < before && scoped > 0, `設定最近 3 年後，章節題數 ${before} → ${scoped}`);
    },
  },
  {
    name: "佈景切換",
    async run(page, { check }) {
      await page.goto("/settings");
      const bg = () => page.js("getComputedStyle(document.body).backgroundColor");
      await page.click("button::=淺色");
      await page.settle();
      const light = await bg();
      await page.click("button::=深色");
      await page.settle();
      const dark = await bg();
      check(light !== dark, "按深色後背景沒變 " + dark);
      await page.reload();
      check((await bg()) === dark, "重新整理後沒有保持深色");
      await page.goto(KB);
      check((await page.js("document.documentElement.dataset.theme")) === "dark", "別頁沒有套用深色");
      await page.goto("/settings");
      await page.click("button::=淺色");
      await page.settle();
      check((await bg()) === light, "切回淺色沒有生效");
    },
  },
  {
    name: "搜尋、篩選、清除、返回保留",
    async run(page, { check }) {
      await page.goto("/search");
      await page.click("input[type=search],main input");
      await page.type("心臟衰竭");
      await page.key("Enter");
      await page.until("new URLSearchParams(location.search).get('q')==='心臟衰竭'", "關鍵字寫進網址");
      await page.until("__ui.all('main a[href^=\"/learn/\"],main [data-chain-id],main article').length>0", "搜尋結果", 15000);
      const n0 = await page.js("document.querySelector('main').innerText.length");
      await page.ready();
      await page.waitFor("main button::知識庫");
      await page.click("main button::知識庫");
      await page.settle();
      await page.sleep(400);
      check((await page.js("location.search")).length > 0 && await page.js("__ui.all('main a[href^=\"/learn/\"]').length>0"), "篩選知識庫後沒有知識頁結果");
      check(n0 > 50, "結果是空的");
      const url = await page.js("location.href");
      const y = await page.js("(scrollTo(0,300),scrollY)");
      await page.clickJs("__ui.all('main a[href^=\"/learn/\"]').find(n=>{const r=n.getBoundingClientRect();return r.top>120&&r.bottom<innerHeight-90})", "第一個結果");
      await page.until("location.pathname.startsWith('/learn/')", "進知識頁");
      await page.back();
      await page.until("__ui.all('main a[href^=\"/learn/\"]').length>0", "返回後結果還在", 10000);
      check((await page.js("location.href")) === url, "返回後網址變了");
      await page.sleep(1500);
      const now = await page.js("scrollY");
      check(Math.abs(now - y) < 80, `返回後位置 ${y} → ${now}`);
      await page.js("scrollTo(0,0)");
      await page.click("button::清除關鍵字");
      await page.settle();
      check((await page.js("document.querySelector('main input').value")) === "", "清除後還有文字");
      await page.goto("/search?q=zzzz不存在的字");
      await page.sleep(1200);
      check(await page.js("/沒有|找不到/.test(document.querySelector('main').innerText)"), "沒有結果時沒有說明");
    },
  },
  {
    name: "考卷分頁、題號方格、每頁題數",
    async run(page, { check }) {
      await page.goto("/exams/114-2/MS");
      const card = "__ui.all('main [data-chain-id]')[0]";
      const a = await page.js(card + "?.dataset.chainId");
      const wide = !(await page.exists("button::=下一組"));
      await page.click(wide ? "button::=21–40" : "button::=下一組");
      await page.until(`${card}?.dataset.chainId!==${JSON.stringify(a)}`, "換到下一組");
      await page.settle();
      const top = await page.js(`Math.round(${card}.getBoundingClientRect().top)`);
      check(top >= (await page.js("__ui.bar()")) - 1 && top < page.view.height * 0.7, "換組後第一題停在 " + top + "px");
      await page.click(wide ? "button::=1–20" : "button::=上一組");
      await page.until(`${card}?.dataset.chainId===${JSON.stringify(a)}`, "回上一組");
      if (await page.exists("button::題號方格")) await page.click("button::題號方格");
      await page.settle();
      const cell = "__ui.all('main button,main a').find(n=>/^(第 ?)?37( 題|，|$)/.test(__ui.text(n)))";
      if (check(await page.js(`Boolean(${cell})`), "題號方格沒有第 37 題")) {
        await page.clickJs(cell, "第 37 題");
        await page.until("__ui.all('main [data-chain-id]').some(n=>/_037$/.test(n.dataset.chainId))", "第 37 題出現");
        await page.settle();
        const at = await page.js("(()=>{const n=__ui.all('main [data-chain-id]').find(n=>/_037$/.test(n.dataset.chainId));const r=n.getBoundingClientRect();return[Math.round(r.top),__ui.bar()]})()");
        check(at[0] >= at[1] - 1 && at[0] < page.view.height * 0.6, `第 37 題停在 ${at[0]}px（頂欄到 ${at[1]}px）`);
      }
    },
  },
  {
    name: "寬表格左右捲、整頁不動",
    async run(page, { check, note }) {
      await page.goto(KB);
      const table = `[...document.querySelectorAll("main .kb-table-block *")].find(n=>n.scrollWidth>n.clientWidth+30&&/auto|scroll/.test(getComputedStyle(n).overflowX))`;
      if (!(await page.js(`Boolean(${table})`))) return note("這個寬度沒有需要左右捲的表格");
      await page.js(`${table}.scrollIntoView({block:"center",behavior:"instant"})`);
      await page.settle();
      const box = await page.js(`(()=>{const r=${table}.getBoundingClientRect();return{x:r.x+r.width/2,y:Math.min(innerHeight-120,Math.max(120,r.y+r.height/2))}})()`);
      if (page.view.touch) {
        await page.cdp("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [box] });
        for (let i = 1; i <= 10; i++) { await page.cdp("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: box.x - i * 14, y: box.y }] }); await page.sleep(16); }
        await page.cdp("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      } else await page.cdp("Input.dispatchMouseEvent", { type: "mouseWheel", ...box, deltaX: 200, deltaY: 0 });
      await page.sleep(500);
      check((await page.js(`${table}.scrollLeft`)) > 20, "表格沒有左右捲動");
      check((await page.js("scrollX")) === 0, "整頁被帶著左右移動");
    },
  },
  ...["/print/tables/tbl_GI_IBDComparison", "/print/questions?source=chapter&chapter=390"].map((url) => ({
    name: "列印頁 " + url,
    async run(page, { check }) {
      await page.goto(url);
      check(await page.js("document.body.innerText.trim().length>200"), "內容是空的：" + await page.js("document.body.innerText.slice(0,120)"));
      await page.js("window.__printed=0;window.print=()=>{window.__printed++}");
      const button = "__ui.all('button').find(n=>/列印|PDF/.test(__ui.text(n)))";
      if (check(await page.js(`Boolean(${button})`), "沒有列印鈕")) {
        await page.clickJs(button, "列印鈕");
        await page.sleep(600);
        check((await page.js("window.__printed")) === 1, "按列印後呼叫 " + await page.js("window.__printed") + " 次");
      }
    },
  })),
];
