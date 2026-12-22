// 逐頁檢查：整頁橫向捲動、按鈕被蓋住、可點範圍、沒有名稱的按鈕、頁內錨點、console 錯誤、失效連結。
const PAGES = [
  "/", "/subjects", "/subjects/05_基護", "/chapters/390", "/chapters/390?view=quiz", "/chapters/441?view=map&legacy=1", "/chapters/390/quiz",
  "/learn", "/learn/type/lab", "/learn/heart-failure", "/learn/heart-failure/quiz", "/k/infection-control",
  "/diseases", "/diseases/乳癌", "/diseases/乳癌/quiz", "/exams", "/exams/trends", "/exams/114-2/MS",
  "/quiz", "/quiz/05_基護", "/quiz/paper/114-2/MS", "/quiz/review", "/mock-exam", "/mock-exam/select",
  "/mistakes", "/favorites", "/stats", "/plan", "/plan/new", "/me", "/settings", "/search", "/search?q=心臟衰竭",
  "/tables", "/tables/tbl_GI_IBDComparison", "/report", "/guide", "/guide/start", "/guide/ai-key", "/guide/home-screen", "/support", "/privacy", "/changelog",
];

/** 所有看得到的可操作元素：捲到畫面中間後，中心點或四周至少一點要點得到；大小至少 24px（含偽元素擴大的範圍） */
const AUDIT = `(async()=>{
  const out={covered:[],small:[],unnamed:[],anchors:[],wide:0,offenders:[]};
  const doc=document.documentElement;
  out.wide=Math.max(doc.scrollWidth,document.body.scrollWidth)-doc.clientWidth;
  if(out.wide>1)for(const n of document.querySelectorAll("main *,header *,footer *")){const r=n.getBoundingClientRect();
    if(r.right>doc.clientWidth+1&&r.width>0&&!n.closest("[class*=overflow-x],[class*=overflow-auto],[class*=overflow-hidden]")){out.offenders.push(n.tagName+"."+String(n.className).slice(0,60)+" 右緣 "+Math.round(r.right));if(out.offenders.length>3)break}}
  const label=n=>n.tagName.toLowerCase()+"「"+(__ui.text(n)||n.id||String(n.className).slice(0,40)).slice(0,30)+"」";
  const all=__ui.all("a[href],button,input,select,textarea,summary,[role=button],[role=radio],[role=tab]").filter(n=>!n.disabled&&!n.closest("[inert],[aria-hidden=true]")&&getComputedStyle(n).pointerEvents!=="none"&&+getComputedStyle(n).opacity>0.05);
  const step=Math.max(1,Math.floor(all.length/260));
  const y0=scrollY;
  for(let i=0;i<all.length;i+=step){const n=all[i];
    if(!__ui.text(n)&&!n.getAttribute("title")&&!n.labels?.length&&!n.getAttribute("aria-labelledby")&&!n.getAttribute("placeholder")&&n.type!=="hidden")out.unnamed.push(label(n)+" "+n.outerHTML.slice(0,90));
    n.scrollIntoView({block:"center",behavior:"instant"});
    const r=n.getBoundingClientRect();
    if(r.width<2||r.height<2)continue;
    const scroller=n.closest("[class*=overflow-x-auto],[class*=overflow-y-auto]");
    const p=__ui.point(n);
    if(p.covered&&!(scroller&&p.covered==="畫面外")&&!n.closest("label")&&!n.matches("input,select"))out.covered.push(label(n)+" ← "+p.covered);
    // 內文裡的文字連結不算（WCAG 2.5.8 的例外）；用命中測試量實際可點範圍
    if(!n.closest("p,li,td,th,dd,figcaption")||n.tagName!=="A"){
      const cx=r.x+r.width/2,cy=r.y+r.height/2;
      const hits=(x,y)=>{const h=document.elementFromPoint(x,y);return !!h&&(n===h||n.contains(h)||h.contains(n)&&h.closest("label"))};
      if((r.height<24&&!(hits(cx,cy-11)&&hits(cx,cy+11)))||(r.width<24&&!(hits(cx-11,cy)&&hits(cx+11,cy)))){if(!p.covered&&!n.matches("input[type=checkbox],input[type=radio]"))out.small.push(label(n)+" "+Math.round(r.width)+"×"+Math.round(r.height))}
    }
  }
  for(const a of document.querySelectorAll('a[href^="#"]'))if(a.hash.length>1&&!document.getElementById(decodeURIComponent(a.hash.slice(1))))out.anchors.push(a.hash);
  out.links=[...new Set([...document.querySelectorAll("a[href]")].filter(a=>a.origin===location.origin&&a.pathname!==location.pathname).map(a=>a.pathname+a.search))];
  out.images=[...document.images].filter(i=>i.complete&&!i.naturalWidth&&i.getClientRects().length).map(i=>i.src);
  scrollTo(0,y0);
  return out;})()`;

export const seenLinks = new Set();

export const cases = [
  ...PAGES.map((url) => ({
    name: "檢查 " + url,
    async run(page, { check, note }) {
      await page.goto(url);
      if (url.startsWith("/k/")) { await page.until("location.pathname.startsWith('/learn/')&&document.querySelector('main h1')", "轉到完整頁", 20000); await page.ready(); }
      const r = await page.js(AUDIT);
      check(r.wide <= 1, `整頁可橫向捲動 ${r.wide}px：${r.offenders.join("；")}`);
      check(!r.covered.length, `點不到（被蓋住）${r.covered.length} 個：${[...new Set(r.covered)].slice(0, 5).join("；")}`);
      check(!r.unnamed.length, `沒有名稱：${r.unnamed.slice(0, 4).join("；")}`);
      check(!r.images.length, "圖片載不到：" + r.images.slice(0, 3).join("；"));
      // 目錄節點可能在後面的段落載入後才有，這裡只列出，由 toc 測試確認
      if (r.anchors.length) note("頁面上還沒有的錨點 " + r.anchors.length);
      if (r.small.length) note(`可點範圍小於 24px ${r.small.length} 個：${[...new Set(r.small)].slice(0, 3).join("、")}`);
      check(!page.failedRequests.length, "失敗的請求：" + [...new Set(page.failedRequests)].slice(0, 4).join("；"));
      for (const link of r.links) seenLinks.add(link);
    },
  })),
  {
    name: "內部連結沒有失效", sizes: ["mobile"], last: true,
    async run(page, { check, note }) {
      await page.goto("/changelog");
      // 同一種網址各抽 6 個，避免對伺服器大量請求
      const groups = new Map();
      for (const link of seenLinks) {
        const key = link.split("?")[0].split("/").slice(0, 3).map((s, i) => (i === 2 && /[%\d_-]/.test(s) ? "*" : s)).join("/") + (link.includes("?") ? "?" : "");
        groups.set(key, [...(groups.get(key) ?? []), link]);
      }
      const picked = [...groups.values()].flatMap((l) => l.filter((_, i) => i % Math.ceil(l.length / 6) === 0));
      const bad = await page.js(`(async()=>{const q=${JSON.stringify(picked)},bad=[];
        await Promise.all([1,2,3,4].map(async()=>{for(let u;(u=q.pop());){const r=await fetch(u,{headers:{accept:"text/html"}}).catch(e=>({status:e.message}));if(r.status!==200)bad.push(r.status+" "+u);await r.body?.cancel()}}));return bad})()`);
      note(`共 ${seenLinks.size} 個連結、${groups.size} 種，抽 ${picked.length} 個`);
      check(!bad.length, bad.join("；"));
    },
  },
];
