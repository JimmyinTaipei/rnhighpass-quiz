// 登入相關：訪客按需要登入的功能時的提示、登入網址帶回原頁、兩個分頁換帳號時私人頁重載。
// 不真的登入：帳號切換用改寫 /api/me 模擬，伺服器畫面仍是訪客，只驗證「有沒有重載、有沒有通知」。
const A = "11111111-1111-4111-8111-111111111111", B = "22222222-2222-4222-8222-222222222222";
const fakeMe = `(()=>{const f=window.fetch;window.fetch=(u,o)=>{const p=new URL(typeof u==="string"?u:u.url,location.href).pathname;
  if(p==="/api/me"){const uid=localStorage.getItem("audit:uid");return Promise.resolve(Response.json(uid?{authStatus:"authenticated",loggedIn:true,userId:uid,displayName:"測試",admin:false,devMode:false,activePlan:null,activeSchoolPlans:[],hasExpiredSchoolPlans:false,hasAnyPlan:false}:{authStatus:"unauthenticated",loggedIn:false,userId:null}))}
  return f(u,o)}})();`;
const loginDialog = "[...document.querySelectorAll('dialog[open],[role=dialog],[role=status],[role=alert],section,main')].find(n=>n.checkVisibility()&&/登入/.test(n.innerText)&&[...n.querySelectorAll('button,a')].some(b=>/登入/.test(b.textContent)))";

// 攔下要離開網站的登入導頁，只記網址，不會真的到登入服務（本機要有 NEXT_PUBLIC_SUPABASE_URL，可填假網址）
export const catchLogin = `navigation.addEventListener("navigate",e=>{if(new URL(e.destination.url).pathname.endsWith("/auth/v1/authorize")){window.__login=e.destination.url;e.preventDefault()}});`;
/** 按頂欄（手機）或側欄（電腦）的登入，回傳登入完成後要回到的站內路徑 */
export async function loginNext(page) {
  await page.js("window.__login=null");
  // 閱讀頁在電腦版預設收合側欄，登入鈕要展開才看得到
  if (await page.js("(()=>{const n=__ui.all('nav[aria-label=主選單]')[0];return Boolean(n)&&n.getBoundingClientRect().width<120})()")) {
    await page.click("button::側邊欄");
    await page.settle();
  }
  await page.waitFor("button::=登入");
  await page.click("button::=登入");
  await page.until("window.__login", "登入網址");
  const callback = new URL(new URL(await page.js("window.__login")).searchParams.get("redirect_to"));
  return callback.searchParams.get("next");
}
/** 捲到指定段落標題略過頂欄的位置，等目錄也跟上 */
export async function readAt(page, id) {
  const node = `document.getElementById(${JSON.stringify(id)})`;
  // 讀本章的正文分段載入，段落還沒出現就往下捲
  for (let i = 0; i < 20 && !(await page.js(`Boolean(${node})`)); i++) {
    await page.js("scrollTo(0,document.documentElement.scrollHeight)");
    await page.settle();
  }
  // 考題預設收合，全部打開才捲得到後面的小節
  await page.js("document.querySelectorAll('details[data-topic]').forEach(n=>{n.open=true})");
  await page.settle();
  // 沿路的題目進畫面才量得到高度，捲到停在定點為止
  for (let i = 0; i < 6; i++) {
    const off = await page.js(`(()=>{const y=${node}.getBoundingClientRect().top-110;scrollBy({top:y,behavior:"instant"});return Math.abs(y)})()`);
    await page.settle();
    if (off < 2) break;
  }
  await page.sleep(200);
}
const headingAt = (id) => `(()=>{let n=document.getElementById(${JSON.stringify(id)});if(n?.hasAttribute("data-shared-heading"))n=n.parentElement;
  const h=n?.querySelector(":scope > summary, :scope > div > :is(h2,h3)")??n;return h?Math.round(h.getBoundingClientRect().top):null})()`;

export const cases = [
  ...[
    ["知識頁", "/learn/heart-failure", "[data-kb-heading]"],
    ["讀本章", "/chapters/390", "[data-cr-section]"],
    ["看考題", "/chapters/390?view=quiz", "details[data-topic][id^='topic-']"],
  ].map(([name, url, selector]) => ({
    name: "登入後回到同一段：" + name, init: catchLogin,
    async run(page, { check, note }) {
      await page.goto(url);
      check(await loginNext(page) === url, "還在頁首時不該帶段落");
      // 讀本章的正文分段載入，先捲幾次讓後面的段落出現
      for (let i = 0; i < 3; i++) { await page.js("scrollTo(0,document.documentElement.scrollHeight)"); await page.settle(); }
      const ids = await page.js(`__ui.all(${JSON.stringify(selector)}).map(n=>n.id)`);
      const [first, second] = [ids[Math.floor(ids.length / 3)], ids[Math.floor(ids.length * 2 / 3)]];
      check(first !== second, "段落太少，測不出來");
      // 第二段是從帶著第一段 # 的網址捲過去的，要以看到的為準
      for (const id of [first, second]) {
        await readAt(page, id);
        const next = await loginNext(page);
        check(next === url + "#" + encodeURIComponent(id), `停在 ${id}，登入網址帶的是 ${next}`);
        await page.goto("/privacy");
        await page.goto(next);
        await page.until(`document.getElementById(${JSON.stringify(id)})`, "段落載入");
        await page.settle();
        await page.sleep(600);
        const top = await page.js(headingAt(id)), bar = Math.round(await page.js("__ui.bar()"));
        // 最後一節可能已經到頁尾，捲不到最上面
        const atEnd = await page.js("scrollY+innerHeight>=document.documentElement.scrollHeight-2");
        check(top >= bar && top < (atEnd ? page.view.height : bar + 60), `${id} 標題停在 ${top}px，頂欄到 ${bar}px`);
        check(await loginNext(page) === next, "重新開啟後再按登入，段落變了");
        note(`${id} 標題 ${top}px／頂欄 ${bar}px`);
      }
    },
  })),
  ...[
    ["收藏這一頁", "/learn/heart-failure", "button::收藏這一頁"],
    ["收藏這一題", "/chapters/390?view=quiz", "button::收藏這一題"],
    ["文章筆記", "/learn/heart-failure", "button::文章筆記"],
    ["章節筆記", "/chapters/390", "button::本章筆記"],
    ["留言", "/chapters/390?view=quiz", "button::=留言"], // 題卡內的頁籤，登入提示在頁籤裡
  ].map(([name, url, spec]) => ({
    name: "訪客按「" + name + "」有登入提示，位置不跑",
    async run(page, { check }) {
      await page.goto(url);
      if (name === "留言") { await page.clickJs("__ui.all('main [data-chain-id] button').find(n=>/^A 選項/.test(__ui.text(n)))", "選項 A"); await page.waitFor(spec); }
      else await page.waitFor(spec); // 登入狀態確認後按鈕才出現
      await page.js(`(()=>{const n=${page.q(spec)};if(__ui.point(n).covered)n.scrollIntoView({block:"center",behavior:"instant"})})()`);
      await page.settle();
      const y = await page.js("scrollY");
      await page.click(spec);
      await page.sleep(900);
      check(await page.js(name === "留言" ? "/登入後可以留言/.test(document.querySelector('main').innerText)" : `Boolean(${loginDialog})`), "沒有看到登入提示");
      check((await page.js("location.pathname")) === url.split("?")[0], "離開了原本的頁面");
      const at = await page.js("scrollY");
      check(Math.abs(at - y) < 3, `捲動位置 ${y} → ${at}`);
      // 登入鈕要帶回原頁（不真的送出）
      const next = await page.js(`(()=>{const b=[...document.querySelectorAll('dialog[open] a,[role=dialog] a')].find(n=>/登入/.test(n.textContent));return b?.href??null})()`);
      if (next) check(decodeURIComponent(next).includes(url.split("?")[0]), "登入連結沒有帶回原頁：" + next);
    },
  })),
  ...[["/exams/114-2/MS", true], ["/diseases/乳癌", true], ["/diseases/乳癌/quiz", true], ["/exams/trends", false], ["/learn/heart-failure", false]].map(([url, reload]) => ({
    name: `兩個分頁：另一頁登出、換帳號 ${url}`, init: fakeMe, sizes: ["desktop"],
    async run(page, { check, browser }) {
      await page.goto("/changelog");
      for (const [how, next] of [["登出", ""], ["換帳號", B]]) {
        await page.js(`localStorage.setItem("audit:uid",${JSON.stringify(A)})`);
        await page.goto(url);
        await page.sleep(500);
        await page.js("window.__same=1");
        const other = await browser.newPage(page.base, { size: "desktop", context: page.context, init: fakeMe });
        await other.goto("/privacy");
        await other.sleep(400);
        await other.js(`localStorage.setItem("audit:uid",${JSON.stringify(next)})`);
        // 和 auth-sync.ts 登出、換帳號時送的訊息相同
        await other.js(`(()=>{const c=new BroadcastChannel("rnhighpass:auth-sync:v1");c.postMessage({type:"uid-changed",prevUserId:${JSON.stringify(A)},nextUserId:${JSON.stringify(next || null)},senderId:"ui-audit",at:Date.now()*1000})})()`);
        await page.sleep(1800);
        const stayed = await page.js("window.__same===1");
        check(stayed !== reload, `${how}：${reload ? "應該整頁重載，畫面還留著前一位的作答狀態" : "不該重載"}`);
        await other.close();
      }
    },
  })),
];
