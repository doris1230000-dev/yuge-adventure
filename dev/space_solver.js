// 宇宙世界三種玩法的共用解題器：bad=true 時故意答錯
module.exports=async(p,bad)=>p.evaluate(bad=>{const S=BraveMole._state();if(!S||S.busy||S.over)return 0;const pd=(e,x,y,t)=>e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:x,clientY:y,pointerType:t||'mouse'}));
 if(S.mode==='mole'){const h=[...document.querySelectorAll('.s9-up')].find(h=>(h.dataset.key===S.w.key)!==bad);if(h){pd(h,0,0);return 1;}return 0;}
 if(S.mode==='ship'){const b=[...document.querySelectorAll('.s9-cargo:not(:disabled)')].filter(b=>b.classList.contains('s9-cargo')&&b.dataset.key&&(b.dataset.key===S.seq[S.at].key)!==bad)[0];if(b){b.click();return 1;}return 0;}
 if(S.mode==='hop'){const b=S.rows[S.at].find(b=>(b._k===S.w.key)!==bad);if(b){b.click();return 1;}return 0;}
 if(S.mode==='spell'){const n=S.w.key.toUpperCase().charAt(S.idx),b=S.blocks.find(b=>(b.ch===n)!==bad);if(b){pd(b.el,0,0);return 1;}return 0;}
},!!bad);
