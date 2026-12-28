// 自動玩一題（瀏覽器內執行）
module.exports=()=>new Promise(res=>{const S=BraveDino._state(),h=S.foeHp,t0=Date.now(),A=()=>document.getElementById('dn-act');let last=0;
(function f(){const now=Date.now();if(BraveDino._state()!==S||S.over||S.foeHp!==h||now-t0>40000)return res([h-S.foeHp,now-t0]);requestAnimationFrame(f);if(S.busy||now-last<120)return;const m=S.mode,k=c=>{last=now;c()};
if(m==='stack'){if(!S.fall&&Math.abs(S.x-S.tx)<30)k(()=>A().click())}
else if(m==='cannon'){if(!S.full&&!S.hold)k(()=>[...document.querySelectorAll('#dn-balls button:not(:disabled)')].find(b=>b._k===S.ans).click());else if(S.full===1&&S.p>.85&&A())k(()=>A().click())}
else if(m==='dance'){if(S.items.some(o=>!o.hit&&Math.abs(o.x-250)<40))k(()=>A().click())}
else if(m==='raft'){const o=S.col.find(o=>o.k===S.w.label[S.at]);if(o&&o.l!==S.lane)k(()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:o.l>S.lane?'ArrowRight':'ArrowLeft',bubbles:true})))}
else if(m==='neck'){const b=[...document.querySelectorAll('.dn-pick')].find(b=>b._k===S.ans);if(b)k(()=>b.click())}})()});
