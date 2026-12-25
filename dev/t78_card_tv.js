// 字卡（LG 電視變黑）：開著時後面不畫、圖先縮小、沒有圓角遮罩；關掉後遊戲正常。t78 [網址]
const {chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8766/integrated/index.html';let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const c=await b.newContext({viewport:{width:1920,height:1080}}),p=await c.newPage();p.on('pageerror',e=>ok(false,e.message));
await p.addInitScript(()=>{localStorage['bpmf-hero-v2']=JSON.stringify({v:2,hero:'girl',lead:'fox',mons:{fox:120},seen:{fox:1},gold:77,balls:6,food:9,correct:5,wins:7,crown:false,done:{},coach:true,zoneWins:{},items:{},bossDefeated:{},zone:'dawn',x:.4,y:.58,areas:{}});localStorage['bpmf-world-v1']=JSON.stringify({v:1,unlocked:['world1','sky'],current:'sky'});for(const k of ['stage5','sky2','sky3'])localStorage['bpmf-'+k+'-v1']=JSON.stringify({v:1,cleared:{1:true,2:true,3:true,4:true,5:true,6:true,7:true}})});
await p.goto(U);await p.waitForFunction(()=>window.BraveSky4&&window.BraveWordCard&&window.__braveApi&&__braveApi.get(),null,{timeout:60000});await p.waitForTimeout(1000);
const vis=q=>p.evaluate(q=>{const e=document.querySelector(q);return !!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility==='visible'},q);
await p.evaluate(()=>BraveSky4.open());await p.waitForTimeout(700);await p.evaluate(()=>document.querySelector('#s8-nodes button').click());await p.waitForTimeout(1500);
ok(await vis('#wc-card')&&!await vis('#s8-map'),'字卡出現，後面的地圖沒有在畫');
const im=await p.evaluate(()=>[...document.querySelectorAll('#wc-scene img')].map(i=>[i.naturalWidth,i.naturalHeight,i.src.slice(0,14)]));ok(im.length>0&&im.every(x=>Math.max(x[0],x[1])<=400&&x[2]==='data:image/png'),'圖都先縮小解開 '+JSON.stringify(im));
ok(await p.evaluate(()=>{const s=getComputedStyle(document.getElementById('wc-scene')),k=getComputedStyle(document.getElementById('wc-card'));return s.borderTopLeftRadius==='0px'&&s.overflowX==='hidden'&&k.overflowX==='visible'}),'動畫區是直角裁切，不需要遮罩');
await p.waitForFunction(()=>document.getElementById('wc-root').classList.contains('wc-go-ready'),null,{timeout:26000});await p.evaluate(()=>document.getElementById('wc-go').click());await p.waitForTimeout(1500);
ok(!await vis('#wc-card')&&!await p.evaluate(()=>document.documentElement.classList.contains('wc-on')),'按 Go：字卡關閉');ok(await vis('#dn-play')||await vis('#dn-how'),'第四層火山關開始，畫面正常顯示');
await b.close();console.log(f?'有失敗':'全過')})();
