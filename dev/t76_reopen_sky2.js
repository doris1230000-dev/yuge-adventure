// 天空之島第二層 3 個寶箱重新開啟一次；其他存檔一個字都不變。t76 [網址]
const {chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8766/integrated/index.html',O=(process.env.SHOTS||'/tmp')+'/';let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
(async()=>{const b=await chromium.launch();const p=await(await b.newContext({viewport:{width:1280,height:720}})).newPage();p.on('pageerror',e=>ok(false,e.message));
const seed={'bpmf-hero-v2':{v:2,hero:'girl',lead:'fox',mons:{fox:120},seen:{fox:1},gold:77,balls:6,food:9,correct:5,wins:7,crown:false,done:{},coach:true,zoneWins:{},items:{},bossDefeated:{dawn:true,creek:true,castle:true},zone:'frost',x:.5,y:.58,areas:{}},'bpmf-world-v1':{v:1,unlocked:['world1','sky'],current:'sky'},'bpmf-stage5-v1':{v:1,cleared:{1:true,2:true,3:true,4:true,5:true,6:true,7:true}},'bpmf-skychest-v1':{v:1,opened:{'1a':1,'2a':2,'3a':3,space2a:4,dino2a:5}},'bpmf-special-v1':{v:1,opened:{'sky1-a':{at:1},'sky2-a':{at:2},'sky2-b':{at:3},'space2-a':{at:4},'dino2-a':{at:5}},recent:['書本']}};
await p.addInitScript(s=>{if(!localStorage['bpmf-hero-v2'])for(const k in s)localStorage[k]=JSON.stringify(s[k])},seed);
const load=async()=>{await p.goto(U);await p.waitForFunction(()=>window.BraveSky2&&window.BraveBpmf&&window.__braveApi&&__braveApi.get(),null,{timeout:60000});await p.waitForTimeout(1000)};
const rd=()=>p.evaluate(()=>({c:JSON.parse(localStorage['bpmf-skychest-v1']),s:JSON.parse(localStorage['bpmf-special-v1']),g:__braveApi.get().gold,f:__braveApi.get().food}));
await load();let d=await rd();ok(Object.keys(d.c.opened).join()==='1a,3a,space2a,dino2a'&&Object.keys(d.s.opened).join()==='sky1-a,space2-a,dino2-a'&&d.s.recent[0]==='書本'&&d.g===77,'只有第二層 3 個變成沒開過 '+JSON.stringify(d));
await p.evaluate(()=>BraveSky2.open());await p.waitForTimeout(1500);const q=()=>p.evaluate(()=>[...document.querySelectorAll('#s6-nodes .sc-chest,#s6-nodes .bp-mapbox')].map(e=>e.getAttribute('aria-label')));
let l=await q();ok(l.length===3&&!l.some(x=>/空/.test(x)),'第二層地圖 3 個寶箱都能開 '+l);await p.screenshot({path:O+'sky2chest.png'});
await p.evaluate(()=>document.querySelector('[data-chest="2a"]').click());await p.waitForTimeout(1200);d=await rd();ok(d.g===127&&d.f===10,'金幣寶箱拿到 50 金幣＋1 食物 '+d.g);
await load();d=await rd();ok(d.c.opened['2a'],'重新整理後：開過的保持開過，不會無限重開');await b.close();console.log(f?'有失敗':'全過')})();
