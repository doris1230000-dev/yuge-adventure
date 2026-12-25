// 第二次進化：擁有 2 隻第一次進化的怪獸 → 夥伴畫面「第二次進化」→ 變成 _evo2
const { chromium } = require('playwright');
const SP='/tmp/claude-0/s/441944472482/scratchpad/shots/';
let pass=0,fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);c?pass++:fail++};
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1600,height:900}}); const errs=[],miss=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('response',r=>{if(r.status()>=400)miss.push(r.url())});
  await p.goto('http://localhost:8766/preview-all/index.html'); await p.waitForTimeout(800); await p.evaluate(()=>localStorage.clear()); await p.reload(); await p.waitForTimeout(6000);
  const IDS=await p.evaluate(()=>BraveEvolve.bases);
  const kt=await p.evaluate(()=>__braveApi.kt);
  ok(IDS.length===52&&IDS.every(i=>kt[i+'_evo2']&&kt[i+'_evo2'].hp>kt[i+'_evo'].hp&&kt[i+'_evo2'].atk>kt[i+'_evo'].atk&&kt[i+'_evo2'].s.length===2&&kt[i+'_evo2'].n&&kt[i+'_evo2'].t===kt[i].t),'52 隻第二次進化資料齊全：屬性相同、數值比第一次進化高');
  ok(new Set(IDS.map(i=>kt[i+'_evo2'].n)).size===52,'52 個名字都不重複');
  const imgs=await p.evaluate(async ids=>{const r=[];for(const i of ids){const u=__braveApi.img('/game/'+i+'_evo2.png');const res=await fetch(u);r.push(res.ok&&/webp/.test(u));}return r;},IDS);
  ok(imgs.every(Boolean),'40 張第二次進化圖都能載入（WebP）');
  ok(await p.evaluate(ids=>ids.every(i=>BraveEvolve.next(i)===i+'_evo'&&BraveEvolve.next(i+'_evo')===i+'_evo2'&&!BraveEvolve.next(i+'_evo2')),IDS),'進化路線：基本型 → 第一次進化 → 第二次進化（第二次進化後不再進化）');
  // 從頭走一次：收服 10 隻狐狸 → 進化兩次 → 2 隻九尾狐 → 第二次進化
  await p.evaluate(()=>{BraveSky.close(); const s=__braveApi.get(); __braveApi.set(Object.assign({},s,{lead:'fox',mons:{fox:80},seen:Object.assign({},s.seen,{fox:1})})); localStorage.setItem('bpmf-catches-v1',JSON.stringify({v:1,seeded:true,counts:{fox:10}}));});
  ok(await p.evaluate(()=>BraveEvolve.go('fox')),'第 1 次：5 隻狐狸 → 九尾狐');
  await p.waitForTimeout(400); await p.evaluate(()=>document.querySelector('.s4-evo-ov')&&document.querySelector('.s4-evo-ov').click());
  ok(await p.evaluate(()=>!BraveEvolve.can('fox_evo')),'只有 1 隻九尾狐：還不能第二次進化');
  ok(await p.evaluate(()=>BraveEvolve.go('fox')),'第 2 次：再 5 隻狐狸 → 第 2 隻九尾狐');
  await p.waitForTimeout(400); await p.evaluate(()=>document.querySelector('.s4-evo-ov')&&document.querySelector('.s4-evo-ov').click());
  const c=await p.evaluate(()=>JSON.parse(localStorage.getItem('bpmf-catches-v1')).counts);
  ok(c.fox===0&&c.fox_evo===2,'數量正確：狐狸 0、九尾狐 2 '+JSON.stringify(c));
  await p.evaluate(()=>{ if(window.BraveSky2) BraveSky2.close(); document.documentElement.classList.remove('brave-overlay'); __braveApi.toMap(); }); await p.waitForTimeout(800);
  await p.evaluate(()=>document.querySelector('.dock-btn[aria-label="夥伴"]').click()); await p.waitForTimeout(900);
  const btn=await p.evaluate(()=>[...document.querySelectorAll('.s4-evo-btn')].map(x=>x.textContent));
  ok(btn.some(t=>/第二次進化/.test(t)),'夥伴畫面出現「第二次進化」按鈕 '+btn);
  await p.screenshot({path:SP+'evo2_team.png'});
  await p.evaluate(()=>[...document.querySelectorAll('.s4-evo-btn')].find(x=>/第二次進化/.test(x.textContent)).click()); await p.waitForTimeout(3600); await p.screenshot({path:SP+'evo2_anim.png'});
  ok(await p.evaluate(()=>{const o=document.querySelector('.s4-evo-ov');return !!o&&/天焰九尾神狐/.test(o.textContent)}),'進化動畫顯示新名字「天焰九尾神狐」');
  await p.waitForTimeout(4500);
  const s=await p.evaluate(()=>({lead:__braveApi.get().lead,mons:__braveApi.get().mons,c:JSON.parse(localStorage.getItem('bpmf-catches-v1')).counts}));
  ok(s.lead==='fox_evo2'&&s.mons.fox_evo2===80&&s.mons.fox_evo==null&&s.c.fox_evo===0&&s.c.fox_evo2===1,'第二次進化成功：出戰夥伴換成新型態、經驗保留、2 隻九尾狐合成 1 隻 '+JSON.stringify(s));
  // 舊存檔：已經有 1 隻第一次進化（舊版數量只記 1）
  await p.evaluate(()=>{const s=__braveApi.get();__braveApi.set(Object.assign({},s,{mons:Object.assign({},s.mons,{turtle:10,turtle_evo:30})}));localStorage.setItem('bpmf-catches-v1',JSON.stringify({v:1,seeded:true,counts:{turtle:5,turtle_evo:1}}));});
  await p.evaluate(()=>BraveEvolve.go('turtle'));await p.waitForTimeout(300);await p.evaluate(()=>document.querySelector('.s4-evo-ov')&&document.querySelector('.s4-evo-ov').click());
  ok(await p.evaluate(()=>BraveEvolve.can('turtle_evo')),'舊存檔已有 1 隻第一次進化，再進化 1 隻就有 2 隻，可以第二次進化');
  ok(errs.length===0,'無錯誤 '+errs); ok(miss.length===0,'無缺檔 '+miss);
  console.log(`\n${pass} pass, ${fail} fail`); await b.close(); process.exit(fail?1:0);})();
