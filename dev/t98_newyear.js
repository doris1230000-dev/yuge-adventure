// 新年禮物。用法：node t98_newyear.js [網址]（不要載入 nogreet.js）
const {chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8766/integrated/index.html',O=process.env.SHOTS;let f=0;const T=(n,c,x='')=>{console.log(c?'PASS':'FAIL',n,x);if(!c)f++};
const HERO={v:2,hero:'boy',lead:'fox',mons:{fox:300},seen:{fox:1},gold:5,balls:9,food:5,correct:5,wins:7,crown:false,done:{a:1},coach:true,zoneWins:{},items:{},bossDefeated:{dawn:true},zone:'dawn',x:.4,y:.58,areas:{}};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
async function page(date,hero,vp={width:1280,height:720}){const p=await b.newPage({viewport:vp});p.bad=[];p.snd=[];p.on('pageerror',e=>p.bad.push(e.message));p.on('response',r=>{if(r.status()>399&&!/favicon/.test(r.url()))p.bad.push(r.url());if(/newyear\/.*mp3/.test(r.url()))p.snd.push(r.url())});await p.clock.install({time:new Date(date)});await p.clock.resume();
await p.addInitScript(h=>{if(h&&!localStorage['bpmf-hero-v2'])localStorage['bpmf-hero-v2']=JSON.stringify(h)},hero);await p.goto(U);await p.waitForFunction(()=>window.BraveNewYear&&window.__braveApi&&window.BraveMars,null,{timeout:45000});return p}
const shot=(p,n)=>O&&p.screenshot({path:O+'/ny_'+n+'.png'});
const fit=p=>p.evaluate(()=>{const r=document.querySelector('.ny-card').getBoundingClientRect();return r.top>=0&&r.left>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1&&document.querySelector('.ny-card').scrollHeight<=document.querySelector('.ny-card').clientHeight+1});
async function full(name,vp,keys){const p=await page('2027-01-01T10:00:00',HERO,vp);await p.waitForSelector('#ny .ny-btn',{timeout:8000});let ok=await fit(p);await shot(p,name+'1');const go=s=>keys?p.keyboard.press('Enter'):p.click(s);await p.waitForTimeout(450);await go('.ny-btn');
await p.waitForSelector('.ny-gift');await p.waitForTimeout(500);ok=ok&&await fit(p);await shot(p,name+'2');if(keys)await p.keyboard.press('ArrowRight');await go('.ny-gift');await p.waitForTimeout(60);
const v=await p.evaluate(()=>({h:JSON.parse(localStorage['bpmf-hero-v2']),r:JSON.parse(localStorage['bpmf-newyear-v1'])[2027]}));
await p.waitForSelector('.ny-coin');await p.waitForTimeout(600);await shot(p,name+'3');await p.waitForTimeout(1800);ok=ok&&await fit(p);const g=await p.textContent('.ny-coin b');await go('.ny-btn');await p.waitForSelector('.ny-dark');await p.waitForTimeout(500);ok=ok&&await fit(p);await shot(p,name+'4');
await p.waitForSelector('.ny-btn',{timeout:9000});await p.waitForTimeout(600);ok=ok&&await fit(p);await shot(p,name+'5');const nm=await p.textContent('.ny-name');await go('.ny-btn');await p.waitForTimeout(900);
const a=await p.evaluate(()=>({open:BraveNewYear.isOpen(),scr:__braveApi.screen(),h:JSON.parse(localStorage['bpmf-hero-v2']),n:__braveApi.kt[JSON.parse(localStorage['bpmf-newyear-v1'])[2027].mon].n}));
T(name+'：畫面都放得下',ok);T(name+'：選好就馬上存（金幣 100～500、夥伴 1 隻）',v.r.gold>=100&&v.r.gold<=500&&v.h.gold===5+v.r.gold&&v.h.mons[v.r.mon]===0&&Object.keys(v.h.mons).length===2&&v.r.mon!=='fox',JSON.stringify(v.r));
T(name+'：畫面上的金幣、夥伴和存檔一樣',g==='+'+v.r.gold&&nm.includes(a.n),g+' '+nm);T(name+'：原本的存檔沒變',a.h.mons.fox===300&&a.h.food===5&&a.h.balls===9&&a.h.wins===7&&a.h.gold===v.h.gold&&JSON.stringify(a.h.bossDefeated)==='{"dawn":true}');
T(name+'：關掉後還在主畫面、有語音、沒有錯誤',!a.open&&a.scr==='title'&&p.snd.length>0&&!p.bad.length,p.bad.slice(0,2).join());
if(keys)return;await p.reload();await p.waitForFunction(()=>window.BraveNewYear&&window.BraveMars,null,{timeout:45000});await p.waitForTimeout(2500);T(name+'：同一天再打開不會重複送',!await p.evaluate(()=>BraveNewYear.isOpen()))}
async function no(n,d,h){const p=await page(d,h);await p.waitForTimeout(2500);T(n,!await p.evaluate(()=>BraveNewYear.isOpen()));
if(!h)return;await p.close()}
async function map(n){const p=await page('2027-01-01T10:00:00',HERO);if(await p.evaluate(()=>__braveApi.screen())!=='map')await p.evaluate(()=>{const f=()=>__braveApi.toMap();BraveNewYear.isOpen()?0:f()});await p.waitForSelector('#gr-skip,#ny',{timeout:9000});
if(await p.$('#gr-skip')){T(n+'：打招呼時不會疊在一起',!await p.$('#ny'));await p.click('#gr-skip')}await p.waitForSelector('#ny .ny-btn',{timeout:9000});const g0=await p.evaluate(()=>__braveApi.get().gold);await p.waitForTimeout(450);await p.click('.ny-btn');await p.click('.ny-gift');await p.waitForSelector('.ny-coin');await p.waitForTimeout(2200);await p.click('.ny-btn');await p.waitForSelector('.ny-dark');await p.waitForSelector('.ny-btn',{timeout:9000});await p.waitForTimeout(600);await shot(p,n);const w=await p.evaluate(()=>{const i=document.querySelector('.ny-mon img');return i.naturalWidth});await p.click('.ny-btn');await p.waitForTimeout(700);
const r=await p.evaluate(()=>({g:__braveApi.get().gold,d:JSON.parse(localStorage['bpmf-newyear-v1'])[2027],o:BraveNewYear.isOpen(),m:__braveApi.get().mons}));T(n+'：地圖上也領得到',r.g===g0+r.d.gold&&r.m[r.d.mon]!=null&&!r.o&&w>0&&!p.bad.length,JSON.stringify(r.d)+p.bad.slice(0,2));}
const G=process.argv[3];if(G==='map'){await map('地圖');console.log(f?f+' 項失敗':'全過');await b.close();process.exit(f?1:0)}
if(G!=='2'){await Promise.all([full('電腦',undefined),full('遙控器',{width:1920,height:1080},true)])}
if(G!=='1'){await Promise.all([full('手機直',{width:390,height:844}),full('手機橫',{width:740,height:340})]);
await Promise.all([no('1/2 不會跳出來','2027-01-02T00:05:00',HERO),no('12/31 不會跳出來','2026-12-31T23:50:00',HERO),no('還沒選主角先不跳','2027-01-01T10:00:00',null)])}
console.log(f?f+' 項失敗':'全過');await b.close();process.exit(f?1:0)})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
