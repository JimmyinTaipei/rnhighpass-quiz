// 目錄與跳轉：點每一層節點要停在正確標題，標題沒有被頂欄蓋住。
const HEAD = ":scope > summary, :scope > h1, :scope > h2, :scope > h3, :scope > div > :is(h2,h3), :scope > div > button[aria-expanded]";
/** 目標標題的位置與是否看得到；目標本身很短（題組、提示框）時看目標自己 */
const landing = `(id)=>{const t=document.getElementById(id);if(!t)return{missing:true};
  const root=t.hasAttribute("data-shared-heading")?t.parentElement:t;
  const h=/^H[1-6]$/.test(t.tagName)?t:root.querySelector(${JSON.stringify(HEAD)})??root;
  const r=h.getBoundingClientRect(),bar=__ui.bar(),x=Math.min(innerWidth-2,r.x+Math.min(40,r.width/2)),y=r.y+Math.min(14,r.height/2);
  const hit=document.elementFromPoint(x,y);
  const end=innerHeight+scrollY>=document.documentElement.scrollHeight-2;
  return{top:Math.round(r.top),bar:Math.round(bar),end,text:__ui.text(h).slice(0,30),visible:!!hit&&(h.contains(hit)||hit.contains(h)),
    under:hit?hit.tagName+"."+String(hit.className).slice(0,60):"畫面外"}}`;

export async function checkLanding(page, check, id, label) {
  await page.settle();
  const at = await page.js(`(${landing})(${JSON.stringify(id)})`);
  if (at.missing) return check(false, `${label}：頁面上沒有 #${id}`);
  // 頁尾的短節捲不到最上面，看得到就算對
  const ok = at.visible && at.top >= at.bar - 1 && (at.end ? at.top < page.view.height - 40 : at.top <= at.bar + 130);
  check(ok, `${label}：標題「${at.text}」停在 ${at.top}px（頂欄到 ${at.bar}px）${at.visible ? "" : "，被 " + at.under + " 蓋住"}${at.end ? "，已到頁尾" : ""}`);
  return ok;
}

const LINKS = {
  chapter: 'nav[aria-label="章節目錄"] a[href^="#"], dialog[open] a[href^="#"]',
  learn: 'nav[aria-label="目錄"] a[href^="#"]',
};
const links = (kind) => `__ui.all(${JSON.stringify(LINKS[kind])})`;
const openToc = async (page) => {
  if (page.size === "desktop") return;
  await page.clickJs(`__ui.all('#reader-toc-slot button, button[aria-haspopup=dialog]').find(n=>__ui.text(n).includes("目錄"))`, "目錄鈕");
  await page.waitFor("dialog[open]");
  await page.settle();
};
const dialogClosed = (page) => page.until("!document.querySelector('dialog[open]') && getComputedStyle(document.body).overflow!=='hidden'", "抽屜關閉並解除捲動鎖");

/** 考點地圖：大節留在地圖（#map-），沒有對應區塊的才切到考題（#topic-） */
const arrived = (page) => page.js("decodeURIComponent(location.hash.slice(1))");

async function everyNode(page, { check, note }, kind, max = 60) {
  await openToc(page);
  const ids = await page.js(`${links(kind)}.map(n=>decodeURIComponent(n.hash.slice(1)))`);
  if (!check(ids.length > 1, "目錄沒有節點")) return [];
  const step = Math.max(1, Math.ceil(ids.length / max));
  const picked = ids.filter((_, i) => i % step === 0 || i === ids.length - 1);
  for (const [i, id] of picked.entries()) {
    if (i) await openToc(page);
    const node = `${links(kind)}.find(n=>decodeURIComponent(n.hash.slice(1))===${JSON.stringify(id)})`;
    // 深層節點只在讀到附近時展開，這時不在目錄裡，略過
    if (!(await page.js(`Boolean(${node})`))) {
      if (page.size !== "desktop") { await page.key("Escape"); await dialogClosed(page); }
      continue;
    }
    await page.clickJs(node, "目錄 " + id);
    if (page.size !== "desktop") await dialogClosed(page);
    await page.until(`decodeURIComponent(location.hash.slice(1)).replace("map-","topic-")===${JSON.stringify(id)}.replace("map-","topic-")`, "網址換成 #" + id).catch((e) => check(false, e.message));
    const at = await arrived(page);
    await page.until(`document.getElementById(${JSON.stringify(at)})`, "#" + at + " 載入", 20000).catch(() => {});
    await checkLanding(page, check, at, "點 " + at);
    const inside = await page.js(`(()=>{const t=document.getElementById(${JSON.stringify(at)});return !!t&&(t===document.activeElement||t.contains(document.activeElement))})()`);
    check(inside, `點 ${id}：焦點在 ${await page.active()}，不在目標`);
  }
  note(`${picked.length}／${ids.length} 個節點`);
  return ids;
}

const chapterPages = [
  ["讀本章", "/chapters/390"], ["考題", "/chapters/390?view=quiz"], ["地圖", "/chapters/441?view=map&legacy=1"],
  ["讀本章（社區）", "/chapters/465"],
];
const learnPages = [["知識頁", "/learn/infection-control"], ["知識頁長文", "/learn/heart-failure"], ["直接開 /k", "/k/infection-control"]];

export const cases = [
  ...chapterPages.map(([name, url]) => ({ name: "每個節點 " + name, async run(page, t) { await page.goto(url); await everyNode(page, t, "chapter"); } })),
  ...learnPages.map(([name, url]) => ({ name: "每個節點 " + name, async run(page, t) {
    await page.goto(url);
    // 直接開 /k 會轉到完整頁
    if (url.startsWith("/k/")) { await page.until("location.pathname.startsWith('/learn/')&&document.querySelector('main h1')", "轉到完整頁", 20000); await page.ready(); }
    await everyNode(page, t, "learn", 40);
  } })),

  ...[...chapterPages.slice(0, 2).map((p) => [...p, "chapter"]), [...learnPages[0], "learn"]].map(([name, url, kind]) => ({
    name: "返回、下一頁、重新整理、帶錨點直接開 " + name,
    async run(page, { check }) {
      await page.goto(url);
      await openToc(page);
      const ids = await page.js(`${links(kind)}.map(n=>decodeURIComponent(n.hash.slice(1)))`);
      const [a, b] = [ids[Math.floor(ids.length / 3)], ids[Math.floor(ids.length * 2 / 3)]];
      const go = async (id) => {
        await page.clickJs(`${links(kind)}.find(n=>decodeURIComponent(n.hash.slice(1))===${JSON.stringify(id)})`, "目錄 " + id);
        if (page.size !== "desktop") await dialogClosed(page);
        await page.until(`document.getElementById(${JSON.stringify(id)})`, "#" + id, 20000);
        await page.settle();
      };
      await go(a);
      await openToc(page);
      if (!(await page.js(`${links(kind)}.some(n=>decodeURIComponent(n.hash.slice(1))===${JSON.stringify(b)})`))) return check(false, "第二個節點不在目錄 " + b);
      await go(b);
      await checkLanding(page, check, b, "連續第二次點");
      await page.back();
      check((await page.js("decodeURIComponent(location.hash.slice(1))")) === a, "上一頁後網址不是 #" + a + "，是 " + await page.js("location.href"));
      await checkLanding(page, check, a, "上一頁");
      await page.forward();
      await checkLanding(page, check, b, "下一頁");
      await page.reload();
      await page.until(`document.getElementById(${JSON.stringify(b)})`, "重新整理後 #" + b, 25000);
      await checkLanding(page, check, b, "重新整理");
      // 用新分頁直接開
      const direct = new URL(url, page.base);
      direct.hash = a;
      await page.goto("/privacy");
      await page.goto(direct.href);
      await page.until(`document.getElementById(${JSON.stringify(a)})`, "直接開 #" + a, 25000);
      await checkLanding(page, check, a, "帶錨點直接開");
    },
  })),

  // 定位後標題旁的按鈕、圖片、後面的段落才載入，以前越後面的段落偏越多
  ...["/learn/schizophrenia#voluntary-vs-involuntary", "/learn/heart-failure#acute-presentation", "/learn/infection-control#bundles",
    "/chapters/465#cr-465-section-t-8276", "/chapters/390?view=quiz#topic-7300", "/chapters/390?view=quiz#topic-7298"].map((url) => ({
    name: "帶錨點直接開 " + url,
    async run(page, { check }) {
      const id = url.split("#")[1];
      for (const again of ["第一次", "重新整理"]) {
        if (again === "第一次") await page.goto(url); else await page.reload();
        await page.until(`document.getElementById(${JSON.stringify(id)})`, "#" + id, 20000);
        await page.sleep(900);
        await checkLanding(page, check, id, again);
      }
      // 使用者一捲就要放手，不能把畫面拉回去
      const from = await page.js("scrollY");
      const up = from > 900 ? -700 : 700;
      if (page.view.touch) await page.swipe(up); else await page.wheel(up);
      await page.sleep(700);
      const moved = (await page.js("scrollY")) - from;
      check(Math.abs(moved) > 250, `定位後捲動 ${up}px，只移動 ${moved}px（被拉回去）`);
    },
  })),
  ...[["/settings", ["scope", "ai"]], ["/guide", ["device", "data-location"]], ["/privacy", ["delete"]], ["/tables?subject=兒科護理學", null]].map(([url, ids]) => ({
    name: "一般頁錨點 " + url,
    async run(page, { check, note }) {
      await page.goto(url);
      const list = ids ?? await page.js(`(()=>{__ui.find("button::全部展開")?.click();return new Promise(r=>setTimeout(()=>r([...document.querySelectorAll('[id^=tbl-]:not([id^=tbl-section])')].map(n=>n.id).filter((_,i,a)=>i===3||i===a.length-3)),600))})()`);
      let seen = 0;
      for (const id of list) {
        await page.goto("/changelog");
        await page.goto(url + "#" + id);
        // 某些區塊只有登入或特定寬度才有
        if (!(await page.js(`(()=>{const n=document.getElementById(${JSON.stringify(id)});return !!n&&n.getClientRects().length>0})()`))) { note("#" + id + " 目前不顯示"); continue; }
        await page.sleep(300);
        if (ids) await checkLanding(page, check, id, "#" + id);
        else {
          // 表格定位在畫面中間
          await page.settle();
          const at = await page.js(`(()=>{const r=document.getElementById(${JSON.stringify(id)}).getBoundingClientRect();return[Math.round(r.top),Math.round(r.bottom),__ui.bar()]})()`);
          check(at[1] > at[2] + 40 && at[0] < page.view.height - 40, `#${id}：表格在 ${at[0]}～${at[1]}px，不在畫面內`);
        }
        seen++;
      }
      check(seen, "一個錨點都沒測到");
    },
  })),
  ...[["/learn/infection-control", "button[title='跳到這一段的考題']"], ["/chapters/390", "button[title^='跳到本節考題區']"]].map(([url, pill]) => ({
    name: "「N 題 ↓」跳到考題 " + url,
    async run(page, { check }) {
      await page.goto(url);
      await page.click(pill, { nth: 1 });
      await page.sleep(300);
      await page.settle();
      const at = await page.js("(()=>{const r=document.querySelector('details.kb-questions[open]>summary, details:has([data-practice])[open]>summary')??document.activeElement;const b=r.getBoundingClientRect();const hit=document.elementFromPoint(b.x+30,b.y+b.height/2);return{top:Math.round(b.top),bar:__ui.bar(),ok:!!hit&&(r.contains(hit)||hit.contains(r)),text:__ui.text(r).slice(0,30)}})()");
      check(at.ok && at.top >= at.bar - 1 && at.top < page.view.height - 60, `考題區「${at.text}」停在 ${at.top}px（頂欄到 ${at.bar}px）`);
    },
  })),

  // 離開前讀到哪裡，返回就要在哪裡，不能被網址上的 # 拉回去
  ...[["/learn/heart-failure", "learn"], ["/chapters/390", "chapter"]].map(([url, kind]) => ({
    name: "點目錄、捲遠、進別頁再返回 " + url,
    async run(page, { check, note }) {
      await page.goto(url);
      await openToc(page);
      await page.clickJs(`${links(kind)}[2]`, "第三個節點");
      if (page.size !== "desktop") await dialogClosed(page);
      await page.settle();
      for (let i = 0; i < 3; i++) { if (page.view.touch) await page.swipe(400); else await page.wheel(500); await page.sleep(350); }
      await page.settle();
      const pick = `__ui.all('main a[href^="/learn/"],main a[href^="/diseases/"],main a[href^="/tables/"],main a[href^="/search"],main a[href^="/chapters/"]').find(a=>{const r=a.getBoundingClientRect();return a.pathname!==location.pathname&&r.top>__ui.bar()+10&&r.bottom<innerHeight-120&&!__ui.point(a).covered&&!a.closest("nav,aside")})`;
      for (let i = 0; i < 25 && !(await page.js(`Boolean(${pick})`)); i++) { if (page.view.touch) await page.swipe(400); else await page.wheel(500); await page.sleep(350); }
      await page.settle();
      const before = await page.js("scrollY"), path = await page.js("location.pathname");
      const href = await page.js(`(()=>{const a=${pick};window.__leave=a.getAttribute("href");return window.__leave})()`);
      note("離開時 " + before + " → " + href);
      await page.clickJs(pick, "內文連結");
      // 觸控點知識連結先出現預覽卡，再按「前往」
      await page.sleep(500);
      if (await page.exists("a::前往")) await page.click("a::前往");
      await page.until(`location.pathname!==${JSON.stringify(path)}`, "換頁");
      await page.settle();
      if (await page.js("location.pathname.startsWith('/k/')")) note("開面板");
      await page.back();
      await page.sleep(1500);
      const after = await page.js("scrollY");
      // 章節頁回到連結所在的區塊、知識頁回到原捲動位置；共同條件是剛點的連結還看得到
      check(await page.js(`__ui.all('main a').some(a=>{const r=a.getBoundingClientRect();return a.getAttribute("href")===${JSON.stringify(href)}&&r.bottom>__ui.bar()&&r.top<innerHeight})`), `離開時 scrollY=${before}，返回後 ${after}，剛點的連結不在畫面裡`);
    },
  })),

  {
    name: "抽屜開著時快速連點兩個節點", sizes: ["mobile"],
    async run(page, { check }) {
      await page.goto("/chapters/390?view=quiz");
      await openToc(page);
      const [p1, p2, id1, id2] = await page.js(`(()=>{const l=${links("chapter")}.filter(n=>{const r=n.getBoundingClientRect();return r.top>150&&r.bottom<innerHeight-20});
        const a=l[1],b=l[3];return[__ui.point(a),__ui.point(b),a.hash.slice(1),b.hash.slice(1)]})()`);
      await page.clickAt(p1);
      await page.clickAt(p2);
      await dialogClosed(page);
      await page.settle();
      const now = await page.js("location.hash.slice(1)");
      check([id1, id2].includes(now), "網址停在 " + now);
      await checkLanding(page, check, now, "連點後");
    },
  },
  {
    name: "收合全部之後再點節點",
    async run(page, { check }) {
      await page.goto("/chapters/390?view=quiz");
      await page.js("document.querySelectorAll('details[data-topic]').forEach(d=>d.open=false)");
      await openToc(page);
      const id = await page.js(`${links("chapter")}.at(-2).hash.slice(1)`);
      await page.clickJs(`${links("chapter")}.at(-2)`, id);
      if (page.size !== "desktop") await dialogClosed(page);
      await page.settle();
      check(await page.js(`document.getElementById(${JSON.stringify(id)}).open`), "目標節沒有展開");
      await checkLanding(page, check, id, "收合後點");
    },
  },
  {
    name: "換章後再點目錄",
    async run(page, { check }) {
      await page.goto("/chapters/390");
      await page.clickJs(`__ui.all('a[href^="/chapters/"]').filter(n=>/^\\/chapters\\/\\d+/.test(n.getAttribute("href"))&&!n.closest("nav,aside")).at(-1)`, "下一章連結");
      await page.until("location.pathname!=='/chapters/390'", "換到別章");
      await page.ready();
      check((await page.js("scrollY")) < 200, "換章後沒有回到最上面，scrollY=" + await page.js("scrollY"));
      await openToc(page);
      const id = await page.js(`${links("chapter")}[2].hash.slice(1)`);
      await page.clickJs(`${links("chapter")}[2]`, id);
      if (page.size !== "desktop") await dialogClosed(page);
      await page.until(`document.getElementById(${JSON.stringify(id)})`, "#" + id, 20000);
      await checkLanding(page, check, id, "換章後點");
    },
  },
];
