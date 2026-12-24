'use strict';
/* 手把、電視遙控器、鍵盤選單操作 */
let padOn=false;const padV={x:0,y:0},padWas={};let sel=null,selKey='',navT=0,navDir='',stickR=0;
const navRoot=()=>!$('title').hidden?$('title'):!$('shade').hidden?$('panel'):null;
const btns=r=>[...r.querySelectorAll('button:not(:disabled)')].filter(b=>b.offsetParent!==null);
function setSel(b){if(sel)sel.classList.remove('sel');sel=b||null;if(!sel)return;selKey=sel.dataset.a||sel.id;sel.classList.add('sel');sel.focus({preventScroll:true});sel.scrollIntoView({block:'nearest'})}
/* 視窗重畫後，把選取框放回同一顆按鈕 */
let navOn=false,selPos=null,rootWas='';
function keepSel(){
  const r=navRoot();if(!r||!navOn){if(sel)setSel(null);rootWas='';return}
  const title=r.id+(r.querySelector('header b')||{}).textContent;
  if(sel&&r.contains(sel)&&!sel.disabled&&title===rootWas){const q=sel.getBoundingClientRect();selPos={x:q.x+q.width/2,y:q.y+q.height/2};return}
  const L=btns(r);if(!L.length){sel=null;return}
  let b=title===rootWas?L.find(b=>(b.dataset.a||b.id)===selKey):null;
  if(!b&&title===rootWas&&selPos){const d=b=>{const q=b.getBoundingClientRect();return Math.hypot(q.x+q.width/2-selPos.x,q.y+q.height/2-selPos.y)};b=L.sort((a,c)=>d(a)-d(c))[0]}
  rootWas=title;setSel(b||L.find(b=>b.classList.contains('go'))||L.find(b=>b.dataset.a!=='close')||L[0]);
}
function nav(d){
  const r=navRoot();if(!r)return;navOn=true;keepSel();if(!sel)return;
  const a=sel.getBoundingClientRect(),ax=a.x+a.width/2,ay=a.y+a.height/2;let best=null,bd=1e9;
  for(const b of btns(r)){if(b===sel)continue;const q=b.getBoundingClientRect(),dx=q.x+q.width/2-ax,dy=q.y+q.height/2-ay;
    const [f,s]=d==='up'?[-dy,dx]:d==='down'?[dy,dx]:d==='left'?[-dx,dy]:[dx,dy];if(f<6||(d==='left'||d==='right')&&Math.abs(s)>a.height)continue;
    const v=f+Math.abs(s)*(d==='up'||d==='down'?.35:3);if(v<bd){bd=v;best=b}}
  if(best)setSel(best);else if(r.id==='panel')$('panel').querySelector('.body').scrollTop+=d==='down'?90:d==='up'?-90:0;
}
/* A 鍵：旁邊有 NPC 就對話，否則攻擊最近的敵人 */
function action(){
  if(!started||S.hp<=0)return;const n=NPCS.find(n=>dist(n,P)<135);if(n){P.path=[];P.target=null;return n.open()}
  if(P.target&&!P.target.dead)return;const m=mons.filter(m=>!m.dead&&dist(m,P)<8*T).sort((a,b)=>dist(a,P)-dist(b,P))[0];
  if(m){P.target=m;P.go=null;P.path=[]}
}
function nextTarget(s){const L=mons.filter(m=>!m.dead&&dist(m,P)<8*T).sort((a,b)=>a.x-b.x);if(!L.length)return;const i=L.indexOf(P.target);P.target=L[(i+s+L.length)%L.length]}
function usePad(){if(padOn)return;padOn=true;navOn=true;document.body.classList.add('pad');setBig()}
function pollPad(dt){
  let p=null;try{for(const q of navigator.getGamepads?navigator.getGamepads():[])if(q&&q.connected&&(!p||q.buttons.some(b=>b.pressed)))p=q}catch(e){}
  keepSel();padV.x=padV.y=0;if(!p)return;
  const down=i=>!!(p.buttons[i]&&(p.buttons[i].pressed||p.buttons[i].value>.5)),hit=i=>down(i)&&!padWas[i];
  let x=p.axes[0]||0,y=p.axes[1]||0;const l=Math.hypot(x,y);if(l<.28)x=y=0;if(down(14))x=-1;if(down(15))x=1;if(down(12))y=-1;if(down(13))y=1;
  if(x||y||p.buttons.some((b,i)=>down(i))){usePad();if(ac&&ac.state==='suspended')ac.resume().catch(()=>{})}
  if(navRoot()){
    const d=Math.abs(x)>Math.abs(y)?(x<-.5?'left':x>.5?'right':''):y<-.5?'up':y>.5?'down':'';navT-=dt;
    if(d&&(d!==navDir||navT<=0)){nav(d);navT=d!==navDir?.38:.12}navDir=d;
    if(hit(0)){keepSel();if(sel)sel.click()}else if((hit(1)||hit(9)||hit(8))&&!$('shade').hidden&&!locked)closePanel();
  }else if(started){
    padV.x=x;padV.y=y;navDir='';
    if(hit(0)||down(0)&&!x&&!y&&!P.target&&!NPCS.some(n=>dist(n,P)<150))action();
    if(hit(1))drink('potion');if(hit(6))drink('mana');[2,3,5,4,7].forEach((b,i)=>{if(hit(b))cast(i)});
    const r=p.axes[2]||0;if(Math.abs(r)>.6){if(!stickR)nextTarget(r>0?1:-1);stickR=1}else stickR=0;
    if(hit(9))menu();else if(hit(8))bag();
  }
  p.buttons.forEach((b,i)=>{padWas[i]=down(i)});
}
addEventListener('keydown',e=>{
  const d={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[e.key];
  if(navRoot()){if(d){e.preventDefault();nav(d)}else if(e.key==='Enter'&&!navOn){navOn=true;keepSel()}else if(/^(GoBack|BrowserBack)$/.test(e.key)&&!locked&&!$('shade').hidden){e.preventDefault();closePanel()}return}
  if(!started||e.repeat&&P.target)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();navOn=true;action()}else if(e.key.toLowerCase()==='m')menu();
});
addEventListener('pointerdown',()=>{navOn=false;if(padOn){padOn=false;document.body.classList.remove('pad');setBig()}},true);
addEventListener('gamepadconnected',()=>{usePad();if(started)banner('手把已連接')});
