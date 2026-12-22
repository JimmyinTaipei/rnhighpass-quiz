// node scripts/test-reader-header.mjs --base http://localhost:3500 --out docs/specs/reports
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runShots } from "./shot.mjs";

// 讀本章開放的章會越來越多，還沒開放的那一章由資料挑，不寫死
const read=(path)=>JSON.parse(readFileSync(new URL(path,import.meta.url)));
const approved=read("../content/chapter-reading/approved.json").chapters;
const closed=read("../public/content-data/meta.json").chapters.find(c=>!approved[c.id]);
assert.ok(closed,"所有章節都開放讀本章了，把未開放的案例拿掉");

const prefix = "astra-105a-header-";
const jobs = [];
const mock = `const original=window.fetch;
window.fetch=(url,init)=>{
  if(String(url)==='/api/me')return Promise.resolve(Response.json({loggedIn:true,authStatus:"authenticated",userId:"local-reader",displayName:"本地測試"}));
  if((init?.method||url?.method||'GET')!=='GET')return Promise.resolve(Response.json({}));
  return original(url,init)
}`;
function add(name,url,width=390,theme="light",login=false){
  jobs.push({name:prefix+name,url,width,theme,height:width===390?844:900,mobile:width===390,
    clearLs:true,wait:750,evalOnLoad:login?mock:null});
}
add("reader","/chapters/390");
add("quiz","/chapters/390?view=quiz");
add("wide","/chapters/403",1440);
add("dark","/chapters/465?view=quiz",1440,"dark",true);
add("flag","/chapters/390?view=quiz");
add("change","/chapters/390?view=quiz");
add("tools","/chapters/390?view=quiz",390,"dark");
add("practice","/chapters/390");
add("range","/chapters/390?view=quiz&from=110-1&to=115-1&xchap=1&legacy=1&reveal=1");
add("source","/chapters/390?view=quiz&readFrom=6006&xchap=1#topic-6006");
for(const [id,subj] of [[472,"11_社區"],[428,"08_產科"],[closed.id,encodeURIComponent(closed.subject_id)],[385,"05_基護"],[403,"06_行政"]]){
  add("subject-"+id,"/subjects/"+subj,id===403?1440:390);
  if([385,403].includes(id))continue;
  add("read-"+id,"/chapters/"+id);
  add("quiz-"+id,"/chapters/"+id+"?view=quiz");
}
for(const state of ["open","closed","narrow"])add(state,"/chapters/390?view=quiz",1024);
add("login","/chapters/428",390,"light",true);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const subset=jobs.filter(j=>new RegExp(process.env.READER_CASES??".").test(j.name.slice(prefix.length)));
await runShots(process.argv.slice(2),subset,async({evalJs:js,send},job)=>{
 const name=job.name.slice(prefix.length);
 const until=async expr=>{
   for(let i=0;i<140;i++){if(await js("Boolean("+expr+")"))return;await sleep(120)}
   throw Error(name+' timeout '+expr+' '+await js("location.href+document.body.innerText.slice(0,190)"));
 };
 const q=s=>"document.querySelector("+JSON.stringify(s)+")";
 const tap=async expr=>{
   await until(expr);
   const pos=await js(`(()=>{const n=${expr};const r=n.getBoundingClientRect();if(r.bottom>innerHeight-55||r.top<49)n.scrollIntoView({block:"center"});const b=n.getBoundingClientRect();const x=b.x+b.width/2,y=b.y+b.height/2;return {x,y,hit:n.contains(document.elementFromPoint(x,y))}})()`);
   assert.ok(pos.hit,name+" "+expr+JSON.stringify(pos));
   const {x,y}=pos;
   if(job.mobile){
     await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
     await send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
   }else await js(expr+".click()");
   await sleep(430);
 };
 const state=()=>js(`(()=>{
  const sel=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
  const top=sel("[data-chapter-heading]"), filter=sel("[data-sitting-filter-bar]");
  const box=sel("[data-chapter-exam-box]");
  return {url:location.pathname+location.search+location.hash,title:sel('h1')?.innerText,header:top?.innerText,
    tools:all('[data-chapter-heading] button').map(b=>b.ariaLabel||b.title),bar:sel('[data-mobile-top-bar]')?.innerText,
    mode:sel('[data-chapter-reading]')?'reader':sel('[data-chapter-map]')?'map':sel('[data-legacy-chapter]')?'quiz':'subject',
    link:sel('[data-chapter-heading] a[href^="/chapters/"],[aria-label=章節檢視] a')?.getAttribute('href'),label:sel('[data-chapter-heading] a[href^="/chapters/"],[aria-label=章節檢視] a')?.textContent,
    actions:all('main a').filter(a=>['刷本章','看考題','匯出 PDF','匯出'].includes(a.innerText.trim())).slice(0,4).map(a=>[a.innerText,a.getAttribute("href"),a.offsetHeight]),
    range:filter&&[filter.querySelector('[aria-label="到哪一次"]'),filter.querySelector('input'),filter.querySelector('a[target]')].map(n=>n&&[n.offsetLeft,n.offsetTop,n.getBoundingClientRect().top]),
    box:box?.innerText,old:all('main a,main [role=radio]').filter(a=>/^(看考點|考點總覽|考點)$/.test(a.innerText.trim())).length,
    overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth}
 })()`);
 const result={};
 await until(q("h1"));
 if(name.startsWith('subject-')){
   const id=Number(name.slice(8)),ready=id!==closed.id;
   const first=q("main a[href^='/chapters/']");
   const card=q('[data-chapter-card="'+id+'"] a');
   await until(card);
   result.entries=await js(`[...${q("main")}.querySelectorAll("[data-chapter-card]")].map(c=>[c.querySelector("a").innerText,c.querySelector("a").getAttribute("href")])`);
   result.first=await js(`[${first}.innerText,${first}.getAttribute("href")]`);
   assert.ok(result.entries.every(([label])=>label.trim()===(ready?"讀本章":"看考點")));
   assert.equal(result.first[1], result.entries[0][1]);
   await tap(first);
   await until(q(ready?"[data-chapter-reading]":"[data-chapter-map]"));
   await until(q('[data-chapter-heading] [aria-label^="本章筆記"]'));
   if(ready)await js("document.querySelector('#cr-intro').scrollIntoView()");
   await sleep(1000);
   result.enter=await state();
   assert.equal(result.enter.mode,ready?"reader":"map");
   await js('history.back()');
   await until(card);
   await sleep(1100);
   result.resume=await js(`[${first}.innerText,${first}.getAttribute("href")]`);
   assert.equal(result.resume[1], result.first[1] + (ready ? "#cr-intro" : ""));
 }else{
   await until(q('[data-chapter-heading] [aria-label^="本章筆記"]'));
   if(name==="open")await js('document.querySelector("nav[aria-label=主選單] button").click()');
   if(name==="narrow")await js("document.querySelector('main').parentElement.parentElement.style.width='700px'");
   await sleep(400);
   result.before=await state();
   assert.equal(result.before.tools[0],"建議改進");
   assert.equal(result.before.tools[1],"本章筆記");
   if (result.before.mode==="quiz" && name!=="quiz-"+closed.id) {
     assert.equal(result.before.label,"讀本章");
     assert.equal(await js("!!document.querySelector('[aria-label=章節檢視]')"), false);
     const controls = await js(`[...document.querySelectorAll('main [aria-label="直接顯示答案"],main [aria-label="匯出本章 PDF"],main a[href^="/chapters/"][href*="/quiz"]')].slice(0,3).map(n=>[n.innerText.trim(),n.getBoundingClientRect().top])`);
     assert.deepEqual(controls.map(([text])=>text),["答案",job.mobile?"匯出":"匯出 PDF","刷本章"]);
     assert.equal(new Set(controls.map(([,y])=>y)).size,1);
     assert.doesNotMatch(result.before.link,/legacy|reveal|focus/);
   }
   if(name==="flag"){
     await tap(q('[data-chapter-heading] [aria-label="建議改進"]'));
     await until("document.querySelector('dialog[open]')?.innerText.includes('登入')");
     result.flag=await js("document.querySelector('dialog[open]').innerText.slice(0,100)");
   }
   if(name==="change"){
     await tap(q('[data-sitting-filter-bar] label'));
     await until("location.search.includes('xchap=1')");
     await sleep(650);
     await js(`(()=>{const s=document.querySelector('[aria-label="從哪一次"]');s.value='110-1';s.dispatchEvent(new Event('change',{bubbles:true}))})()`);
     await until("location.search.includes('from=110-1')");
     await sleep(650);
     result.changed=await state();
     for(const href of [result.changed.link,...result.changed.actions.map(a=>a[1])]){
       assert.match(href,/xchap=1/);assert.match(href,/from=110-1/);
     }
     await tap(q('#reader-toc-slot button'));
     await tap(q('dialog button[aria-controls]'));
     const next=q('dialog a[href^="/chapters/391"]');
     result.next=await js(next+".getAttribute('href')");
     await tap(next);
     await until("location.pathname==='/chapters/391' && document.querySelector('h1')?.innerText.includes('Ch07')");
     await sleep(750);
   }
   if(name==="tools"){
     await tap(q('[data-chapter-heading] [aria-label^="本章筆記"]'));
     await until("document.querySelector('dialog[open]')?.innerText.includes('登入')");
     result.note=await js("document.querySelector('dialog[open]').innerText.slice(0,100)");
   }
   if(name==="practice"){
     await tap(q("[data-practice]"));
     await until(q('[aria-label="考題顯示方式"]'));
     await tap(q('[aria-label="考題顯示方式"] button:nth-child(2)'));
     await js("document.querySelector('[data-practice]').scrollIntoView({block:'start'});scrollBy(0,-100)");
     await sleep(350);
   }
   if(name==="source"){
     await until(q('[data-mobile-top-bar] a[href*="questions"]'));
     await tap(q("[data-mobile-top-bar] a"));
     await until(q("#cr-390-section-t-6006-questions"));
     await sleep(550);
     result.sourceTop=await js("document.querySelector('#cr-390-section-t-6006-questions').getBoundingClientRect().top");
   }
   if(name.startsWith("quiz-")||name==="range"){
     const ready=name!=="quiz-"+closed.id;
     await tap(q('[data-chapter-heading] a[href^="/chapters/"],[aria-label=章節檢視] a'));
     await until(q(ready?"[data-chapter-reading]":"[data-chapter-map]"));
     await sleep(650);
     result.switch=await state();
     assert.equal(result.switch.mode,ready?"reader":"map");
     if(ready)assert.doesNotMatch(result.switch.url,/legacy|reveal|focus/);
     if(name==="range"){
       for (const href of [result.switch.url,...result.switch.actions.map(a=>a[1])]) {
         const params=new URL(href,"http://localhost").searchParams;
         assert.deepEqual(["from","to","xchap"].map(k=>params.get(k)),["110-1","115-1","1"]);
       }
     }else{
       await js("history.back()");
       await until(q('[data-chapter-heading] a[href^="/chapters/"],[aria-label=章節檢視] a'));
       await sleep(600);
     }
   }
 }
 result.final=await state();
 console.error(name,result.final.mode,result.final.url);
 assert.ok(result.final.overflow<=0);
 return result;
});
