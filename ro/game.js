'use strict';
/* 勇者大陸：單機 2D RPG。素材圖在 img/，切割座標在 atlas.js */
const T=64, W=64, H=48;                       // 每格 64 單位；地圖 64×48 格
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rnd=(a,b)=>a+Math.random()*(b-a), ri=(a,b)=>Math.floor(rnd(a,b+1));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let seed=20261224;                            // 地圖用固定亂數，每次長得一樣
const sr=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

/* ───────── 資料表 ───────── */
const ITEMS={
  potion:{n:'紅色藥水',d:'恢復 60 點 HP',buy:20},
  mana:{n:'藍色藥水',d:'恢復 30 點 SP',buy:30},
  jelly:{n:'史萊姆凝膠',d:'軟軟的素材',sell:5},
  fur:{n:'狼毛皮',d:'精煉武器的素材',sell:14},
  tusk:{n:'野豬牙',d:'精煉盾牌的素材',sell:26},
};
const MON={
  slime:{n:'史萊姆',lv:1,hp:36,atk:9,def:0,xp:12,z:[3,8],spd:70,aggro:0,cd:1.7,s:.44,h:62,left:1,die:4,drop:[['jelly',.7],['potion',.12]]},
  wolf:{n:'灰狼',lv:5,hp:130,atk:26,def:4,xp:42,z:[10,22],spd:150,aggro:4.2,cd:1.4,s:.5,h:82,die:4,drop:[['fur',.6],['potion',.2],['mana',.08]]},
  boar:{n:'野豬',lv:9,hp:280,atk:42,def:9,xp:95,z:[20,40],spd:125,aggro:0,cd:1.6,s:.5,h:88,die:3,drop:[['tusk',.6],['potion',.25],['mana',.15]]},
  king:{n:'野豬王',lv:15,hp:3200,atk:78,def:18,xp:1500,z:[600,900],spd:135,aggro:5,cd:1.5,s:1.1,h:190,die:3,boss:1,drop:[['tusk',1],['tusk',1],['tusk',1],['mana',1],['potion',1]]},
};
const SKILLS=[
  {id:'slash',n:'強力斬',lv:1,sp:6,cd:3,d:'對身邊的敵人造成 2 倍傷害'},
  {id:'heal',n:'治癒術',lv:2,sp:12,cd:8,d:'恢復 HP，智力越高越有效'},
  {id:'boots',n:'疾風步',lv:3,sp:8,cd:18,d:'8 秒內移動速度提高一半'},
  {id:'fire',n:'火球術',lv:5,sp:14,cd:5,d:'遠距離魔法攻擊'},
  {id:'shield',n:'守護之盾',lv:7,sp:15,cd:24,d:'10 秒內受到的傷害減半'},
];
const STATS=[['str','力量','攻擊力 +2'],['agi','敏捷','攻擊速度、閃避提高'],['vit','體質','HP +12、防禦 +1'],['int','智力','魔法 +3、SP +5'],['luk','幸運','爆擊率 +1%']];
const QUESTS=[
  {t:'kill',k:'slime',c:5,n:'打倒史萊姆',s:'城外的史萊姆越來越多了，幫我打倒 5 隻吧！從東邊的城門出去就看得到。',z:80,it:{potion:5},r:'80 金幣、紅色藥水 5 瓶'},
  {t:'item',k:'jelly',c:8,n:'收集史萊姆凝膠',s:'我想用凝膠做黏著劑，帶 8 個來，我就送你一把鐵劍。',z:50,gear:'sword',r:'50 金幣、鐵劍'},
  {t:'kill',k:'wolf',c:6,n:'打倒灰狼',s:'北邊森林的灰狼會主動攻擊旅人。帶好藥水，打倒 6 隻！',z:200,gear:'shield',r:'200 金幣、木盾'},
  {t:'kill',k:'boar',c:8,n:'打倒野豬',s:'南邊丘陵的野豬把田都踩壞了。打倒 8 隻，順便收集野豬牙來精煉盾牌。',z:500,it:{potion:10,mana:5},r:'500 金幣、紅藥水 10 瓶、藍藥水 5 瓶'},
  {t:'kill',k:'king',c:1,n:'討伐野豬王',s:'野豬王就在東南方的巢穴裡！建議 12 級以上，裝備也先精煉過再去。',z:3000,it:{potion:10},r:'3000 金幣、勇者稱號'},
];

/* ───────── 地圖 ───────── */
const idx=(x,y)=>y*W+x;
const dirt=new Uint8Array(W*H), block=new Uint8Array(W*H), water=new Uint8Array(W*H), plaza=new Uint8Array(W*H);
const inside=(x,y)=>x>=0&&y>=0&&x<W&&y<H;
const fill=(a,x0,y0,x1,y1,v=1)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(inside(x,y))a[idx(x,y)]=v};
const props=[];                               // {k,x,y(腳底),s}
const TOWN={x0:3,y0:15,x1:20,y1:32}, PLZ={x0:8,y0:20,x1:15,y1:27}, LAKE={x0:49,y0:18,x1:56,y1:25}, DEN={x0:52,y0:36,x1:60,y1:44};
const NPC={x:11.5*T,y:21.9*T,cx:11,cy:21,n:'商人 巴頓'};
const START={x:12*T,y:24.5*T};
const inR=(r,x,y,m=0)=>x>=r.x0-m&&x<=r.x1+m&&y>=r.y0-m&&y<=r.y1+m;
const put=(k,x,y,s=1,b=1)=>{props.push({k,x,y,s});if(b)block[idx(Math.floor(x/T),Math.floor((y-1)/T))]=1};

function buildMap(){
  // 道路
  const bend=(v,a)=>Math.round(Math.sin(v*.42+a)*1.1);
  const road=(x0,x1,y,a)=>{for(let x=x0;x<=x1;x++){const o=x<24?0:bend(x,a);fill(dirt,x,y+o,x,y+1+o)}}, lane=(y0,y1,x,a)=>{for(let y=y0;y<=y1;y++){const o=bend(y,a);fill(dirt,x+o,y,x+1+o,y)}};
  road(16,48,23,1); lane(7,41,38,2); road(24,57,6,0); road(24,56,41,3.4);
  for(let y=LAKE.y0-3;y<=LAKE.y1+3;y++)for(let x=LAKE.x0-3;x<=LAKE.x1+3;x++)if(inR(LAKE,x,y,1)||Math.hypot((x-52.5)/6.6,(y-21.5)/6.6)<1)fill(dirt,x,y,x,y);
   fill(dirt,DEN.x0+1,DEN.y0+1,DEN.x1-1,DEN.y1-1);
  fill(water,LAKE.x0,LAKE.y0,LAKE.x1,LAKE.y1); fill(block,LAKE.x0,LAKE.y0,LAKE.x1,LAKE.y1);
  fill(plaza,PLZ.x0,PLZ.y0,PLZ.x1,PLZ.y1);
  // 城牆（東側城門在 y=23,24）
  const {x0,y0,x1,y1}=TOWN, wall=(k,x,y,dx=0)=>{props.push({k,l:x*T+dx,x:x*T+T/2,y:(y+1)*T,s:1.04});block[idx(x,y)]=1};
  for(let x=x0+1;x<x1;x++){wall('wT'+x%2,x,y0);wall('wB'+x%2,x,y1)}
  for(let y=y0+1;y<y1;y++){wall('v'+y%2,x0,y); if(y!==23&&y!==24)wall(y===22?'post':'v'+y%2,x1,y,32)}
  wall('wTL',x0,y0);wall('wTR',x1,y0);wall('wBL',x0,y1);wall('wBR',x1,y1);
  // 城內佈置
  for(const [k,x,y,s] of [['tree0',5,18,1.7],['tree2',7,17.6,1.7],['tree0',17,18,1.7],['tree1',18.6,20,1.3],['tree0',5.2,30,1.7],['tree2',17.5,30.6,1.7],['tree1',8,31,1.3],
    ['pot0',8.5,20.9,1.1],['pot0',15.5,20.9,1.1],['pot1',8.5,27.8,1.1],['pot1',15.5,27.8,1.1],['bench',10.5,29.6,1],['bench',13.5,29.6,1],['bench',13.5,19,1],['bush0',19,26.8,1.1],['bush0',19,22,1.1],['fern',6,22,1],['fern',6,26,1]]) put(k,x*T,y*T,s);
  block[idx(NPC.cx,NPC.cy)]=1;
  // 野外
  const taken=(x,y)=>block[idx(x,y)]||dirt[idx(x,y)]||inR(TOWN,x,y,1);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const edge=x<2||y<2||x>W-3||y>H-3;
    if(inR(TOWN,x,y,1)&&!edge)continue;
    if(edge&&!inR(TOWN,x,y)){put(['tree0','tree2','tree0','tree1'][ri2(4)],(x+.5+(sr()-.5)*.3)*T,(y+.95)*T,1.55+sr()*.3);continue}
    if(taken(x,y))continue;
    const near=[[1,0],[-1,0],[0,1],[0,-1]].some(d=>dirt[idx(x+d[0],y+d[1])]);
    const r=sr(), forest=y<13, hill=y>33, px=(x+.5)*T, py=(y+.92)*T;
    if(!near&&r<(forest?.15:hill?.05:.035))put(sr()<.6?'tree0':'tree2',px,py,1.6+sr()*.3);
    else if(!near&&r<(forest?.18:hill?.1:.06))put('bush'+ri2(2),px,py,1.15);
    else if(r<(hill?.17:.075)&&hill)props.push({k:sr()<.5?'rock0':'rocks',x:px,y:py,s:.8,flat:1});
    else if(r<.24)props.push({k:['sprout','fern1','fern'][ri2(3)],x:px,y:py,s:.62+sr()*.2,flat:1});
  }
  // 巢穴圍籬（西側開口）
  for(let x=DEN.x0+1;x<DEN.x1;x++)if(!block[idx(x,DEN.y0)])put('f'+x%3,(x+.5)*T,(DEN.y0+.95)*T,1);
  // 與城鎮不相通的格子一律視為障礙，避免怪物生在裡面
  const seen=new Uint8Array(W*H), q=[idx(12,24)];seen[q[0]]=1;
  for(let i=0;i<q.length;i++){const x=q[i]%W,y=q[i]/W|0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=idx(x+a,y+b);if(inside(x+a,y+b)&&!seen[n]&&!block[n]){seen[n]=1;q.push(n)}}}
  for(let i=0;i<W*H;i++)if(!seen[i])block[i]=1;
  props.sort((a,b)=>a.y-b.y);
}
const ri2=n=>Math.floor(sr()*n);
const free=(x,y)=>inside(x,y)&&!block[idx(x,y)];
const R=15;                                   // 角色碰撞半徑
const freeAt=(x,y)=>free(Math.floor((x-R)/T),Math.floor((y-R)/T))&&free(Math.floor((x+R)/T),Math.floor((y-R)/T))&&free(Math.floor((x-R)/T),Math.floor((y+R)/T))&&free(Math.floor((x+R)/T),Math.floor((y+R)/T));
function clear(ax,ay,bx,by){const d=Math.hypot(bx-ax,by-ay),n=Math.ceil(d/14);for(let i=1;i<=n;i++)if(!freeAt(ax+(bx-ax)*i/n,ay+(by-ay)*i/n))return false;return true}

/* 尋路：直線可達就直走，否則 BFS；到不了就走到最接近的地方 */
const DIR=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const prev=new Int32Array(W*H);
function findPath(e,gx,gy){
  if(freeAt(gx,gy)&&clear(e.x,e.y,gx,gy))return[{x:gx,y:gy}];
  const tx=clamp(Math.floor(gx/T),0,W-1),ty=clamp(Math.floor(gy/T),0,H-1),s=idx(Math.floor(e.x/T),Math.floor(e.y/T)),goal=idx(tx,ty);
  prev.fill(-1);prev[s]=s;const q=[s];let best=s,bd=1e9;
  for(let i=0;i<q.length;i++){
    const c=q[i],x=c%W,y=c/W|0,d=(x-tx)**2+(y-ty)**2;
    if(d<bd){bd=d;best=c} if(c===goal)break;
    for(const [a,b] of DIR){const nx=x+a,ny=y+b;if(!free(nx,ny)||a&&b&&!(free(nx,y)&&free(x,ny)))continue;const n=idx(nx,ny);if(prev[n]<0){prev[n]=c;q.push(n)}}
  }
  const p=[];for(let c=best;c!==s;c=prev[c])p.push({x:(c%W+.5)*T,y:((c/W|0)+.5)*T});
  return p.reverse();
}
function follow(e,spd,dt){
  if(!e.path.length)return false;
  if(e.path!==e._sp||e._n!==e.path.length){       // 拉直路線，走起來比較自然
    let k=0;for(let i=Math.min(e.path.length-1,9);i>0;i--)if(clear(e.x,e.y,e.path[i].x,e.path[i].y)){k=i;break}
    e.path.splice(0,k);e._sp=e.path;e._n=e.path.length;
  }
  const p=e.path[0],dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy),st=spd*dt;
  if(d>1){if(Math.abs(dx)>Math.abs(dy)*.8)e.face=dx<0?2:3;else e.face=dy<0?1:0;if(Math.abs(dx)>4)e.flip=dx<0}
  if(d<=st){e.x=p.x;e.y=p.y;e.path.shift()}else{e.x+=dx/d*st;e.y+=dy/d*st}
  return true;
}

/* ───────── 角色與存檔 ───────── */
const KEY='yuge_ro_save_v1';
const fresh=()=>({lv:1,xp:0,hp:1e9,sp:1e9,z:100,pts:0,str:1,agi:1,vit:1,int:1,luk:1,bag:{potion:5,mana:2,jelly:0,fur:0,tusk:0},sword:-1,shield:-1,q:0,qn:0,hero:false,x:START.x,y:START.y});
let S=fresh();
const P={x:0,y:0,path:[],face:0,target:null,atk:0,wait:0,walk:0,buff:{},cd:{},hurt:0,idle:0,go:null};
const maxHp=()=>80+S.lv*18+S.vit*12, maxSp=()=>20+S.lv*4+S.int*5, needXp=()=>Math.round(38*S.lv**1.55);
const atk=()=>8+S.lv*2+S.str*2+(S.sword<0?0:8+S.sword*4), matk=()=>10+S.lv*2+S.int*3;
const def=()=>Math.floor(S.lv/2)+S.vit+(S.shield<0?0:5+S.shield*3), crit=()=>3+S.luk, dodge=()=>Math.min(40,Math.round(S.agi*.9)), aspd=()=>1.05/(1+S.agi*.03);
let started=false;
function save(){if(!started)return;S.x=P.x;S.y=P.y;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(!d||!(d.lv>=1))return false;const f=fresh();S={...f,...d,bag:{...f.bag,...d.bag}};return true}catch(e){return false}}

/* ───────── 音效 ───────── */
let ac=null,mute=false;try{mute=localStorage.getItem(KEY+'_mute')==='1'}catch(e){}
function snd(k){
  if(mute||!ac)return;const t=ac.currentTime;
  const tone=(f,f2,at,len,type='square',v=.05)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t+at);o.frequency.exponentialRampToValueAtTime(f2,t+at+len);g.gain.setValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0008,t+at+len);o.connect(g).connect(ac.destination);o.start(t+at);o.stop(t+at+len)};
  ({hit:()=>tone(320,90,0,.1),crit:()=>{tone(520,120,0,.14);tone(900,300,0,.1,'triangle')},hurt:()=>tone(160,70,0,.16,'sawtooth',.04),get:()=>{tone(880,880,0,.06,'triangle',.07);tone(1320,1320,.06,.1,'triangle',.07)},
    heal:()=>[523,659,784].forEach((f,i)=>tone(f,f,i*.07,.16,'sine',.09)),fire:()=>tone(180,620,0,.25,'sawtooth',.04),up:()=>[523,659,784,1047].forEach((f,i)=>tone(f,f,i*.1,.24,'triangle',.1)),
    die:()=>tone(300,50,0,.6,'sawtooth',.05),bad:()=>tone(140,120,0,.12,'square',.04)}[k]||(()=>{}))();
}

/* ───────── 怪物 ───────── */
const mons=[],drops=[],shots=[],fx=[];
const ZONES=[['slime',14,{x0:22,y0:14,x1:46,y1:32}],['wolf',11,{x0:14,y0:3,x1:60,y1:12}],['boar',10,{x0:14,y0:35,x1:49,y1:44}],['king',1,{x0:57,y0:40,x1:57,y1:40}]];
function place(m){
  for(let i=0;i<60;i++){const z=m.z,x=ri(z.x0,z.x1),y=ri(z.y0,z.y1);if(!free(x,y))continue;m.x=(x+.5)*T;m.y=(y+.5)*T;if(dist(m,P)>5*T)break}
  Object.assign(m,{hx:m.x,hy:m.y,hp:m.d.hp,st:'idle',path:[],t:rnd(0,3),cd:0,an:rnd(0,9),atk:0,hurt:0,dead:0,rp:0,flip:Math.random()<.5,fade:0});
}
function hitMon(m,power,{magic=false}={}){
  if(m.dead)return;
  const c=!magic&&Math.random()*100<crit(), dmg=Math.max(1,Math.round(power*rnd(.9,1.1)*(c?1.6:1)-(magic?m.d.def*.5:m.d.def)));
  m.hp-=dmg;m.hurt=.25;m.st='chase';num(m.x,m.y-m.d.h,dmg,c?'#ffd83d':'#fff',c?1.45:1);snd(c?'crit':'hit');
  if(m.hp<=0)killMon(m);
}
function killMon(m){
  m.dead=.001;m.hp=0;m.path=[];if(P.target===m)P.target=null;
  gainXp(m.d.xp);const z=ri(...m.d.z);S.z+=z;log(`打倒${m.d.n}，經驗 +${m.d.xp}、金幣 +${z}`);
  for(const [k,p] of m.d.drop)if(Math.random()<p){let x=m.x+rnd(-34,34),y=m.y+rnd(-22,26);if(!freeAt(x,y)){x=m.x;y=m.y}drops.push({k,x,y,t:0})}
  const q=QUESTS[S.q];if(q&&q.t==='kill'&&q.k===m.k&&S.qn<q.c){S.qn++;if(S.qn===q.c)questDone()}
  save();ui();
}
const questDone=()=>{banner('任務完成！');log('任務完成，回城找商人巴頓領獎勵','g')};
const questN=q=>q.t==='item'?Math.min(q.c,S.bag[q.k]):S.qn;
function gainXp(n){
  S.xp+=n;let up=false;
  while(S.xp>=needXp()){S.xp-=needXp();S.lv++;S.pts+=3;up=true;const s=SKILLS.find(s=>s.lv===S.lv);if(s)log(`學會新技能「${s.n}」！`,'g')}
  if(up){S.hp=maxHp();S.sp=maxSp();banner(`升到 ${S.lv} 級！`);log('獲得 3 點能力點，可在「能力」分配','g');fx.push({k:'up',t:0,l:1.2});snd('up')}
}
function hurtMe(m){
  if(!started||S.hp<=0)return;
  P.idle=0;if(!P.target&&!P.path.length&&!P.go)P.target=m;
  if(Math.random()*100<dodge()){num(P.x,P.y-104,'閃避','#bfe6ff',.8);return}
  let d=Math.max(1,Math.round(m.d.atk*rnd(.9,1.1)-def()));if(P.buff.shield>0)d=Math.ceil(d/2);
  S.hp-=d;P.hurt=.25;num(P.x,P.y-100,d,'#ff7468');snd('hurt');
  if(S.hp<=0){S.hp=0;P.target=P.go=null;P.path=[];snd('die');const lost=Math.floor(S.xp*.05);S.xp-=lost;ui();
    panel('你倒下了',`<p>被${m.d.n}打倒了${lost?`，失去 ${lost} 點經驗`:''}。</p><p>多帶紅色藥水、分配能力點、精煉裝備，再來挑戰。</p><button class="go" data-a="revive">回城復活</button>`,true)}
}
function revive(){Object.assign(P,START,{path:[],target:null,buff:{},hit:null});S.hp=Math.ceil(maxHp()*.6);S.sp=Math.max(S.sp,Math.ceil(maxSp()*.4));for(const m of mons)if(m.st==='chase')m.st='home';closePanel();snapCam();save()}

function stepMon(m,dt){
  const d=m.d;m.an+=dt;m.hurt-=dt;m.cd-=dt;m.moving=false;
  if(m.dead){m.dead+=dt;if(m.dead>(d.boss?90:13))place(m);return}
  m.fade=Math.min(1,m.fade+dt*2);
  const dp=dist(m,P),home=Math.hypot(m.x-m.hx,m.y-m.hy),alive=S.hp>0&&started,town=inR(TOWN,P.x/T,P.y/T,-.2);
  if(m.atk>0){m.atk-=dt;if(!m.done&&m.atk<.28){m.done=1;if(dp<reach(m)+34)hurtMe(m)}return}
  if(m.st==='idle'&&d.aggro&&alive&&!town&&dp<d.aggro*T)m.st='chase';
  if(m.st==='chase'&&(!alive||home>(d.boss?9:12)*T||dp>11*T||town)){m.st='home';m.path=[]}
  if(m.st==='chase'){
    if(dp<reach(m)){m.path=[];m.flip=P.x<m.x;if(m.cd<=0){m.cd=d.cd*rnd(.9,1.1);m.atk=.55;m.done=0}}
    else{m.t-=dt;if(m.t<=0||!m.path.length){m.t=.4;m.path=findPath(m,P.x,P.y)}m.moving=follow(m,d.spd,dt)}
    for(const o of mons)if(o!==m&&!o.dead&&o.st==='chase'){const g=dist(o,m);if(g<44&&g>0){const x=m.x+(m.x-o.x)/g*60*dt,y=m.y+(m.y-o.y)/g*60*dt;if(freeAt(x,y)){m.x=x;m.y=y}}}
  }else if(m.st==='home'){
    if(!m.path.length){if(home<T){m.st='idle';m.hp=d.hp;m.t=2;return}m.path=findPath(m,m.hx,m.hy);if(!m.path.length){m.x=m.hx;m.y=m.hy}}
    m.moving=follow(m,d.spd*1.4,dt);
  }else{
    m.t-=dt;if(m.t<=0){m.t=rnd(2,6);const x=m.hx+rnd(-2.5,2.5)*T,y=m.hy+rnd(-2.5,2.5)*T;if(freeAt(x,y)&&clear(m.x,m.y,x,y))m.path=[{x,y}]}
    m.moving=follow(m,d.spd*.45,dt);
  }
}
const reach=m=>m.d.boss?112:68;

/* ───────── 玩家行為 ───────── */
const keys={};
function stepMe(dt){
  for(const k in P.cd)P.cd[k]-=dt;for(const k in P.buff)P.buff[k]-=dt;
  P.wait-=dt;P.atk-=dt;P.hurt-=dt;P.moving=false;
  if(S.hp<=0)return;
  if(P.hit&&(P.hit.t-=dt)<=0){const m=P.hit.m;P.hit=null;hitMon(m,atk())}
  P.idle+=dt;const town=inR(TOWN,P.x/T,P.y/T);
  S.hp=Math.min(maxHp(),S.hp+dt*(town?maxHp()*.06:P.idle>5?maxHp()*.012:0));S.sp=Math.min(maxSp(),S.sp+dt*(town?maxSp()*.06:.5+maxSp()*.012));
  const spd=(town?215:195)*(P.buff.boots>0?1.5:1);
  const kx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),ky=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
  if((kx||ky)&&$('shade').hidden){
    P.path=[];P.target=P.go=null;const l=Math.hypot(kx,ky),sx=kx/l*spd*dt,sy=ky/l*spd*dt;
    if(freeAt(P.x+sx,P.y))P.x+=sx;if(freeAt(P.x,P.y+sy))P.y+=sy;P.face=kx?(kx<0?2:3):ky<0?1:0;P.moving=true;
  }else if(P.target){
    const m=P.target;if(m.dead){P.target=null}
    else if(dist(P,m)<=reach(m)+4){
      P.path=[];const dx=m.x-P.x,dy=m.y-P.y;P.face=Math.abs(dx)>Math.abs(dy)*.7?(dx<0?2:3):dy<0?1:0;
      if(P.wait<=0){P.wait=aspd();swing(m);P.idle=0;P.hit={m,t:.13}}
    }else{P.rt=(P.rt||0)-dt;if(P.rt<=0||!P.path.length){P.rt=.25;P.path=findPath(P,m.x,m.y)}P.moving=follow(P,spd,dt)}
  }else{
    P.moving=follow(P,spd,dt);
    if(P.go==='npc'&&Math.hypot(P.x-NPC.x,P.y-NPC.y)<112){P.go=null;P.path=[];npc()}
  }
  if(P.moving)P.walk+=dt*(spd/195);
  for(let i=drops.length-1;i>=0;i--){const o=drops[i];o.t+=dt;
    if(o.t>.45&&dist(o,P)<62){drops.splice(i,1);S.bag[o.k]++;log(`撿到 ${ITEMS[o.k].n}`);snd('get');const q=QUESTS[S.q];if(q&&q.t==='item'&&q.k===o.k&&S.bag[o.k]===q.c)questDone();ui()}
    else if(o.t>90)drops.splice(i,1)}
}
function swing(m,big){P.atk=.26;P.ang=Math.atan2(m.y-20-(P.y-40),m.x-P.x);fx.push({k:'arc',x:P.x,y:P.y-42,a:P.ang,t:0,l:big?.34:.2,r:big?96:58,big})}
function cast(i){
  const s=SKILLS[i];if(!s||!started||S.hp<=0||!$('shade').hidden)return;
  const no=t=>{log(t,'r');snd('bad')};
  if(S.lv<s.lv)return no(`${s.n}要 ${s.lv} 級才能學會`);
  if(P.cd[s.id]>0)return;if(S.sp<s.sp)return no('SP 不夠');
  if(s.id==='slash'){
    const near=mons.filter(m=>!m.dead&&dist(m,P)<reach(m)+36);if(!near.length)return no('附近沒有敵人');
    const m=near.includes(P.target)?P.target:near.sort((a,b)=>dist(a,P)-dist(b,P))[0];if(!P.target)P.target=m;
    swing(m,true);P.wait=.5;for(const o of near)hitMon(o,atk()*2);
  }else if(s.id==='fire'){
    const m=P.target&&!P.target.dead&&dist(P.target,P)<7*T?P.target:mons.filter(m=>!m.dead&&dist(m,P)<6*T).sort((a,b)=>dist(a,P)-dist(b,P))[0];
    if(!m)return no('射程內沒有敵人');shots.push({x:P.x,y:P.y-46,m,t:0});snd('fire');
  }else if(s.id==='heal'){if(S.hp>=maxHp())return no('HP 已經全滿');healUp(Math.round(maxHp()*.25+S.int*5))}
  else{P.buff[s.id]=s.id==='boots'?8:10;snd('heal')}
  S.sp-=s.sp;P.cd[s.id]=s.cd;P.idle=0;
}
function healUp(n){n=Math.min(n,Math.ceil(maxHp()-S.hp));S.hp=Math.min(maxHp(),S.hp+n);num(P.x,P.y-100,'+'+n,'#7dff8a');fx.push({k:'heal',t:0,l:.8});snd('heal')}
function drink(k){
  if(!started||S.hp<=0)return;const bad=t=>{log(t,'r');snd('bad')};
  if(!S.bag[k])return bad(`沒有${ITEMS[k].n}了`);if(P.cd[k]>0)return;
  if(k==='potion'){if(S.hp>=maxHp())return bad('HP 已經全滿');healUp(60)}
  else{if(S.sp>=maxSp())return bad('SP 已經全滿');S.sp=Math.min(maxSp(),S.sp+30);num(P.x,P.y-100,'+30','#8cc8ff');snd('heal')}
  S.bag[k]--;P.cd[k]=1;ui();
}

/* ───────── 介面 ───────── */
const ICON=k=>`<span class="ic" style="background-position-x:${ATLAS.icons.indexOf(k)*100/11}%"></span>`;
function log(t,c=''){const d=document.createElement('div');d.textContent=t;d.className=c;$('log').append(d);while($('log').children.length>4)$('log').firstChild.remove();setTimeout(()=>d.remove(),6000)}
let bt;function banner(t){$('banner').textContent=t;$('banner').classList.add('on');clearTimeout(bt);bt=setTimeout(()=>$('banner').classList.remove('on'),1800)}
function buildBar(){
  $('skills').innerHTML=SKILLS.map((s,i)=>`<button data-s="${i}" aria-label="${s.n}">${ICON(s.id)}<u></u><s></s></button>`).join('')+'<span class="gap"></span>'+['potion','mana'].map(k=>`<button data-i="${k}" aria-label="${ITEMS[k].n}">${ICON(k)}<u></u><s></s><small></small></button>`).join('');
  $('skills').querySelectorAll('button').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();b.dataset.i?drink(b.dataset.i):cast(+b.dataset.s)}));
}
const set=(id,v)=>{const e=$(id);if(e.textContent!==v)e.textContent=v};
function ui(){
  set('lvName',`${S.hero?'勇者':'冒險者'} Lv.${S.lv}`);set('zeny',`${S.z} 金幣`);
  const hp=Math.ceil(S.hp),sp=Math.floor(S.sp);
  for(const [k,v,m] of [['hp',hp,maxHp()],['sp',sp,maxSp()],['xp',S.xp,needXp()]]){$(k+'B').style.transform=`scaleX(${clamp(v/m,0,1)})`;set(k+'T',k==='xp'?`經驗 ${Math.floor(v/m*100)}%`:`${k.toUpperCase()} ${v} / ${m}`)}
  set('ptDot',S.pts?String(S.pts):'');
  const q=QUESTS[S.q];$('quest').innerHTML=q?`<b>任務</b> ${q.n} ${questN(q)}/${q.c}${questN(q)>=q.c?'<br>回城找商人領獎勵':''}`:'<b>全部任務完成</b>';
  $('skills').querySelectorAll('button').forEach(b=>{const k=b.dataset.i,s=k?{id:k,cd:1,sp:0,lv:1}:SKILLS[b.dataset.s],c=Math.max(0,P.cd[s.id]||0),lock=S.lv<s.lv;
    b.className=lock?'lock':S.sp<s.sp||k&&!S.bag[k]?'nosp':'';b.children[1].style.transform=`scaleY(${clamp(c/s.cd,0,1)})`;
    const t=lock?`Lv${s.lv}`:c>1?String(Math.ceil(c)):'';if(b.children[2].textContent!==t)b.children[2].textContent=t;if(k)b.children[3].textContent=S.bag[k]});
  const z=inR(TOWN,P.x/T,P.y/T)?'晨露城':inR(DEN,P.x/T,P.y/T,1)?'野豬王巢穴':P.y/T<13?'灰狼森林':P.y/T>33?'野豬丘陵':'史萊姆草原';set('zone',z);
  const k=mons.find(m=>m.d.boss),on=k&&!k.dead&&k.st==='chase';$('boss').classList.toggle('on',!!on);if(on)$('bossB').style.transform=`scaleX(${k.hp/k.d.hp})`;
  $('bSnd').textContent=mute?'靜音':'音效';
}
let cur=null,locked=false;
function panel(title,html,lock=false,view=null){
  locked=lock;cur=view;$('panel').innerHTML=`<header><b>${title}</b>${lock?'<span style="height:40px"></span>':'<button data-a="close">關閉</button>'}</header><div class="body">${html}</div>`;$('shade').hidden=false;for(const k in keys)keys[k]=false;
}
function closePanel(){$('shade').hidden=true;cur=null;locked=false;ui()}
const row=(ic,n,d,btn='')=>`<div class="row">${ICON(ic)}<div>${n}<small>${d}</small></div>${btn}</div>`;
const btn=(a,t,dis)=>`<button data-a="${a}"${dis?' disabled':''}>${t}</button>`;
const gearName=k=>(k==='sword'?'鐵劍':'木盾')+(S[k]>0?` +${S[k]}`:'');
function bag(){
  const g=['sword','shield'].filter(k=>S[k]>=0).map(k=>row(k,gearName(k),k==='sword'?`攻擊力 +${8+S[k]*4}，已裝備`:`防禦 +${5+S[k]*3}，已裝備`)).join('');
  const it=Object.keys(ITEMS).filter(k=>S.bag[k]>0).map(k=>row(k,`${ITEMS[k].n} × ${S.bag[k]}`,ITEMS[k].d,ITEMS[k].buy?btn('use:'+k,'使用'):'')).join('');
  panel('背包',row('gold',`${S.z} 金幣`,'向城裡的商人買賣物品')+g+(it||'<p>沒有其他物品。</p>'),false,bag);
}
function stats(){
  const sum=[['攻擊力',atk()],['魔法',matk()],['防禦',def()],['爆擊率',crit()+'%'],['閃避',dodge()+'%'],['攻擊間隔',aspd().toFixed(2)+' 秒']].map(a=>`<span>${a[0]}<b>${a[1]}</b></span>`).join('');
  panel('能力',`<div class="sum">${sum}</div><h3>可分配點數：${S.pts}</h3>`+STATS.map(([k,n,d])=>`<div class="row"><div>${n}　<b>${S[k]}</b><small>${d}</small></div>${btn('st:'+k,'+1',!S.pts)}</div>`).join('')+
    '<h3>技能</h3>'+SKILLS.map(s=>row(s.id,s.n+(S.lv<s.lv?`（${s.lv} 級學會）`:''),`${s.d}，消耗 SP ${s.sp}`)).join(''),false,stats);
}
const refCost=k=>({z:60*(S[k]+1),m:S[k]+1,mat:k==='sword'?'fur':'tusk',p:S[k]<4?100:Math.max(40,100-(S[k]-3)*12)});
function npc(){
  const q=QUESTS[S.q],ok=q&&questN(q)>=q.c;
  let h=`<div class="talk"><img src="img/npc.webp" alt="商人巴頓"><p>${!q?'你打敗了野豬王，是晨露城真正的勇者！':ok?'太厲害了！這是說好的獎勵。':q.s}</p></div>`;
  if(q)h+=`<div class="row"><div><b>${q.n}</b> ${questN(q)}/${q.c}<small>獎勵：${q.r}</small></div></div>`+(ok?'<button class="go" data-a="claim">領取獎勵</button>':'');
  h+=`<h3>購買（你有 ${S.z} 金幣）</h3>`+['potion','mana'].map(k=>row(k,ITEMS[k].n,`${ITEMS[k].d}，每瓶 ${ITEMS[k].buy} 金幣`,btn('buy:'+k+':1','買 1',S.z<ITEMS[k].buy)+btn('buy:'+k+':5','買 5',S.z<ITEMS[k].buy*5))).join('');
  for(const [k,z] of [['sword',400],['shield',500]])if(S[k]<0)h+=row(k,gearName(k),k==='sword'?`攻擊力 +8，${z} 金幣`:`防禦 +5，${z} 金幣`,btn('gear:'+k+':'+z,'購買',S.z<z));
  const gear=['sword','shield'].filter(k=>S[k]>=0);
  if(gear.length)h+='<h3>精煉裝備</h3>'+gear.map(k=>{if(S[k]>=10)return row(k,gearName(k),'已經精煉到最高');const c=refCost(k);return row(k,`${gearName(k)} → +${S[k]+1}`,`${c.z} 金幣、${ITEMS[c.mat].n} ${S.bag[c.mat]}/${c.m}，成功率 ${c.p}%`,btn('ref:'+k,'精煉',S.z<c.z||S.bag[c.mat]<c.m))}).join('');
  h+='<h3>賣出素材</h3>'+(['jelly','fur','tusk'].filter(k=>S.bag[k]).map(k=>row(k,`${ITEMS[k].n} × ${S.bag[k]}`,`每個 ${ITEMS[k].sell} 金幣`,btn('sell:'+k+':1','賣 1')+btn('sell:'+k+':all','全賣'))).join('')||'<p>目前沒有素材可以賣。</p>');
  panel(NPC.n,h,false,npc);
}
function act(a){
  const [c,k,n]=a.split(':');
  if(c==='close')return closePanel();if(c==='revive')return revive();
  if(c==='use')drink(k);
  if(c==='st'&&S.pts>0){S.pts--;S[k]++}
  if(c==='buy'){const z=ITEMS[k].buy*n;if(S.z>=z){S.z-=z;S.bag[k]+=+n;snd('get')}}
  if(c==='gear'&&S.z>=+n&&S[k]<0){S.z-=+n;S[k]=0;snd('get')}
  if(c==='sell'){const m=n==='all'?S.bag[k]:Math.min(1,S.bag[k]);S.bag[k]-=m;S.z+=m*ITEMS[k].sell;snd('get')}
  if(c==='ref'){const r=refCost(k);if(S.z>=r.z&&S.bag[r.mat]>=r.m){S.z-=r.z;S.bag[r.mat]-=r.m;if(Math.random()*100<r.p){S[k]++;snd('up');banner(`${gearName(k)} 精煉成功！`)}else{snd('bad');banner('精煉失敗，裝備沒有損壞')}}}
  if(c==='claim'){const q=QUESTS[S.q];if(q&&questN(q)>=q.c){
    if(q.t==='item')S.bag[q.k]-=q.c;S.z+=q.z;for(const i in q.it||{})S.bag[i]+=q.it[i];
    if(q.gear){if(S[q.gear]<0)S[q.gear]=0;else{S[q.gear]=Math.min(10,S[q.gear]+1)}}
    S.q++;S.qn=0;snd('up');if(S.q>=QUESTS.length){S.hero=true;banner('你成為晨露城的勇者！')}else banner('獲得獎勵！')}}
  save();ui();const body=$('panel').querySelector('.body'),st=body?body.scrollTop:0;if(cur){cur();$('panel').querySelector('.body').scrollTop=c==='claim'?0:st}
}
$('panel').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)act(b.dataset.a)});
$('shade').addEventListener('click',e=>{if(e.target===$('shade')&&!locked)closePanel()});
$('bBag').onclick=bag;$('bStat').onclick=stats;
$('bSnd').onclick=()=>{mute=!mute;try{localStorage.setItem(KEY+'_mute',mute?'1':'0')}catch(e){}ui()};

/* ───────── 操作 ───────── */
const cv=$('cv'),g=cv.getContext('2d');let VW=0,VH=0,Z=1;const cam={x:0,y:0};
function resize(){const r=Math.min(2.5,devicePixelRatio||1);VW=cv.width=Math.round(innerWidth*r);VH=cv.height=Math.round(innerHeight*r);Z=clamp(Math.min(innerWidth,innerHeight)/7.5,46,76)/T*r;cv._r=r;snapCam()}
const camGoal=()=>{const w=VW/Z,h=VH/Z;return{x:W*T<w?(W*T-w)/2:clamp(P.x-w/2,0,W*T-w),y:H*T<h?(H*T-h)/2:clamp(P.y-40-h/2,0,H*T-h)}};
const snapCam=()=>Object.assign(cam,camGoal());
let held=null;
const world=e=>({x:e.clientX*cv._r/Z+cam.x,y:e.clientY*cv._r/Z+cam.y});
cv.addEventListener('pointerdown',e=>{
  if(!started||S.hp<=0)return;const w=world(e);P.idle=0;
  let m=null,bd=1e9;for(const o of mons){if(o.dead)continue;const hw=o.d.boss?120:46,dx=Math.abs(w.x-o.x),dy=w.y-(o.y-o.d.h/2);if(dx<hw&&Math.abs(dy)<o.d.h/2+16){const d=dx+Math.abs(dy);if(d<bd){bd=d;m=o}}}
  if(m){P.target=m;P.go=null;P.path=[];return}
  if(Math.abs(w.x-NPC.x)<46&&w.y<NPC.y+14&&w.y>NPC.y-125){P.target=null;P.go='npc';P.path=findPath(P,NPC.x,NPC.y+50);return}
  P.target=P.go=null;P.path=findPath(P,w.x,w.y);fx.push({k:'tap',x:w.x,y:w.y,t:0,l:.45});held={id:e.pointerId,cx:e.clientX,cy:e.clientY,t:0};
});
addEventListener('pointermove',e=>{if(held&&held.id===e.pointerId){held.cx=e.clientX;held.cy=e.clientY}});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(held&&held.id===e.pointerId)held=null});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='escape'&&!locked&&!$('shade').hidden)return closePanel();if(!started||!$('shade').hidden)return;
  if(/^arrow/.test(k))e.preventDefault();keys[k]=true;if(e.repeat)return;if(k>='1'&&k<='5')cast(+k-1);if(k==='q')drink('potion');if(k==='e')drink('mana');if(k==='b')bag();if(k==='c')stats()});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;held=null});
addEventListener('resize',resize);addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});

/* ───────── 繪圖 ───────── */
const IMG={};
const hash=(x,y)=>{let h=Math.imul(x*73856093^y*19349663,1274126177);return(h^h>>>15)>>>0};
const chunks=new Map(),CH=8;
function chunk(cx,cy){
  const id=cx+','+cy;let c=chunks.get(id);if(c){chunks.delete(id);chunks.set(id,c);return c}
  c=document.createElement('canvas');c.width=c.height=CH*T;const x=c.getContext('2d');
  const tile=(k,px,py)=>{const p=ATLAS.tiles[k];x.drawImage(IMG.tiles,p[0],p[1],T,T,px-cx*CH*T,py-cy*CH*T,T,T)};
  const D=(a,b)=>dirt[idx(clamp(a,0,W-1),clamp(b,0,H-1))];
  for(let j=cy*CH-1;j<=cy*CH+CH;j++)for(let i=cx*CH-1;i<=cx*CH+CH;i++){
    // 每塊地磚看四個角落是草還是土，挑對應的邊緣圖
    const tl=D(i,j),tr=D(i+1,j),bl=D(i,j+1),br=D(i+1,j+1),n=tl+tr+bl+br,h=hash(i+9,j+9),v=h%2;let k;
    if(n===0)k='g'+(h%23<9?0:h%23<16?1:h%23<19?3:h%23<21?5:h%23===21?2:4);
    else if(n===4)k='d'+v;else if(n===1)k=tl?'oTL':tr?'oTR':bl?'oBL':'oBR';else if(n===3)k=!tl?'iTL':!tr?'iTR':!bl?'iBL':'iBR';
    else if(tl&&tr)k='eS'+v;else if(bl&&br)k='eN'+v;else if(tl&&bl)k='eE'+v;else if(tr&&br)k='eW'+v;else k='d0';
    tile(k,(i+.5)*T,(j+.5)*T);
  }
  for(let j=Math.max(0,cy*CH);j<Math.min(H,cy*CH+CH);j++)for(let i=cx*CH;i<Math.min(W,cx*CH+CH);i++){
    if(water[idx(i,j)]){const e=(j===LAKE.y0?'N':j===LAKE.y1?'S':'')+(i===LAKE.x0?'W':i===LAKE.x1?'E':'');tile(e?'w'+e:'w'+hash(i,j)%3,i*T,j*T)}
    if(plaza[idx(i,j)]){const e=(j===PLZ.y0?'N':j===PLZ.y1?'S':'')+(i===PLZ.x0?'W':i===PLZ.x1?'E':'');tile('p'+hash(i,j)%4,i*T,j*T);const gate=i===PLZ.x1&&(j===23||j===24);if(e&&!gate)tile('k'+e,i*T,j*T)}
  }
  chunks.set(id,c);if(chunks.size>30)chunks.delete(chunks.keys().next().value);return c;
}
function spr(im,A,col,r,x,y,s,flip,al=1){
  g.save();g.globalAlpha=al;g.translate(x,y);if(flip)g.scale(-1,1);
  g.drawImage(im,col*A.cw,r*A.ch,A.cw,A.ch,-A.cw/2*s,-(A.ch-A.pad)*s,A.cw*s,A.ch*s);g.restore();
}
const shadow=(x,y,r)=>{g.fillStyle='#12250f4d';g.beginPath();g.ellipse(x,y,r,r*.36,0,0,7);g.fill()};
const FONT='"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif';
function txt(t,x,y,sz,c,al=1){g.globalAlpha=al;g.font=`700 ${sz}px ${FONT}`;g.textAlign='center';g.lineJoin='round';g.lineWidth=sz*.24;g.strokeStyle='#1a2136';g.strokeText(t,x,y);g.fillStyle=c;g.fillText(t,x,y);g.globalAlpha=1}
const num=(x,y,t,c,s=1)=>fx.push({k:'num',x:x+rnd(-8,8),y,txt:String(t),c,s,t:0,l:.95});

function drawMon(m){
  const d=m.d,A=ATLAS[m.k==='king'?'boar':m.k],im=m.k==='king'?IMG.king:IMG[m.k];let r=0,c=0,al=m.fade,y=m.y;
  if(m.dead){const f=Math.floor(m.dead/.16);r=2;c=Math.min(d.die-1,f);al=clamp(2.2-m.dead*1.1,0,1);if(!al)return}
  else if(m.atk>0){r=1;const n=d.left?5:4;c=clamp(Math.floor((.55-m.atk)/.55*n),0,n-1)}
  else if(m.hurt>0&&!m.moving){r=2;c=0}
  else if(d.left)c=Math.floor(m.an*(m.moving?7:3.5))%4;
  else if(m.moving)c=Math.floor(m.an*8)%4;
  shadow(m.x,m.y,(d.boss?86:d.left?27:36));
  if(P.target===m){g.strokeStyle='#ff5b4d';g.lineWidth=3;g.beginPath();g.ellipse(m.x,m.y,d.boss?100:44,d.boss?38:17,0,0,7);g.stroke()}
  if(d.left&&m.moving)y-=Math.abs(Math.sin(m.an*9))*9;
  spr(im,A,c,r,m.x,y+3,d.s,d.left?!m.flip:m.flip,al);
  if(!m.dead&&(P.target===m||m.hp<d.hp)&&!d.boss){const w=52,Y=m.y-d.h-10;g.fillStyle='#1a2136';g.fillRect(m.x-w/2-1,Y-1,w+2,8);g.fillStyle='#6fd45c';g.fillRect(m.x-w/2,Y,w*m.hp/d.hp,6)}
  if(!m.dead&&P.target===m)txt(`${d.n} Lv.${d.lv}`,m.x,m.y-d.h-17,15,S.lv+3<d.lv?'#ff9d8f':'#fff');
}
function drawMe(){
  const A=ATLAS.hero;let x=P.x,y=P.y;
  shadow(x,y,25);
  if(P.buff.boots>0){g.fillStyle='#cfeeff66';for(let i=0;i<3;i++){g.beginPath();g.ellipse(x+Math.sin(now*9+i*2.1)*20,y+2,9,4,0,0,7);g.fill()}}
  if(P.atk>0){const k=Math.sin(P.atk/.26*Math.PI)*15;x+=Math.cos(P.ang)*k;y+=Math.sin(P.ang)*k}
  const f=P.moving?Math.floor(P.walk*8)%4:0;if(S.hp<=0)g.globalAlpha=.5;
  spr(IMG.hero,A,f,P.face,x,y+3,.46,false,S.hp<=0?.45:P.hurt>0&&Math.floor(P.hurt*20)%2?.55:1);
  if(P.buff.shield>0){const a=Math.min(1,P.buff.shield);g.strokeStyle=`rgba(255,221,120,${.85*a})`;g.fillStyle=`rgba(255,236,170,${.2*a})`;g.lineWidth=3;g.beginPath();g.ellipse(P.x,P.y-44,44,56,0,0,7);g.fill();g.stroke()}
}
function drawProp(p){const b=ATLAS.props[p.k],w=b[2]*p.s,h=b[3]*p.s,x=p.l!==undefined?p.l:p.x-w/2;
  if(!p.flat&&p.s>1.2)shadow(p.x,p.y-3,w*.36);
  // 樹擋住主角時變半透明
  if(p.s>1.2&&P.y<p.y&&P.y>p.y-h&&Math.abs(P.x-p.x)<w*.5)g.globalAlpha=.55;
  g.drawImage(IMG.props,b[0],b[1],b[2],b[3],x,p.y-h,w,h);g.globalAlpha=1}
function drawNpc(){
  shadow(NPC.x,NPC.y,28);g.drawImage(IMG.npc,NPC.x-38,NPC.y-112,76,114);txt(NPC.n,NPC.x,NPC.y+20,15,'#ffe9a8');
  const q=QUESTS[S.q];if(q&&started){const ok=questN(q)>=q.c;txt(ok?'！':'…',NPC.x,NPC.y-120+Math.sin(now*4)*4,ok?36:26,ok?'#ffd83d':'#fff')}
}
function drawFx(f){
  const k=f.t/f.l;
  if(f.k==='num'){const p=Math.min(1,f.t*7);txt(f.txt,f.x,f.y-46*(1-(1-k)**2),24*f.s*(1.5-.5*p),f.c,k>.7?(1-k)/.3:1)}
  else if(f.k==='tap'){g.strokeStyle=`rgba(255,255,255,${1-k})`;g.lineWidth=3;g.beginPath();g.ellipse(f.x,f.y,8+16*k,4+7*k,0,0,7);g.stroke()}
  else if(f.k==='arc'){g.save();g.translate(f.x,f.y);g.rotate(f.a);g.globalAlpha=1-k*k;const e=-1.15+2.5*Math.min(1,k*1.5);
    for(const [w,c] of f.big?[[20,'#ff9d2e'],[11,'#ffe38a'],[4,'#fff']]:[[9,'#cfe6ff'],[4,'#fff']]){g.strokeStyle=c;g.lineWidth=w*(1-k*.6);g.lineCap='round';g.beginPath();g.arc(0,0,f.r,-1.25,e);g.stroke()}g.restore()}
  else if(f.k==='heal'||f.k==='up'){const up=f.k==='up';g.globalAlpha=1-k;g.fillStyle=up?'#ffe58a':'#8dff9c';for(let i=0;i<9;i++){const a=i*.7+f.t*3,r=up?40:26;g.fillRect(P.x+Math.cos(a)*r-3,P.y-8+Math.sin(a)*r*.35-k*100-(i%3)*14,6,6)}
    if(up){g.strokeStyle='#ffe58a';g.lineWidth=5;g.beginPath();g.ellipse(P.x,P.y,30+70*k,11+26*k,0,0,7);g.stroke()}g.globalAlpha=1}
  else if(f.k==='boom'){g.globalAlpha=1-k;for(const [r,c] of [[52,'#ff7a1f'],[36,'#ffc23d'],[18,'#fff6cf']]){g.fillStyle=c;g.beginPath();g.arc(f.x,f.y,r*(.4+.6*k),0,7);g.fill()}g.globalAlpha=1}
}
function draw(){
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#3c6b35';g.fillRect(0,0,VW,VH);
  const px=CH*T*Z,ox=cam.x*Z,oy=cam.y*Z;
  for(let j=Math.max(0,Math.floor(oy/px));j*px<oy+VH&&j*CH<H;j++)for(let i=Math.max(0,Math.floor(ox/px));i*px<ox+VW&&i*CH<W;i++){const a=Math.round(i*px-ox),b=Math.round(j*px-oy);g.drawImage(chunk(i,j),a,b,Math.round((i+1)*px-ox)-a,Math.round((j+1)*px-oy)-b)}
  g.setTransform(Z,0,0,Z,-ox,-oy);
  const x0=cam.x-110,x1=cam.x+VW/Z+110,y0=cam.y-20,y1=cam.y+VH/Z+220,L=[];
  for(const p of props){if(p.y<y0||p.x<x0||p.x>x1)continue;if(p.y>y1)break;p.flat?drawProp(p):L.push([p.y,drawProp,p])}
  for(const d of drops){const y=d.y-Math.abs(Math.sin(Math.min(1,d.t*2.5)*Math.PI))*26,b=14;shadow(d.x,d.y+12,13);g.fillStyle='#fff';g.strokeStyle='#5c7bab';g.lineWidth=2;g.beginPath();g.rect(d.x-b,y-b,b*2,b*2);g.fill();g.drawImage(IMG.icons,ATLAS.icons.indexOf(d.k)*112,0,112,112,d.x-b,y-b,b*2,b*2);g.stroke()}
  for(const m of mons)if(m.x>x0-60&&m.x<x1+60&&m.y>y0&&m.y<y1)L.push([m.dead?m.y-20:m.y,drawMon,m]);
  L.push([P.y,drawMe],[NPC.y,drawNpc]);L.sort((a,b)=>a[0]-b[0]);for(const e of L)e[1](e[2]);
  for(const s of shots){g.save();g.translate(s.x,s.y);g.rotate(s.a+Math.PI*.75);g.drawImage(IMG.fireball,-26,-30,56,56);g.restore()}
  for(const f of fx)drawFx(f);
}
const mc=$('mini').getContext('2d');let miniBase=null;
function drawMini(){
  const s=3;if(!miniBase){miniBase=document.createElement('canvas');miniBase.width=W*s;miniBase.height=H*s;const x=miniBase.getContext('2d');
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=idx(i,j);x.fillStyle=water[k]?'#5b9cc4':plaza[k]?'#b9b4a4':dirt[k]?'#d9b984':block[k]?(inR(TOWN,i,j)?'#8b887c':'#4c7d3a'):'#8fc065';x.fillRect(i*s,j*s,s,s)}}
  mc.drawImage(miniBase,0,0);const dot=(x,y,r,c)=>{mc.fillStyle=c;mc.beginPath();mc.arc(x/T*s,y/T*s,r,0,7);mc.fill()};
  for(const m of mons)if(!m.dead)dot(m.x,m.y,m.d.boss?5:2,m.d.boss?'#b01818':'#e2483f');dot(NPC.x,NPC.y,3.5,'#ffd83d');dot(P.x,P.y,5,'#fff');dot(P.x,P.y,3.5,'#2468d8');
}

/* ───────── 主迴圈 ───────── */
let now=0,last=0,uiT=0,svT=0;
function step(dt){
  now+=dt;
  if(held&&started&&!P.target&&!P.go){held.t+=dt;if(held.t>.22){held.t=.1;const w=world({clientX:held.cx,clientY:held.cy});if(Math.hypot(w.x-P.x,w.y-P.y)>24)P.path=findPath(P,w.x,w.y)}}
  if(started)stepMe(dt);for(const m of mons)stepMon(m,dt);
  for(let i=shots.length-1;i>=0;i--){const s=shots[i],ty=s.m.y-s.m.d.h/2,dx=s.m.x-s.x,dy=ty-s.y,d=Math.hypot(dx,dy);s.a=Math.atan2(dy,dx);
    if(d<16||s.m.dead){shots.splice(i,1);if(!s.m.dead){fx.push({k:'boom',x:s.x,y:s.y,t:0,l:.35});hitMon(s.m,matk()*2.4,{magic:true})}}else{const v=Math.min(d,520*dt);s.x+=dx/d*v;s.y+=dy/d*v}}
  for(let i=fx.length-1;i>=0;i--)if((fx[i].t+=dt)>fx[i].l)fx.splice(i,1);
  const c=camGoal(),k=1-Math.exp(-dt*9);cam.x+=(c.x-cam.x)*k;cam.y+=(c.y-cam.y)*k;
}
function frame(ts){
  const dt=Math.min(.05,(ts-last)/1000||0);last=ts;
  if($('shade').hidden)step(dt);                // 開視窗時暫停
  draw();uiT+=dt;svT+=dt;if(uiT>.1&&started){uiT=0;ui();drawMini()}if(svT>10){svT=0;save()}
  requestAnimationFrame(frame);
}
function begin(isNew){
  if(isNew)S=fresh();
  try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}
  S.hp=S.hp<=0?maxHp()*.6:Math.min(S.hp,maxHp());S.sp=Math.min(S.sp,maxSp());
  Object.assign(P,freeAt(S.x,S.y)?{x:S.x,y:S.y}:START);for(const m of mons)place(m);
  started=true;document.body.classList.remove('pre');$('title').hidden=true;resize();ui();drawMini();save();
  if(isNew)npc();
}
async function boot(){
  document.body.classList.add('pre');buildMap();Object.assign(P,START);resize();buildBar();
  try{await Promise.all(['tiles','props','hero','slime','wolf','boar','npc','icons','fireball'].map(n=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(IMG[n]=i);i.onerror=()=>no(new Error(n));i.src=`img/${n}.webp`})))}
  catch(e){$('bStart').textContent='圖片載入失敗，請重新整理';return}
  const k=IMG.king=document.createElement('canvas');k.width=IMG.boar.width;k.height=IMG.boar.height;const x=k.getContext('2d');x.drawImage(IMG.boar,0,0);x.globalCompositeOperation='source-atop';x.fillStyle='#5a0a1e66';x.fillRect(0,0,k.width,k.height);
  for(const [k2,n,z] of ZONES)for(let i=0;i<n;i++){const m={k:k2,d:MON[k2],z};place(m);mons.push(m)}
  const has=load();$('bStart').disabled=false;$('bStart').textContent=has?`繼續冒險（${S.lv} 級）`:'開始冒險';$('bNew').hidden=!has;
  $('bStart').onclick=()=>begin(!has);
  let sure=false;$('bNew').onclick=()=>{if(!sure){sure=true;$('bNew').textContent='舊紀錄會消失，再按一次確定'}else begin(true)};
  requestAnimationFrame(frame);
}
boot();
