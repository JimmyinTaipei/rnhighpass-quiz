import { launch } from "../../../scripts/ui-audit/driver.mjs";
const base=process.argv[2]||"https://quiz.rnhighpass.com"; const b=await launch();
const kinds={
 "小節的讀本章":`a.innerText.includes('讀本章：')`,
 "其他章節":`/^\\/chapters\\//.test(a.getAttribute('href'))&&a.closest('[data-chain-id]')`,
 "相關知識頁":`/^\\/k\\//.test(a.getAttribute('href'))&&a.closest('[data-chain-id]')`,
 "頁首讀本章":`a.innerText.trim()==='讀本章'`,
};
const jobs=[];
for(const size of ["desktop","mobile"])for(const hash of ["","#topic-7300"])for(const k of Object.keys(kinds))for(const how of ["瀏覽器","網站鍵"])jobs.push({size,hash,k,how});
for(const size of ["desktop","mobile"])jobs.push({size,hash:"",k:"小節的讀本章",how:"瀏覽器",toc:true});
const out=[];
async function run({size,hash,k,how,toc}){
 const tag=[size,hash||"無#",k,how,toc?"到本章後又點目錄":""].join("｜");const p=await b.newPage(base,{size});
 const L=`[...document.querySelectorAll('main a[href]')].filter(a=>a.getClientRects().length&&(${kinds[k]}))`;
 try{
  await p.goto("/chapters/390?view=quiz"+hash);
  await p.js(`document.querySelectorAll('details[data-topic]').forEach(d=>d.open=true)`);await p.settle();
  // 在頁面中段的一題選答案，讓詳解展開
  await p.js(`(()=>{const c=[...document.querySelectorAll('[data-chain-id]')].filter(n=>n.getClientRects().length);window.__c=c[Math.floor(c.length/2)];__c.scrollIntoView({block:'start',behavior:'instant'})})()`);await p.sleep(600);
  const info=await p.js(`(()=>{const x=[...__c.querySelectorAll('button')];const o=x.find(n=>/^\\(?A/.test(__ui.text(n)))||x[0];o.click();return __ui.text(o).slice(0,20)})()`);
  await p.sleep(900);
  if(k==="其他章節"||k==="相關知識頁"){for(let i=0;i<12&&!(await p.js(L+".length"));i++){await p.js(`(()=>{const c=[...document.querySelectorAll('[data-chain-id]')].filter(n=>n.getClientRects().length);const q=c[${i}+3];const x=[...q.querySelectorAll('button')];(x.find(n=>/^\\(?A/.test(__ui.text(n)))||x[0]).click()})()`);await p.sleep(300)}}
  const n=await p.js(L+".length");if(!n){out.push("－ "+tag+" 找不到連結");return}
  await p.js(`(()=>{const l=${L};window.__a=l[Math.floor(l.length/2)];__a.scrollIntoView({block:'center',behavior:'instant'})})()`);await p.sleep(800);
  const snap=i=>`(()=>{const l=${L};const a=l[${i}];const r=a?.getBoundingClientRect();return{url:location.pathname.slice(0,30)+location.search+location.hash,y:Math.round(scrollY),top:r?Math.round(r.top):null,open:document.querySelectorAll('details[data-topic][open]').length,ans:[...document.querySelectorAll('[data-chain-id]')].filter(n=>/收合|正確答案|【答案】|詳解】/.test(n.innerText)&&!/看這一題的答案與詳解/.test(n.innerText)).length,H:document.documentElement.scrollHeight}})()`;
  const idx=await p.js(`${L}.indexOf(__a)`);const A=await p.js(snap(idx));const from=await p.js("location.href");
  await p.clickJs("__a",k);await p.until(`location.href!==${JSON.stringify(from)}`,"換頁");await p.ready();await p.sleep(1000);
  const mid=await p.js("location.pathname+location.search+location.hash");
  if(toc){await p.js(`(()=>{const l=[...document.querySelectorAll('a[href*="#cr-390"]')];l[3]?.click()})()`);await p.sleep(800);}
  let key="";
  if(how==="瀏覽器"){await p.back();if(toc&&!(await p.js("location.search")).includes("view=quiz"))await p.back();}
  else{key=await p.js(`(()=>{const a=[...document.querySelectorAll('a,button')].filter(n=>n.getClientRects().length&&/返回|回到/.test(__ui.text(n)));window.__bk=a[0];return a[0]?__ui.text(a[0]):''})()`);if(!key){out.push("－ "+tag+" 沒有返回鍵 "+mid);return}await p.clickJs("window.__bk",key);}
  await p.until("location.search.includes('view=quiz')","回考題",6000).catch(()=>{});await p.sleep(1800);
  const Z=await p.js(snap(idx));
  out.push([(Z.top!=null&&Math.abs(Z.top-A.top)<60&&A.open===Z.open&&A.ans===Z.ans)?"✓":"✗",tag,"n="+n,info,key,"\n  前",JSON.stringify(A),"\n  中",mid,"\n  後",JSON.stringify(Z)].join(" "));
 }catch(e){out.push("✗ERR "+tag+" "+e.message)}finally{await p.close()}
}
await Promise.all([1,2,3,4].map(async()=>{for(let j;(j=jobs.shift());)await run(j)}));
console.log(out.sort().join("\n"));await b.close();
