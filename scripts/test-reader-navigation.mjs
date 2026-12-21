// node scripts/test-reader-navigation.mjs --base http://localhost:3500 --out docs/specs/reports
import assert from "node:assert/strict";
import { runShots } from "./shot.mjs";

const viewer = `const original=window.fetch;
window.fetch=(url,init)=>{
  if(String(url)==='/api/me')return Promise.resolve(Response.json({loggedIn:true,authStatus:"authenticated",userId:"local-reader",displayName:"本地測試"}));
  if((init?.method||url?.method||'GET')!=='GET')return Promise.resolve(Response.json({}));
  return original(url,init)
}`;
const cases = [];
function add(name, url, width = 390, theme = "light", mock = false) {
  cases.push({name:"astra-94a-"+name,url,width,theme,mobile:width<500,height:width<500?844:900,
    wait:850,clearLs:true,evalOnLoad:mock?viewer:null});
}
add("knowledge","/learn/nursing-process");
add("reader","/chapters/390");
add("quiz","/chapters/390?view=quiz");
add("map","/chapters/441?view=map&legacy=1");
add("drawer","/learn/infection-control",390,"dark",true);
add("chapters","/chapters/403",390,"light",true);
add("wide","/learn/infection-control",1440);
add("desktop","/chapters/465",1440,"dark");
add("anchor","/chapters/390#cr-390-section-t-7302",1440);
for (const state of ["open","closed","narrow"]) add(state,"/chapters/390",1024);
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
await runShots(process.argv.slice(2), cases.filter(j=>new RegExp(process.env.READER_CASES??".").test(j.name)), async ({evalJs:js,send}, job)=>{
  const name=job.name.slice(10);
  const until=async expr=>{
    for(let i=0;i<120;i++){if(await js("Boolean("+expr+")"))return; await wait(100)}
    throw Error(job.name+" timeout "+expr+" "+await js("document.body.innerText.slice(0,220)"));
  };
  const top='#reader-toc-slot button';
  const q=s=>'document.querySelector('+JSON.stringify(s)+')';
  const tap=async expr=>{
    const p=await js(`(()=>{const n=${expr};if(!n)return;const r=n.getBoundingClientRect();
      const x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,hit:n.contains(document.elementFromPoint(x,y)),height:r.height}})()`);
    assert.ok(p?.hit,job.name+" "+expr+JSON.stringify(p));
    const {x,y}=p;
    await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
    await send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    await wait(380);
    return p.height;
  };
  const esc=async()=>{
    for(const type of ["keyDown","keyUp"])await send("Input.dispatchKeyEvent",{type,key:"Escape",code:"Escape",windowsVirtualKeyCode:27});
    await wait(400);
  };
  const metrics=()=>js(`(()=>{
    const el=document.getElementById(location.hash.slice(1));
    const h=(el?.hasAttribute('data-shared-heading')?el.parentElement:el)?.querySelector('[data-reader-heading]')??el;
    return {hash:location.hash,y:scrollY,top:h?.getBoundingClientRect().top,bar:document.querySelector('[data-mobile-top-bar]').getBoundingClientRect().bottom,
      active:document.querySelector('aside a[aria-current=location]')?.hash,focus:document.activeElement?.id||document.activeElement?.innerText?.slice(0,10),
      overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,flash:h?.hasAttribute('data-flash')}
  })()`);
  const out={};
  await until("document.querySelector('h1')");
  if(job.mobile) {
    await until(q(top));
    if(!job.evalOnLoad)await until("document.querySelector('[data-mobile-top-bar]').innerText.includes('登入')");
    out.bar=await js(`document.querySelector('[data-mobile-top-bar]').innerText`);
    assert.equal(await js(`[...document.querySelectorAll('button')].filter(b=>b.innerText.trim()==='目錄'&&b.offsetWidth).length`),1);
    assert.ok(await js("navigator.maxTouchPoints>0"));
    const open=async()=>{assert.ok(await tap(q(top))>=48);await until('document.querySelector("dialog[open]")')};
    const links='[...document.querySelectorAll(\'dialog[open] a[href^="#"]\')]';
    const pick=async i=>{
      await open();
      const expr=links+'.at('+i+')';
      const id=await js(expr+".hash.slice(1)"+(name==="map"?".replace('topic-','map-')":""));
      const lazy=await js("!document.getElementById("+JSON.stringify(id)+")");
      await js(expr+".scrollIntoView({block:'center'})");
      await wait(180);
      const height=await tap(expr);
      await until("document.getElementById("+JSON.stringify(id)+") && !document.querySelector('dialog[open]')");
      await wait(550);
      const m=await metrics();
      console.error(job.name,id,{...m,lazy,height});
      assert.ok(height>=48);
      assert.ok(m.top>=m.bar && m.top<844);
      assert.ok(Math.abs(m.top-m.bar-16)<2 || await js("scrollY+innerHeight>=document.documentElement.scrollHeight-1"));
      assert.equal(m.active,m.hash.replace('#map-','#topic-'));
      assert.ok(m.flash);
      return {...m,lazy,height};
    };
    if(["drawer","chapters"].includes(name)) {
      await open();
      out.search=await js(q('dialog a[href^="/search"]')+".getAttribute('href')");
      if(name==="chapters")await tap(q('dialog button[aria-controls]'));
    } else {
      out.before=await metrics();
      out.first=await pick(name==="map"?0:2);
      await js('scrollTo(0,(document.documentElement.scrollHeight-innerHeight)/2)');
      await wait(350);
      out.half=await metrics();
      await open();await esc();
      out.cancel=await metrics();
      assert.equal(out.half.y,out.cancel.y);
      assert.ok(await js("document.activeElement==="+q(top)));
      out.fromHalf=await pick(name==="map"?0:1);
      if(name!=="map"){
        await open();
        await tap(q('dialog [aria-label="全部收合"]'));
        await esc();
        out.fold=await metrics();
        out.last=await pick(-1);
        out.collapsed=await js("document.querySelectorAll('[data-cr-collapsed]').length");
        await open();
        await tap(q('dialog [aria-label="全部展開"]'));
        await esc();
        assert.equal(await js("document.querySelectorAll('[data-cr-collapsed],details[data-topic][id^=topic-]:not([open])').length"),0);
        out.again=await pick(2);
        if(name==="quiz"){
          const star=`[...document.querySelectorAll('[data-chain-id] [aria-label="收藏這一題"]')].find(n=>n.offsetWidth && n.getBoundingClientRect().top+scrollY>2000)`;
          await js(`(()=>{const n=${star};scrollBy(0,n.getBoundingClientRect().top-715)})()`);
          await wait(180);
          out.starHeight=await tap(star);
          await until("document.querySelector('dialog[open]')?.innerText.includes('登入後才能收藏')");
          await esc();
          await pick(2);
        }
      }
    }
  } else {
    if(name==="open")await js('document.querySelector("nav[aria-label=主選單] button").click()');
    if(name==="narrow")await js("document.querySelector('main').parentElement.parentElement.style.width='700px'");
    await wait(600);
    out.layout=await js(`[document.querySelector("main").parentElement.clientWidth,document.querySelector('aside a[href^="#"]')?.offsetWidth,document.querySelector("#site-floats button[aria-haspopup=dialog]")?.offsetWidth]`);
    if(name==="anchor"){await until("document.querySelector('#cr-390-section-t-6008 h2[data-flash]')");await wait(400)}
    if(name==="wide"||name==="desktop"){
      await js(`document.querySelectorAll('aside a[href^="#"]')[2].click()`);
      await wait(1000);
    }
  }
  out.final=await metrics();
  console.error(job.name,JSON.stringify(out));
  assert.equal(out.final.overflow,0);
  return out;
});
