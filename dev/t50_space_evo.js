// 宇宙怪獸 9 隻進化：測試網址送 5 隻 → 夥伴畫面按進化 → 圖片、數值、數量正確；重新整理後保留、不重複送
const {chromium}=require('playwright');const SH='/tmp/claude-0/s/441944472482/scratchpad/shots/';
const I=['star_baby','nebula_owl','bubble_fish','clock_beast','origami_bird','lantern_beast','dice_beast','umbrella_beast','peacock_beast'];let pass=0,fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);c?pass++:fail++};
(async()=>{const b=await chromium.launch();const p=await(await b.newContext({viewport:{width:1600,height:900}})).newPage();const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('response',r=>{if(r.status()>=400)bad.push(r.url())});
await p.addInitScript(()=>{localStorage['bpmf-preview-dino-gift']=localStorage['bpmf-preview-dino-gift2']='1'});const load=async()=>{await p.goto('http://localhost:8766/preview-all/index.html');await p.waitForSelector('#s9-enter',{timeout:60000,state:'attached'});await p.waitForTimeout(2000);};await load();
ok(await p.evaluate(I=>I.every(i=>__braveApi.get().mons[i]!=null&&BraveEvolve.can(i)),I),'9 種各 5 隻、都可進化');
await p.evaluate(()=>BraveMole.open());await p.waitForTimeout(400);await p.click('#s9-map .s5-dock-btn[data-label="夥伴"]');await p.waitForTimeout(1200);
ok(await p.evaluate(()=>[...document.querySelectorAll('.s4-evo-btn')].filter(x=>/^進化/.test(x.textContent)).length)===9,'夥伴畫面有 9 個進化按鈕');
await p.locator('.s4-evo-btn',{hasText:/^進化/}).first().click();await p.waitForTimeout(1500);await p.screenshot({path:SH+'evo_a.png'});await p.waitForTimeout(3000);await p.screenshot({path:SH+'evo_b.png'});
const n1=await p.evaluate(I=>I.filter(i=>!BraveEvolve.can(i)),I);ok(n1.length===1,'按按鈕進化成功 '+n1);
await load();for(const i of I.filter(i=>!n1.includes(i))){await p.evaluate(i=>BraveEvolve.go(i),i);await p.waitForTimeout(150);}
await p.waitForTimeout(800);await load();
const r=await p.evaluate(async I=>{const o=[];for(const i of I){const a=__braveApi.kt[i],e=__braveApi.kt[i+'_evo'];const im=new Image();im.src='stage9/mon/'+i+'_evo.webp';await im.decode();o.push({i,n:e.n,hp:e.hp,atk:e.atk,ok:e.hp>a.hp&&e.atk>a.atk&&e.t===a.t&&__braveApi.get().mons[i+'_evo']!=null&&!BraveEvolve.can(i)&&BraveEvolve.have(i+'_evo')===3&&BraveEvolve.can(i+'_evo')});}return o;},I);
r.forEach(x=>ok(x.ok,`${x.i} → ${x.n} HP${x.hp} 攻${x.atk}`));
await p.evaluate(()=>BraveMole.open());await p.waitForTimeout(400);await p.click('#s9-map .s5-dock-btn[data-label="夥伴"]');await p.waitForTimeout(1200);
ok(await p.evaluate(()=>[...document.querySelectorAll('.sheet img, [data-screen] img')].filter(x=>/_evo\.webp/.test(x.src)&&/stage9/.test(x.src)&&x.naturalWidth>0).length)>=9,'夥伴畫面 9 張進化圖都有載入');
ok(await p.evaluate(()=>[...document.querySelectorAll('.s4-evo-btn')].filter(x=>/^第二次進化/.test(x.textContent)).length)>=9,'9 個第二次進化按鈕');
await p.locator('.s4-evo-btn',{hasText:/^第二次進化/}).first().click();await p.waitForTimeout(4500);await p.screenshot({path:SH+'evo_d.png'});
const n2=await p.evaluate(I=>I.filter(i=>__braveApi.get().mons[i+'_evo2']!=null),I);ok(n2.length===1,'按按鈕第二次進化成功 '+n2);
await load();for(const i of I.filter(i=>!n2.includes(i))){await p.evaluate(i=>BraveEvolve.go(i+'_evo'),i);await p.waitForTimeout(150);}await p.waitForTimeout(800);await load();
(await p.evaluate(async I=>{const o=[];for(const i of I){const a=__braveApi.kt[i+'_evo'],e=__braveApi.kt[i+'_evo2'];const im=new Image();im.src='stage9/mon/'+i+'_evo2.webp';await im.decode();o.push({i,n:e.n,hp:e.hp,atk:e.atk,ok:e.hp>a.hp&&e.atk>a.atk&&__braveApi.get().mons[i+'_evo2']!=null&&BraveEvolve.have(i+'_evo')===1&&!BraveEvolve.can(i+'_evo')&&BraveEvolve.next(i+'_evo2')===null});}return o;},I)).forEach(x=>ok(x.ok,`${x.i} 第二次 → ${x.n} HP${x.hp} 攻${x.atk}`));
await p.evaluate(()=>BraveMole.open());await p.waitForTimeout(400);await p.click('#s9-map .s5-dock-btn[data-label="夥伴"]');await p.waitForTimeout(1200);
await p.evaluate(()=>{const x=[...document.querySelectorAll('img')].find(x=>/stage9.*_evo2\.webp/.test(x.src));x&&x.scrollIntoView();});await p.waitForTimeout(400);await p.screenshot({path:SH+'evo_c.png'});
ok(!bad.length,'無錯誤缺檔 '+bad);console.log(pass+' pass, '+fail+' fail');await b.close();})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
