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
  fur:{n:'狼尾巴',d:'精煉武器的素材',sell:14},
  tusk:{n:'野豬牙',d:'精煉盾牌的素材',sell:26},
  snack:{n:'寵物零食',d:'收服怪物、餵寵物',buy:40},
  ore:{n:'祝福礦石',d:'精煉失敗時保護裝備',buy:500},
};
// img：用哪張圖的格子；換色怪另有自己的圖檔
const MON={
  slime:{img:'slime',n:'史萊姆',lv:1,hp:36,atk:9,def:0,xp:12,z:[3,8],spd:70,aggro:0,cd:1.7,s:.44,h:62,left:1,die:4,drop:[['jelly',.7],['potion',.12]]},
  wolf:{img:'wolf',n:'灰狼',lv:5,hp:130,atk:26,def:4,xp:42,z:[10,22],spd:150,aggro:4.2,cd:1.4,s:.5,h:82,die:4,drop:[['fur',.6],['potion',.2],['mana',.08]]},
  boar:{img:'boar',n:'野豬',lv:9,hp:280,atk:42,def:9,xp:95,z:[20,40],spd:125,aggro:0,cd:1.6,s:.5,h:88,die:3,drop:[['tusk',.6],['potion',.25],['mana',.15]]},
  king:{img:'boar',n:'野豬王',lv:15,hp:3200,atk:78,def:18,xp:1500,z:[600,900],spd:135,aggro:5,cd:1.5,s:1.1,h:190,die:3,boss:1,drop:[['tusk',1],['tusk',1],['tusk',1],['mana',1],['potion',1]]},
  lava:{img:'slime',n:'熔岩史萊姆',lv:11,hp:460,atk:54,def:12,xp:170,z:[30,55],spd:85,aggro:0,cd:1.6,s:.5,h:70,left:1,die:4,drop:[['jelly',1],['jelly',.6],['potion',.3],['mana',.15]]},
  snow:{img:'wolf',n:'雪狼',lv:14,hp:680,atk:70,def:16,xp:260,z:[45,80],spd:160,aggro:4.2,cd:1.3,s:.54,h:88,die:4,drop:[['fur',1],['fur',.5],['potion',.3],['mana',.2]]},
  iron:{img:'boar',n:'鐵甲野豬',lv:17,hp:1050,atk:86,def:28,xp:380,z:[70,120],spd:125,aggro:0,cd:1.6,s:.56,h:98,die:3,drop:[['tusk',1],['tusk',.5],['potion',.35],['mana',.25]]},
  wking:{img:'wolf',n:'暗影狼王',lv:22,hp:9000,atk:106,def:30,xp:6000,z:[2000,2600],spd:165,aggro:5,cd:1.35,s:1.1,h:178,die:4,boss:1,drop:[['fur',1],['fur',1],['fur',1],['mana',1],['potion',1]]},
};
const CARDS={
  slime:{g:'shield',d:'HP +80'},wolf:{g:'sword',d:'爆擊率 +8%'},boar:{g:'shield',d:'防禦 +8'},lava:{g:'sword',d:'攻擊力、魔法 +12%'},
  snow:{g:'shield',d:'閃避 +8%'},iron:{g:'shield',d:'受到的傷害 -10%'},king:{g:'sword',d:'造成傷害的 5% 變成 HP'},wking:{g:'sword',d:'技能冷卻時間 -15%'},
};
const cardName=k=>MON[k].n+'卡片';
const JOBS={
  novice:{n:'初心者',w:'鐵劍',rng:0,d:'',sk:['slash','heal','boots']},
  sword:{n:'劍士',w:'長劍',rng:0,d:'近身戰鬥，血厚防高。推薦力量、體質。',sk:['slash','swordm','charge','magnum','body','shield','boots']},
  mage:{n:'法師',w:'法杖',rng:4.6,d:'遠距離魔法，傷害最高但比較脆弱。推薦智力。',sk:['fire','mpow','ice','thunder','medi','shield','boots']},
  archer:{n:'弓箭手',w:'獵弓',rng:5.6,d:'遠距離射箭，攻擊快、爆擊多。推薦敏捷，再加一些體質和幸運。',sk:['double','aim','knock','rain','eagle','focus','boots']},
  aco:{n:'服事',w:'權杖',rng:0,d:'能補血、加強自己，神聖魔法也很強。推薦智力、體質。',sk:['heal','angel','holy','bless','medi','sanct','boots']},
};
const pc=x=>Math.round(x*100)+'%';
/* 技能表：p=被動；req=[前置技能,等級]；go 回傳文字代表施放失敗 */
const SK={
  slash:{n:'強力斬',sp:6,cd:3,d:L=>`對身邊敵人造成 ${pc(1.6+.25*L)} 傷害`,go:L=>{
    const near=around(P,60);if(!near.length)return'附近沒有敵人';const m=aim(near);swing(m,true);play([1,2,2],.4);for(const o of near)hitMon(o,atk()*(1.6+.25*L))}},
  magnum:{n:'怒爆',sp:16,cd:8,req:['slash',3],d:L=>`火焰爆開，大範圍 ${pc(1.7+.35*L)} 傷害`,go:L=>{
    const near=around(P,120);if(!near.length)return'附近沒有敵人';aim(near);play([1,2,2],.45);fx.push({k:'ring',x:P.x,y:P.y-20,r:175,c:'#ff8a2a',t:0,l:.45});snd('fire');for(const o of near)hitMon(o,atk()*(1.7+.35*L))}},
  charge:{n:'衝鋒',sp:8,cd:7,req:['slash',2],d:L=>`衝向遠處敵人，${pc(1.5+.25*L)} 傷害並暈眩 1.5 秒`,go:L=>{
    const m=pick(6.5);if(!m)return'範圍內沒有敵人';const d=dist(P,m),k=Math.max(0,d-reach(m)+12)/d,x=P.x+(m.x-P.x)*k,y=P.y+(m.y-P.y)*k;if(!clear(P.x,P.y,x,y))return'中間有障礙物';
    P.dash={x,y};play([2],.45);later(Math.hypot(x-P.x,y-P.y)/900,()=>hitMon(m,atk()*(1.5+.25*L),{stun:1.5}))}},
  swordm:{n:'劍術修練',p:1,d:L=>`攻擊力 +${4*L}`},
  body:{n:'強健體魄',p:1,req:['swordm',2],d:L=>`最大 HP +${4*L}%`},
  shield:{n:'守護之盾',sp:15,cd:24,d:L=>`${6+2*L} 秒內受到的傷害減半`,go:L=>{P.buff.shield=6+2*L;snd('heal');play([0],.3)}},
  fire:{n:'火球術',sp:12,cd:3.5,d:L=>`${pc(1.9+.35*L)} 魔法傷害，波及周圍`,go:L=>{
    const m=pick(6.5);if(!m)return'射程內沒有敵人';face(m);play([0,1,2],.45);snd('fire');shoot(m,'fire',()=>{fx.push({k:'boom',x:m.x,y:m.y-m.d.h/2,t:0,l:.35});const p=matk()*(1.9+.35*L);for(const o of around(m,20,m))hitMon(o,p*.5,{magic:1});hitMon(m,p,{magic:1})},.2)}},
  ice:{n:'冰錐術',sp:14,cd:5,req:['fire',2],d:L=>`3 發冰錐，每發 ${pc(.75+.14*L)}，並讓敵人變慢`,go:L=>{
    const m=pick(6.5);if(!m)return'射程內沒有敵人';face(m);play([0,1,2],.6);snd('fire');for(let i=0;i<3;i++)shoot(m,'ice',()=>hitMon(m,matk()*(.75+.14*L),{magic:1,slow:4}),.15+i*.16)}},
  thunder:{n:'雷暴術',sp:24,cd:9,req:['ice',2],d:L=>`大範圍落雷 4 次，每次 ${pc(.7+.14*L)}`,go:L=>{
    const m=pick(6.5);if(!m)return'射程內沒有敵人';face(m);play([0,1,1,2],.8);const c={x:m.x,y:m.y};for(let i=0;i<4;i++)later(.3+i*.24,()=>{fx.push({k:'bolt',x:c.x+rnd(-70,70),y:c.y+rnd(-30,30),t:0,l:.28});snd('crit');for(const o of around(c,70))hitMon(o,matk()*(.7+.14*L),{magic:1})})}},
  mpow:{n:'魔力增幅',p:1,d:L=>`魔法 +${5*L}`},
  medi:{n:'冥想',p:1,d:L=>`最大 SP +${6*L}%，SP 恢復加快`},
  double:{n:'二連矢',sp:7,cd:3,d:L=>`連射 2 箭，每箭 ${pc(1+.16*L)} 傷害`,go:L=>{
    const m=pick(7);if(!m)return'射程內沒有敵人';face(m);play([1,3,1,3],.5);for(let i=0;i<2;i++)shoot(m,'arrow',()=>hitMon(m,atk()*(1+.16*L)),.1+i*.18)}},
  knock:{n:'衝鋒箭',sp:10,cd:6,req:['double',2],d:L=>`${pc(1.8+.3*L)} 傷害，擊退並暈眩 1 秒`,go:L=>{
    const m=pick(7);if(!m)return'射程內沒有敵人';face(m);play([1,1,3],.45);shoot(m,'arrow',()=>{hitMon(m,atk()*(1.8+.3*L),{stun:1});if(!m.dead&&!m.d.boss){const d=dist(m,P)||1;for(let i=0;i<10;i++){const x=m.x+(m.x-P.x)/d*12,y=m.y+(m.y-P.y)/d*12;if(freeAt(x,y)){m.x=x;m.y=y}}}},.2)}},
  rain:{n:'箭雨',sp:20,cd:9,req:['knock',2],d:L=>`大範圍落箭 5 次，每次 ${pc(.5+.12*L)}`,go:L=>{
    const m=pick(7);if(!m)return'射程內沒有敵人';face(m);play([1,3],.5);const c={x:m.x,y:m.y};for(let i=0;i<5;i++)later(.3+i*.18,()=>{for(let j=0;j<4;j++)fx.push({k:'fall',x:c.x+rnd(-95,95),y:c.y+rnd(-45,45),t:0,l:.3});for(const o of around(c,75))hitMon(o,atk()*(.5+.12*L))})}},
  aim:{n:'射術修練',p:1,d:L=>`攻擊力 +${4*L}`},
  eagle:{n:'鷹眼',p:1,req:['aim',2],d:L=>`爆擊率 +${2*L}%，射程變遠`},
  focus:{n:'心神凝聚',sp:14,cd:26,req:['aim',1],d:L=>`15 秒內攻速加快，爆擊率 +${5+3*L}%`,go:L=>{P.buff.focus=15;snd('up');play([0],.35)}},
  heal:{n:'治癒術',sp:12,cd:7,d:L=>`恢復 ${pc(.14+.03*L)} HP，智力越高越有效`,go:L=>{if(S.hp>=maxHp())return'HP 已經全滿';play([3],.5);healUp(Math.round(maxHp()*(.14+.03*L)+S.int*(2+L)))}},
  holy:{n:'聖光彈',sp:11,cd:3,req:['heal',1],d:L=>`遠距離神聖攻擊，${pc(1.8+.35*L)} 魔法傷害`,go:L=>{
    const m=pick(6.5);if(!m)return'射程內沒有敵人';face(m);play([0,1],.45);snd('fire');shoot(m,'holy',()=>{fx.push({k:'ring',x:m.x,y:m.y-m.d.h/2,r:60,c:'#ffe16b',t:0,l:.3});hitMon(m,matk()*(1.8+.35*L),{magic:1})},.2)}},
  bless:{n:'天使祝福',sp:16,cd:30,req:['angel',2],d:L=>`25 秒內攻擊、魔法 +${8+4*L}%，防禦 +${2*L}`,go:L=>{P.buff.bless=25;snd('up');play([3],.6);fx.push({k:'up',t:0,l:1.2})}},
  angel:{n:'天使之護',p:1,d:L=>`防禦 +${3*L}`},
  sanct:{n:'光之領域',sp:26,cd:14,req:['holy',3],d:L=>`5 秒內持續補血，並以 ${pc(.5+.12*L)} 魔法傷害周圍敵人`,go:L=>{play([3],1.2);snd('up');for(let i=0;i<7;i++)later(i*.7,()=>{if(S.hp<=0)return;fx.push({k:'ring',x:P.x,y:P.y-10,r:165,c:'#ffe16b',t:0,l:.6});if(S.hp<maxHp())healUp(Math.round(maxHp()*(.02+.008*L)),1);for(const o of around(P,110))hitMon(o,matk()*(.5+.12*L),{magic:1})})}},
  boots:{n:'疾風步',sp:8,cd:18,d:L=>`${6+2*L} 秒內移動速度提高一半`,go:L=>{P.buff.boots=6+2*L;snd('heal')}},
};
const SKMAX=5, JOBLV=8;
const STATS=[['str','力量','攻擊力 +2'],['agi','敏捷','攻擊速度、閃避提高'],['vit','體質','HP +12、防禦 +1'],['int','智力','魔法 +3、SP +5'],['luk','幸運','爆擊率 +1%']];
const QUESTS=[
  {t:'kill',k:'slime',c:5,n:'打倒史萊姆',s:'城外的史萊姆越來越多了，幫我打倒 5 隻吧！從東邊的城門出去就看得到。',z:80,it:{potion:5},r:'80 金幣、紅色藥水 5 瓶'},
  {t:'item',k:'jelly',c:8,n:'收集史萊姆凝膠',s:'我想用凝膠做黏著劑，帶 8 個來，我就送你一把鐵劍。',z:50,gear:'sword',r:'50 金幣、鐵劍'},
  {t:'kill',k:'wolf',c:6,n:'打倒灰狼',s:'北邊森林的灰狼會主動攻擊旅人。帶好藥水，打倒 6 隻！',z:200,gear:'shield',r:'200 金幣、木盾'},
  {t:'job',k:'',c:1,n:'轉職',s:`你已經很有實力了！升到 ${JOBLV} 級後，去找我旁邊的教官雷恩，選一個職業吧。`,z:300,it:{potion:5,mana:5},r:'300 金幣、紅藍藥水各 5 瓶'},
  {t:'kill',k:'boar',c:8,n:'打倒野豬',s:'南邊丘陵的野豬把田都踩壞了。打倒 8 隻，順便收集野豬牙來精煉盾牌。',z:500,it:{potion:10,mana:5},card:'slime',r:'500 金幣、藥水、史萊姆卡片'},
  {t:'kill',k:'lava',c:8,n:'打倒熔岩史萊姆',s:'東邊星光湖旁出現了紅色的史萊姆，燙得很！打倒 8 隻。',z:800,it:{potion:10,mana:10},r:'800 金幣、紅藍藥水各 10 瓶'},
  {t:'kill',k:'king',c:1,n:'討伐野豬王',s:'野豬王就在東南方的巢穴裡！建議 13 級以上，裝備也先精煉過再去。',z:2000,it:{potion:10,mana:10},card:'lava',r:'2000 金幣、藥水、熔岩史萊姆卡片'},
  {t:'kill',k:'snow',c:10,n:'打倒雪狼',s:'西北邊的雪狼比灰狼兇多了，會成群攻擊。打倒 10 隻！',z:1500,it:{potion:15,mana:10},r:'1500 金幣、紅藥水 15 瓶、藍藥水 10 瓶'},
  {t:'kill',k:'iron',c:10,n:'打倒鐵甲野豬',s:'西南邊的鐵甲野豬皮很硬，魔法比較有效。打倒 10 隻！',z:2000,it:{potion:15,mana:15},card:'iron',r:'2000 金幣、藥水、鐵甲野豬卡片'},
  {t:'kill',k:'wking',c:1,n:'討伐暗影狼王',s:'最後的敵人是西北角的暗影狼王。建議 19 級以上，卡片和技能都準備好再出發！',z:8000,it:{potion:20,mana:20},r:'8000 金幣、勇者稱號'},
];

/* ───────── 地圖 ───────── */
const idx=(x,y)=>y*W+x;
const dirt=new Uint8Array(W*H), block=new Uint8Array(W*H), water=new Uint8Array(W*H), plaza=new Uint8Array(W*H);
const inside=(x,y)=>x>=0&&y>=0&&x<W&&y<H;
const fill=(a,x0,y0,x1,y1,v=1)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(inside(x,y))a[idx(x,y)]=v};
const props=[];                               // {k,x,y(腳底),s}
const TOWN={x0:3,y0:15,x1:20,y1:32}, PLZ={x0:8,y0:20,x1:15,y1:27}, LAKE={x0:49,y0:18,x1:56,y1:25}, DEN={x0:52,y0:36,x1:60,y1:44};
const NPC={x:10.5*T,y:21.9*T,cx:10,cy:21,n:'商人 巴頓',img:'npc',w:76,h:114,open:()=>npc()};
const COACH={x:13.5*T,y:21.9*T,cx:13,cy:21,n:'教官 雷恩',img:'coach',w:92,h:98,open:()=>coach()};
const NPCS=[NPC,COACH];
const START={x:12*T,y:24.5*T};
const inR=(r,x,y,m=0)=>x>=r.x0-m&&x<=r.x1+m&&y>=r.y0-m&&y<=r.y1+m;
const put=(k,x,y,s=1,b=1)=>{props.push({k,x,y,s});if(b)block[idx(Math.floor(x/T),Math.floor((y-1)/T))]=1};

function buildMap(){
  // 道路
  const bend=(v,a)=>Math.round(Math.sin(v*.42+a)*1.1);
  const road=(x0,x1,y,a)=>{for(let x=x0;x<=x1;x++){const o=x<24?0:bend(x,a);fill(dirt,x,y+o,x,y+1+o)}}, lane=(y0,y1,x,a)=>{for(let y=y0;y<=y1;y++){const o=bend(y,a);fill(dirt,x+o,y,x+1+o,y)}};
  road(16,48,23,1); lane(7,41,38,2); road(6,57,6,0); road(6,56,41,3.4);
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
  for(const n of NPCS)block[idx(n.cx,n.cy)]=1;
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
const fresh=()=>({lv:1,xp:0,hp:1e9,sp:1e9,z:100,pts:0,str:1,agi:1,vit:1,int:1,luk:1,bag:{potion:5,mana:2,jelly:0,fur:0,tusk:0,snack:2,ore:0},sword:-1,shield:-1,v:2,job:'novice',sk:{slash:1},skp:0,cards:{},slot:{sword:[null,null],shield:[null,null]},q:0,qn:0,hero:false,pets:[],pet:-1,day:null,ach:{},title:'',st:{kill:{},ref:0,refMax:0,feed:0,daily:0,skill:0,tame:0},x:START.x,y:START.y});
let S=fresh();
const P={x:0,y:0,path:[],face:0,target:null,atk:0,wait:0,walk:0,buff:{},cd:{},hurt:0,idle:0,go:null};
const lv=k=>S.sk[k]||0, card=k=>S.slot[CARDS[k].g].filter(c=>c===k).length, on=k=>P.buff[k]>0;
const maxHp=()=>Math.round((80+S.lv*18+S.vit*12)*(1+.04*lv('body')+.04*petB('iron')))+80*card('slime'), maxSp=()=>Math.round((20+S.lv*4+S.int*5)*(1+.06*lv('medi'))), needXp=()=>Math.round(38*S.lv**1.55);
const boost=()=>(1+.12*card('lava'))*(on('bless')?1.08+.04*lv('bless'):1), weapon=()=>S.sword<0?0:8+S.sword*4;
const atk=()=>Math.round((8+S.lv*2+(S.job==='archer'?S.agi*1.9+S.str*.6:S.str*2)+weapon()+4*lv('swordm')+4*lv('aim'))*boost());
const matk=()=>Math.round((10+S.lv*2+S.int*2.4+(S.job==='mage'||S.job==='aco'?weapon()*.8:0)+5*lv('mpow'))*boost());
const def=()=>Math.floor(S.lv/2)+S.vit+(S.shield<0?0:5+S.shield*3)+3*lv('angel')+8*card('boar')+3*petB('boar')+(on('bless')?2*lv('bless'):0);
const crit=()=>3+S.luk+2*lv('eagle')+8*card('wolf')+(on('focus')?5+3*lv('focus'):0), dodge=()=>Math.min(45,Math.round(S.agi*(S.job==='archer'?.5:.9))+8*card('snow')+2*petB('snow')), aspd=()=>1.05/(1+S.agi*(S.job==='archer'?.018:.03))/(on('focus')?1.35:1);
const range=m=>Math.max(reach(m)+4,JOBS[S.job].rng*T+lv('eagle')*16);
let started=false;
function save(){if(!started)return;S.x=P.x;S.y=P.y;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(!d||!(d.lv>=1))return false;const f=fresh();S={...f,...d,bag:{...f.bag,...d.bag},st:{...f.st,...d.st}};
  if(!d.v){S.v=2;S.skp=S.lv-1;if(S.q>=5)S.q=7;else if(S.q===4)S.q=6;else if(S.q===3)S.q=4;S.hero=false}   // 舊版紀錄：補技能點、對應新任務
  if(!JOBS[S.job])S.job='novice';return true}catch(e){return false}}

/* ───────── 音效 ───────── */
let ac=null,mute=false;try{mute=localStorage.getItem(KEY+'_mute')==='1'}catch(e){}
function snd(k){
  if(mute||!ac)return;const t=ac.currentTime;
  const tone=(f,f2,at,len,type='square',v=.05)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t+at);o.frequency.exponentialRampToValueAtTime(f2,t+at+len);g.gain.setValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0008,t+at+len);o.connect(g).connect(ac.destination);o.start(t+at);o.stop(t+at+len)};
  ({hit:()=>tone(320,90,0,.1),crit:()=>{tone(520,120,0,.14);tone(900,300,0,.1,'triangle')},hurt:()=>tone(160,70,0,.16,'sawtooth',.04),get:()=>{tone(880,880,0,.06,'triangle',.07);tone(1320,1320,.06,.1,'triangle',.07)},
    heal:()=>[523,659,784].forEach((f,i)=>tone(f,f,i*.07,.16,'sine',.09)),fire:()=>tone(180,620,0,.25,'sawtooth',.04),up:()=>[523,659,784,1047].forEach((f,i)=>tone(f,f,i*.1,.24,'triangle',.1)),
    clang:()=>{tone(1900,1500,0,.12,'square',.035);tone(2850,2400,0,.2,'triangle',.06)},bow:()=>tone(700,240,0,.07,'triangle',.06),die:()=>tone(300,50,0,.6,'sawtooth',.05),bad:()=>tone(140,120,0,.12,'square',.04)}[k]||(()=>{}))();
}

/* ───────── 怪物 ───────── */
const mons=[],drops=[],shots=[],fx=[];
const ZONES=[['slime',14,{x0:22,y0:14,x1:43,y1:32}],['wolf',11,{x0:25,y0:3,x1:60,y1:12}],['boar',10,{x0:24,y0:35,x1:49,y1:44}],['king',1,{x0:57,y0:40,x1:57,y1:40}],
  ['lava',9,{x0:45,y0:14,x1:60,y1:31}],['snow',9,{x0:9,y0:3,x1:22,y1:12}],['iron',9,{x0:3,y0:35,x1:21,y1:44}],['wking',1,{x0:6,y0:7,x1:6,y1:7}]];
function place(m){
  for(let i=0;i<60;i++){const z=m.z,x=ri(z.x0,z.x1),y=ri(z.y0,z.y1);if(!free(x,y))continue;m.x=(x+.5)*T;m.y=(y+.5)*T;if(dist(m,P)>5*T)break}
  Object.assign(m,{slow:0,stun:0,hx:m.x,hy:m.y,hp:m.d.hp,st:'idle',path:[],t:rnd(0,3),cd:0,an:rnd(0,9),atk:0,hurt:0,dead:0,rp:0,flip:Math.random()<.5,fade:0});
}
function hitMon(m,power,{magic=0,slow=0,stun=0}={}){
  if(m.dead)return;
  const c=!magic&&Math.random()*100<crit(), dmg=Math.max(1,Math.round(power*rnd(.9,1.1)*(c?1.6:1)-(magic?m.d.def*.5:m.d.def)));
  m.hp-=dmg;m.hurt=.25;m.st='chase';if(slow)m.slow=slow;if(stun)m.stun=m.d.boss?stun*.4:stun;
  if(card('king')&&S.hp>0)S.hp=Math.min(maxHp(),S.hp+dmg*.05*card('king'));
  num(m.x,m.y-m.d.h,dmg,c?'#ffd83d':'#fff',c?1.45:1);snd(c?'crit':'hit');
  if(m.hp<=0)killMon(m);
}
function killMon(m){
  m.dead=.001;m.hp=0;m.path=[];if(P.target===m)P.target=null;
  gainXp(m.d.xp);const z=ri(...m.d.z);S.z+=z;log(`打倒${m.d.n}，經驗 +${m.d.xp}、金幣 +${z}`);
  for(const [k,p] of m.d.drop)if(Math.random()<p){let x=m.x+rnd(-34,34),y=m.y+rnd(-22,26);if(!freeAt(x,y)){x=m.x;y=m.y}drops.push({k,x,y,t:0})}
  if(Math.random()<(m.d.boss?.35:.04))drops.push({k:'c_'+m.k,x:m.x,y:m.y+8,t:0});
  if(Math.random()<(m.d.boss?1:m.k==='iron'?.05:.012))drops.push({k:'ore',x:m.x-20,y:m.y+12,t:0});if(Math.random()<.05)drops.push({k:'snack',x:m.x+20,y:m.y+14,t:0});
  S.st.kill[m.k]=(S.st.kill[m.k]||0)+1;prog('kill',m.k);prog('any');if(m.d.boss)prog('boss');
  const q=QUESTS[S.q];if(q&&q.t==='kill'&&q.k===m.k&&S.qn<q.c){S.qn++;if(S.qn===q.c)questDone()}
  save();ui();
}
const questDone=()=>{banner('任務完成！');log('任務完成，回城找商人巴頓領獎勵','g')};
const questN=q=>q.t==='job'?(S.job==='novice'?0:1):q.t==='item'?Math.min(q.c,S.bag[q.k]):S.qn;
function gainXp(n){
  S.xp+=n;let up=false;
  while(S.xp>=needXp()){S.xp-=needXp();S.lv++;S.pts+=3;S.skp++;up=true;if(S.lv===JOBLV&&S.job==='novice')log('可以轉職了！回城找教官雷恩','g')}
  if(up){S.hp=maxHp();S.sp=maxSp();banner(`升到 ${S.lv} 級！`);log('獲得 3 點能力點、1 點技能點','g');fx.push({k:'up',t:0,l:1.2});snd('up')}
}
function hurtMe(m){
  if(!started||S.hp<=0)return;
  P.idle=0;if(!P.target&&!P.path.length&&!P.go)P.target=m;
  if(Math.random()*100<dodge()){num(P.x,P.y-104,'閃避','#bfe6ff',.8);return}
  let d=Math.max(1,Math.round(m.d.atk*rnd(.9,1.1)-def()));if(on('shield'))d=Math.ceil(d/2);d=Math.max(1,Math.round(d*.9**card('iron')));
  S.hp-=d;P.hurt=.25;num(P.x,P.y-100,d,'#ff7468');snd('hurt');
  if(S.hp<=0){S.hp=0;P.target=P.go=null;P.path=[];snd('die');const lost=Math.floor(S.xp*.05);S.xp-=lost;ui();
    panel('你倒下了',`<p>被${m.d.n}打倒了${lost?`，失去 ${lost} 點經驗`:''}。</p><p>多帶紅色藥水、分配能力點、精煉裝備，再來挑戰。</p><button class="go" data-a="revive">回城復活</button>`,true)}
}
function revive(){queue.length=0;Object.assign(P,START,{path:[],target:null,buff:{},hit:null,dash:null,an:null});petHome();S.hp=Math.ceil(maxHp()*.6);S.sp=Math.max(S.sp,Math.ceil(maxSp()*.4));for(const m of mons)if(m.st==='chase')m.st='home';closePanel();snapCam();save()}

function stepMon(m,dt){
  const d=m.d;m.an+=dt;m.hurt-=dt;m.cd-=dt;m.moving=false;
  if(m.dead){m.dead+=dt;if(m.dead>(d.boss?90:13))place(m);return}
  m.fade=Math.min(1,m.fade+dt*2);
  m.slow-=dt;if(m.stun>0){m.stun-=dt;return}if(m.slow>0)dt*=.5;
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
  if(P.an&&(P.an.t+=dt)>P.an.l)P.an=null;
  P.wait-=dt;P.atk-=dt;P.hurt-=dt;P.moving=false;
  if(S.hp<=0)return;
  P.idle+=dt;const town=inR(TOWN,P.x/T,P.y/T);
  S.hp=Math.min(maxHp(),S.hp+dt*(town?maxHp()*.06:P.idle>5?maxHp()*.012:0));S.sp=Math.min(maxSp(),S.sp+dt*(town?maxSp()*.06:.5+maxSp()*(.012+.003*lv('medi'))));
  const spd=(town?215:195)*(P.buff.boots>0?1.5:1);
  const kx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+padV.x,ky=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+padV.y;
  if(P.dash){const dx=P.dash.x-P.x,dy=P.dash.y-P.y,d=Math.hypot(dx,dy),v=900*dt;if(d<=v){P.x=P.dash.x;P.y=P.dash.y;P.dash=null}else{P.x+=dx/d*v;P.y+=dy/d*v}}
  else if((kx||ky)&&$('shade').hidden){
    P.path=[];P.target=P.go=null;const l=Math.hypot(kx,ky),sx=kx/l*spd*dt,sy=ky/l*spd*dt;
    if(freeAt(P.x+sx,P.y))P.x+=sx;if(freeAt(P.x,P.y+sy))P.y+=sy;P.face=Math.abs(kx)>=Math.abs(ky)*.8?(kx<0?2:3):ky<0?1:0;P.moving=true;
  }else if(P.target){
    const m=P.target;if(m.dead){P.target=null}
    else if(dist(P,m)<=range(m)){
      P.path=[];const dx=m.x-P.x,dy=m.y-P.y;P.face=Math.abs(dx)>Math.abs(dy)*.7?(dx<0?2:3):dy<0?1:0;
      if(P.wait<=0){P.wait=aspd();P.idle=0;strike(m)}
    }else{P.rt=(P.rt||0)-dt;if(P.rt<=0||!P.path.length){P.rt=.25;P.path=findPath(P,m.x,m.y)}P.moving=follow(P,spd,dt)}
  }else{
    P.moving=follow(P,spd,dt);
    if(P.go&&dist(P,P.go)<112){const n=P.go;P.go=null;P.path=[];n.open()}
  }
  if(P.moving)P.walk+=dt*(spd/195);
  for(let i=drops.length-1;i>=0;i--){const o=drops[i];o.t+=dt;if(o.t>.45&&dist(o,P)<62)take(o);else if(o.t>90)drops.splice(i,1)}
}
function take(o){
  const i=drops.indexOf(o);if(i<0)return;drops.splice(i,1);prog('pick');
  if(o.k.startsWith('c_')){const c=o.k.slice(2);S.cards[c]=(S.cards[c]||0)+1;banner(`獲得${cardName(c)}！`);log('可在背包插入裝備','g');snd('up');return save()}
  S.bag[o.k]++;log(`撿到 ${ITEMS[o.k].n}`);snd('get');const q=QUESTS[S.q];if(q&&q.t==='item'&&q.k===o.k&&S.bag[o.k]===q.c)questDone();ui();
}
function swing(m,big){P.atk=.26;P.ang=Math.atan2(m.y-20-(P.y-40),m.x-P.x);fx.push({k:'arc',x:P.x,y:P.y-42,a:P.ang,t:0,l:big?.34:.2,r:big?96:58,big})}
const queue=[];const later=(t,f)=>queue.push({t,f});
const face=m=>{const dx=m.x-P.x,dy=m.y-P.y;P.face=Math.abs(dx)>Math.abs(dy)*.7?(dx<0?2:3):dy<0?1:0;P.left=dx<0};
const play=(f,l)=>{if(S.job!=='novice')P.an={f,l,t:0}};       // 攻擊圖在第 4 列，初心者沒有
const around=(c,r,not)=>mons.filter(m=>!m.dead&&m!==not&&dist(m,c)<r+(m.d.boss?100:55));
const aim=L=>{const m=L.includes(P.target)?P.target:L.sort((a,b)=>dist(a,P)-dist(b,P))[0];if(!P.target)P.target=m;face(m);return m};
const pick=r=>{if(P.target&&!P.target.dead&&dist(P.target,P)<(r+1)*T)return P.target;const m=mons.filter(m=>!m.dead&&dist(m,P)<r*T).sort((a,b)=>dist(a,P)-dist(b,P))[0];if(m)P.target=m;return m};
const shoot=(m,k,f,t=0)=>later(t,()=>{if(!m.dead)shots.push({x:P.x+(m.x<P.x?-26:26),y:P.y-46,m,k,f})});
function strike(m){
  const j=S.job,hold=Math.min(.45,aspd());P.left=m.x<P.x;
  if(j==='archer'){play([1,1,3],hold);shoot(m,'arrow',()=>hitMon(m,atk()),.14);later(.14,()=>snd('bow'))}
  else if(j==='mage'){play([1,2],hold);shoot(m,'bolt',()=>hitMon(m,matk()*.75,{magic:1}),.16)}
  else{swing(m);play(j==='aco'?[2]:[1,2,3],hold);later(.13,()=>hitMon(m,j==='aco'?Math.max(atk(),matk()*.8):atk()))}
}
const bar=()=>JOBS[S.job].sk.filter(k=>!SK[k].p);
function cast(i){
  const k=bar()[i],s=SK[k];if(!s||!started||S.hp<=0||!$('shade').hidden||P.dash)return;
  const no=t=>{log(t,'r');snd('bad')},L=lv(k);
  if(!L)return no(`還沒學會${s.n}，按「技能」學習`);
  if(P.cd[k]>0)return;if(S.sp<s.sp)return no('SP 不夠');
  const e=s.go(L);if(e)return no(e);
  S.sp-=s.sp;P.cd[k]=s.cd*(1-.15*card('wking'));P.wait=Math.max(P.wait,.45);P.idle=0;S.st.skill++;prog('skill');
}
function healUp(n,quiet){n=Math.min(n,Math.ceil(maxHp()-S.hp));S.hp=Math.min(maxHp(),S.hp+n);num(P.x,P.y-100,'+'+n,'#7dff8a');fx.push({k:'heal',t:0,l:.8});if(!quiet)snd('heal')}
function drink(k){
  if(!started||S.hp<=0)return;const bad=t=>{log(t,'r');snd('bad')};
  if(!S.bag[k])return bad(`沒有${ITEMS[k].n}了`);if(P.cd[k]>0)return;
  if(k==='potion'){if(S.hp>=maxHp())return bad('HP 已經全滿');healUp(60)}
  else{if(S.sp>=maxSp())return bad('SP 已經全滿');S.sp=Math.min(maxSp(),S.sp+30);num(P.x,P.y-100,'+30','#8cc8ff');snd('heal')}
  S.bag[k]--;P.cd[k]=1;ui();
}

/* ───────── 介面 ───────── */
const ICON=k=>k==='swordm'?ICON('sword'):`<span class="ic" style="background-position-x:${ATLAS.icons.indexOf(k)*100/(ATLAS.icons.length-1)}%;background-size:${ATLAS.icons.length*100}% 100%"></span>`;
function log(t,c=''){const d=document.createElement('div');d.textContent=t;d.className=c;$('log').append(d);while($('log').children.length>4)$('log').firstChild.remove();setTimeout(()=>d.remove(),6000)}
let bt;function banner(t){$('banner').textContent=t;$('banner').classList.add('on');clearTimeout(bt);bt=setTimeout(()=>$('banner').classList.remove('on'),1800)}
function buildBar(){
  $('skills').innerHTML=bar().map((k,i)=>`<button data-s="${i}" aria-label="${SK[k].n}">${ICON(k)}<u></u><s></s></button>`).join('')+'<span class="gap"></span>'+['potion','mana','snack'].map(k=>`<button data-i="${k}" aria-label="${ITEMS[k].n}">${ICON(k)}<u></u><s></s><small></small></button>`).join('');
  $('skills').querySelectorAll('button').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();b.dataset.i==='snack'?tame():b.dataset.i?drink(b.dataset.i):cast(+b.dataset.s)}));
}
const set=(id,v)=>{const e=$(id);if(e.textContent!==v)e.textContent=v};
function ui(){
  set('lvName',`${S.hero?'勇者・':''}${JOBS[S.job].n} Lv.${S.lv}`);set('zeny',`${S.z} 金幣`);
  const hp=Math.ceil(S.hp),sp=Math.floor(S.sp);
  for(const [k,v,m] of [['hp',hp,maxHp()],['sp',sp,maxSp()],['xp',S.xp,needXp()]]){$(k+'B').style.transform=`scaleX(${clamp(v/m,0,1)})`;set(k+'T',k==='xp'?`經驗 ${Math.floor(v/m*100)}%`:`${k.toUpperCase()} ${v} / ${m}`)}
  set('ptDot',S.pts?String(S.pts):'');set('skDot',S.skp&&canLearn()?String(S.skp):'');
  const q=QUESTS[S.q];$('quest').innerHTML=q?`<b>任務</b> ${q.n} ${questN(q)}/${q.c}${questN(q)>=q.c?'<br>回城找商人領獎勵':''}`:'<b>主線全部完成</b>';if(S.day)$('quest').innerHTML+=`<br><b>每日</b> ${S.day.q.filter(q=>q.n>=q.c).length}/3`;
  $('skills').querySelectorAll('button').forEach(b=>{const k=b.dataset.i,id=k||bar()[b.dataset.s],s=k?{cd:1,sp:0}:SK[id],c=Math.max(0,P.cd[id]||0),lock=!k&&!lv(id);
    b.className=lock?'lock':S.sp<s.sp||k&&!S.bag[k]?'nosp':'';b.children[1].style.transform=`scaleY(${clamp(c/s.cd,0,1)})`;
    const t=lock?'未學':c>1?String(Math.ceil(c)):'';if(b.children[2].textContent!==t)b.children[2].textContent=t;if(k)b.children[3].textContent=S.bag[k];if(k==='snack')b.hidden=!S.bag.snack});
  dayCheck();achCheck();const td=todo();set('menuDot',td.ach+td.day?String(td.ach+td.day):'');
  const x=P.x/T,y=P.y/T,z=inR(TOWN,x,y)?'晨露城':inR(DEN,x,y,1)?'野豬王巢穴':y<13?(x<23?'雪狼谷地':'灰狼森林'):y>33?(x<23?'鐵甲岩地':'野豬丘陵'):x>44?'星光湖畔':'史萊姆草原';set('zone',z);
  const k=mons.find(m=>m.d.boss&&!m.dead&&m.st==='chase');$('boss').classList.toggle('on',!!k);if(k){set('bossN',k.d.n);$('bossB').style.transform=`scaleX(${k.hp/k.d.hp})`}
}
let cur=null,locked=false;
function panel(title,html,lock=false,view=null){
  locked=lock;cur=view;$('panel').innerHTML=`<header><b>${title}</b>${lock?'<span style="height:40px"></span>':'<button data-a="close">關閉</button>'}</header><div class="body">${html}</div>`;$('shade').hidden=false;for(const k in keys)keys[k]=false;
}
function closePanel(){$('shade').hidden=true;cur=null;locked=false;ui()}
const row=(ic,n,d,btn='')=>`<div class="row">${ICON(ic)}<div>${n}<small>${d}</small></div>${btn}</div>`;
const btn=(a,t,dis)=>`<button data-a="${a}"${dis?' disabled':''}>${t}</button>`;
const gearName=k=>(k==='sword'?JOBS[S.job].w:'木盾')+(S[k]>0?` +${S[k]}`:'');
const left=k=>(S.cards[k]||0)-S.slot[CARDS[k].g].filter(c=>c===k).length;   // 沒插上的張數
function bag(){
  const g=['sword','shield'].filter(k=>S[k]>=0).map(k=>row(k,gearName(k),k==='sword'?`攻擊力 +${8+S[k]*4}，已裝備`:`防禦 +${5+S[k]*3}，已裝備`)+
    `<div class="slots">${S.slot[k].map((c,i)=>`<button data-a="slot:${k}:${i}">${c?ICON('c_'+c)+`<span>${cardName(c)}<small>${CARDS[c].d}</small></span>`:'<span>空卡槽<small>點一下插卡片</small></span>'}</button>`).join('')}</div>`).join('');
  const it=Object.keys(ITEMS).filter(k=>S.bag[k]>0).map(k=>row(k,`${ITEMS[k].n} × ${S.bag[k]}`,ITEMS[k].d,k==='potion'||k==='mana'?btn('use:'+k,'使用'):'')).join('');
  const got=Object.keys(CARDS).filter(k=>S.cards[k]).length;
  const cs=Object.keys(CARDS).map(k=>S.cards[k]?row('c_'+k,`${cardName(k)} × ${S.cards[k]}`,`${CARDS[k].d}，${CARDS[k].g==='sword'?'武器用':'盾牌用'}`):`<div class="row off">${ICON('c_'+k)}<div>？？？<small>打倒${MON[k].n}有機會獲得</small></div></div>`).join('');
  panel('背包',row('gold',`${S.z} 金幣`,'向城裡的商人買賣物品')+g+(it||'<p>沒有其他物品。</p>')+`<h3>卡片收集 ${got}/${Object.keys(CARDS).length}</h3>`+cs,false,bag);
}
function slotPick(g,i){
  const own=Object.keys(CARDS).filter(k=>CARDS[k].g===g&&left(k)>0),c=S.slot[g][i];
  panel(`${gearName(g)}的卡槽`,(c?row('c_'+c,cardName(c),CARDS[c].d,btn(`put:${g}:${i}:`,'取下')):'')+(own.map(k=>row('c_'+k,cardName(k),CARDS[k].d,btn(`put:${g}:${i}:${k}`,'插入'))).join('')||`<p>沒有可以插在${g==='sword'?'武器':'盾牌'}上的卡片。打怪有機會掉落。</p>`)+btn('bag','回到背包'),false,()=>slotPick(g,i));
}
function stats(){
  const sum=[['攻擊力',atk()],['魔法',matk()],['防禦',def()],['爆擊率',crit()+'%'],['閃避',dodge()+'%'],['攻擊間隔',aspd().toFixed(2)+' 秒']].map(a=>`<span>${a[0]}<b>${a[1]}</b></span>`).join('');
  panel('能力',`<div class="talk"><span class="ic face" style="background-position-x:${ATLAS.icons.indexOf('j_'+S.job)*100/(ATLAS.icons.length-1)}%;background-size:${ATLAS.icons.length*100}% 100%"></span><p><b>${JOBS[S.job].n}</b> Lv.${S.lv}<br>${JOBS[S.job].d||`${JOBLV} 級可以找教官雷恩轉職。`}</p></div><div class="sum">${sum}</div><h3>可分配點數：${S.pts}</h3>`+
    STATS.map(([k,n,d])=>`<div class="row"><div>${n}　<b>${S[k]}</b><small>${k==='str'&&S.job==='archer'?'攻擊力 +0.6':k==='agi'&&S.job==='archer'?'攻擊力 +1.9、攻速、閃避提高':k==='int'?'魔法 +2.4、SP +5':d}</small></div>${btn('st:'+k,'+1',!S.pts)}</div>`).join(''),false,stats);
}
const reqOk=k=>{const q=SK[k].req;return!q||!JOBS[S.job].sk.includes(q[0])||lv(q[0])>=q[1]};
const canLearn=()=>JOBS[S.job].sk.some(k=>lv(k)<SKMAX&&reqOk(k));
function skills(){
  const all=JOBS[S.job].sk,depth=k=>{const q=SK[k].req;return q&&all.includes(q[0])?1+depth(q[0]):0},out=[];
  const walk=k=>{out.push(k);all.filter(c=>SK[c].req&&SK[c].req[0]===k).forEach(walk)};all.filter(k=>!depth(k)).forEach(walk);
  panel(`${JOBS[S.job].n}的技能樹`,`<h3 style="margin-top:0">可用技能點：${S.skp}</h3>`+out.map(k=>{const s=SK[k],L=lv(k),ok=reqOk(k),q=s.req;
    return`<div class="row tree${L?'':' off'}" style="margin-left:${depth(k)*22}px">${ICON(k)}<div><b>${s.n}</b> ${L}/${SKMAX}${s.p?'（被動）':''}<small>${s.d(Math.max(1,L))}${s.p?'':`，SP ${s.sp}`}${L&&L<SKMAX?`<br>下一級：${s.d(L+1)}`:''}${ok?'':`<br><i>需要 ${SK[q[0]].n} ${q[1]} 級</i>`}</small></div>${L<SKMAX?btn('sk:'+k,L?'升級':'學習',!S.skp||!ok):'<b>最高</b>'}</div>`}).join('')+(S.job==='novice'?`<p style="margin-top:10px">${JOBLV} 級轉職後，技能點會全部退還，換成新職業的技能。</p>`:''),false,skills);
}
let want='';
function coach(){
  const talk=t=>`<div class="talk"><img src="img/coach.webp" alt="教官雷恩"><p>${t}</p></div>`;
  if(S.lv<JOBLV)return panel(COACH.n,talk(`等你升到 ${JOBLV} 級，我就教你成為劍士、法師、弓箭手或服事。現在先去外面練練吧！`),false,coach);
  const first=S.job==='novice',fee=first?0:1000;
  panel(COACH.n,talk(first?'你已經準備好了。選一條路吧！能力點和技能點會全部退還，讓你重新分配。':`想換職業或重新分配點數嗎？收 ${fee} 金幣。你有 ${S.z} 金幣。`)+
    Object.keys(JOBS).filter(j=>j!=='novice').map(j=>row('j_'+j,`<b>${JOBS[j].n}</b>${j===S.job?'（目前）':''}`,JOBS[j].d,btn('job:'+j,want===j?'確定？':j===S.job?'重置':'選擇',S.z<fee))).join(''),false,coach);
}
function setJob(j){
  if(S.job!=='novice')S.z-=1000;
  S.job=j;S.pts=(S.lv-1)*3;for(const [k] of STATS)S[k]=1;S.sk={[JOBS[j].sk[0]]:1};S.skp=S.lv-1;P.cd={};P.buff={};P.an=null;S.hp=maxHp();S.sp=maxSp();buildBar();
  closePanel();banner(`成為${JOBS[j].n}！`);log('記得分配能力點和技能點','g');fx.push({k:'up',t:0,l:1.2});snd('up');const q=QUESTS[S.q];if(q&&q.t==='job')questDone();save();ui();
}
function npc(){
  const q=QUESTS[S.q],ok=q&&questN(q)>=q.c;
  let h=`<div class="talk"><img src="img/npc.webp" alt="商人巴頓"><p>${!q?'你打敗了暗影狼王，是晨露城真正的勇者！':ok?'太厲害了！這是說好的獎勵。':q.s}</p></div>`;
  if(q)h+=`<div class="row"><div><b>${q.n}</b> ${questN(q)}/${q.c}<small>獎勵：${q.r}</small></div></div>`+(ok?'<button class="go" data-a="claim">領取獎勵</button>':'');
  h+=`<h3>購買（你有 ${S.z} 金幣）</h3>`+['potion','mana','snack'].map(k=>row(k,ITEMS[k].n,`${ITEMS[k].d}，每個 ${ITEMS[k].buy} 金幣`,btn('buy:'+k+':1','買 1',S.z<ITEMS[k].buy)+btn('buy:'+k+':5','買 5',S.z<ITEMS[k].buy*5))).join('');
  for(const [k,z] of [['sword',400],['shield',500]])if(S[k]<0)h+=row(k,gearName(k),k==='sword'?`攻擊力 +8，${z} 金幣`:`防禦 +5，${z} 金幣`,btn('gear:'+k+':'+z,'購買',S.z<z));
  const gear=['sword','shield'].filter(k=>S[k]>=0);
  if(gear.length)h+='<h3>精煉裝備</h3>'+row('ore',gear.map(gearName).join('、'),'越高級越強，+7 以上會發光',btn('smith','去精煉'));
  h+='<h3>賣出素材</h3>'+(['jelly','fur','tusk'].filter(k=>S.bag[k]).map(k=>row(k,`${ITEMS[k].n} × ${S.bag[k]}`,`每個 ${ITEMS[k].sell} 金幣`,btn('sell:'+k+':1','賣 1')+btn('sell:'+k+':all','全賣'))).join('')||'<p>目前沒有素材可以賣。</p>');
  panel(NPC.n,h,false,npc);
}
function act(a){
  const [c,k,n,o]=a.split(':');
  if(c==='job'){if(want!==k){want=k;return coach()}want='';return setJob(k)}want='';
  if(c==='bag')return bag();if(c==='slot')return slotPick(k,+n);
  if(c==='put'){if(!o)S.slot[k][n]=null;else if(left(o)>0)S.slot[k][n]=o;S.hp=Math.min(S.hp,maxHp());snd('get');save();return bag()}
  if(c==='sk'&&S.skp>0&&lv(k)<SKMAX&&reqOk(k)){S.skp--;S.sk[k]=lv(k)+1;snd('get')}
  if(c==='close')return closePanel();if(c==='revive')return revive();
  if(c==='use')drink(k);
  if(c==='st'&&S.pts>0){S.pts--;S[k]++}
  if(c==='buy'){const z=ITEMS[k].buy*n;if(S.z>=z){S.z-=z;S.bag[k]+=+n;snd('get')}}
  if(c==='gear'&&S.z>=+n&&S[k]<0){S.z-=+n;S[k]=0;snd('get')}
  if(c==='sell'){const m=n==='all'?S.bag[k]:Math.min(1,S.bag[k]);S.bag[k]-=m;S.z+=m*ITEMS[k].sell;snd('get')}
  if(actMore(c,k,n)==='stop')return ui();
  if(c==='claim'){const q=QUESTS[S.q];if(q&&questN(q)>=q.c){
    if(q.t==='item')S.bag[q.k]-=q.c;S.z+=q.z;for(const i in q.it||{})S.bag[i]+=q.it[i];
    if(q.card)S.cards[q.card]=(S.cards[q.card]||0)+1;if(q.gear){if(S[q.gear]<0)S[q.gear]=0;else{S[q.gear]=Math.min(REFMAX,S[q.gear]+1)}}
    S.q++;S.qn=0;snd('up');if(S.q>=QUESTS.length){S.hero=true;banner('你成為晨露城的勇者！')}else banner('獲得獎勵！')}}
  save();ui();const body=$('panel').querySelector('.body'),st=body?body.scrollTop:0;if(cur){cur();$('panel').querySelector('.body').scrollTop=c==='claim'?0:st}
}
$('panel').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)act(b.dataset.a)});
$('shade').addEventListener('click',e=>{if(e.target===$('shade')&&!locked)closePanel()});
$('bBag').onclick=bag;$('bStat').onclick=stats;$('bSkill').onclick=skills;
$('bMenu').onclick=menu;

/* ───────── 操作 ───────── */
const cv=$('cv'),g=cv.getContext('2d');let VW=0,VH=0,Z=1;const cam={x:0,y:0};
function resize(){const r=Math.min(2.5,devicePixelRatio||1);VW=cv.width=Math.round(innerWidth*r);VH=cv.height=Math.round(innerHeight*r);Z=clamp(Math.min(innerWidth,innerHeight)/7.5,46,document.body.classList.contains('big')?130:76)/T*r;cv._r=r;snapCam()}
const camGoal=()=>{const w=VW/Z,h=VH/Z;return{x:W*T<w?(W*T-w)/2:clamp(P.x-w/2,0,W*T-w),y:H*T<h?(H*T-h)/2:clamp(P.y-40-h/2,0,H*T-h)}};
const snapCam=()=>Object.assign(cam,camGoal());
let held=null;
const world=e=>({x:e.clientX*cv._r/Z+cam.x,y:e.clientY*cv._r/Z+cam.y});
cv.addEventListener('pointerdown',e=>{
  if(!started||S.hp<=0)return;const w=world(e);P.idle=0;
  let m=null,bd=1e9;for(const o of mons){if(o.dead)continue;const hw=o.d.boss?120:46,dx=Math.abs(w.x-o.x),dy=w.y-(o.y-o.d.h/2);if(dx<hw&&Math.abs(dy)<o.d.h/2+16){const d=dx+Math.abs(dy);if(d<bd){bd=d;m=o}}}
  if(m){P.target=m;P.go=null;P.path=[];return}
  for(const n of NPCS)if(Math.abs(w.x-n.x)<48&&w.y<n.y+14&&w.y>n.y-125){P.target=null;P.go=n;P.path=findPath(P,n.x,n.y+50);return}
  P.target=P.go=null;P.path=findPath(P,w.x,w.y);fx.push({k:'tap',x:w.x,y:w.y,t:0,l:.45});held={id:e.pointerId,cx:e.clientX,cy:e.clientY,t:0};
});
addEventListener('pointermove',e=>{if(held&&held.id===e.pointerId){held.cx=e.clientX;held.cy=e.clientY}});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(held&&held.id===e.pointerId)held=null});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='escape'&&!locked&&!$('shade').hidden)return closePanel();if(!started||!$('shade').hidden)return;
  if(/^arrow/.test(k))e.preventDefault();keys[k]=true;if(e.repeat)return;if(k>='1'&&k<='5')cast(+k-1);if(k==='q')drink('potion');if(k==='e')drink('mana');if(k==='b')bag();if(k==='c')stats();if(k==='k')skills()});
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
  const d=m.d,A=ATLAS[d.img],im=IMG[m.k];let r=0,c=0,al=m.fade,y=m.y;
  if(m.dead){const f=Math.floor(m.dead/.16);r=2;c=Math.min(d.die-1,f);al=clamp(2.2-m.dead*1.1,0,1);if(!al)return}
  else if(m.atk>0){r=1;const n=d.left?5:4;c=clamp(Math.floor((.55-m.atk)/.55*n),0,n-1)}
  else if(m.hurt>0&&!m.moving){r=2;c=0}
  else if(d.left)c=Math.floor(m.an*(m.moving?7:3.5))%4;
  else if(m.moving)c=Math.floor(m.an*8)%4;
  shadow(m.x,m.y,(d.boss?86:d.left?27:36));
  if(P.target===m){g.strokeStyle='#ff5b4d';g.lineWidth=3;g.beginPath();g.ellipse(m.x,m.y,d.boss?100:44,d.boss?38:17,0,0,7);g.stroke()}
  if(d.left&&m.moving)y-=Math.abs(Math.sin(m.an*9))*9;
  spr(im,A,c,r,m.x,y+3,d.s,d.left?!m.flip:m.flip,al);
  if(!m.dead&&m.slow>0){g.fillStyle='#9fe0ff88';g.beginPath();g.ellipse(m.x,m.y,d.boss?90:36,d.boss?32:13,0,0,7);g.fill()}
  if(!m.dead&&m.stun>0)for(let i=0;i<3;i++){const a=now*6+i*2.1;g.fillStyle='#ffe14d';g.beginPath();g.arc(m.x+Math.cos(a)*24,m.y-d.h-4+Math.sin(a)*7,4,0,7);g.fill()}
  if(!m.dead&&(P.target===m||m.hp<d.hp)&&!d.boss){const w=52,Y=m.y-d.h-10;g.fillStyle='#1a2136';g.fillRect(m.x-w/2-1,Y-1,w+2,8);g.fillStyle='#6fd45c';g.fillRect(m.x-w/2,Y,w*m.hp/d.hp,6)}
  if(!m.dead&&P.target===m)txt(`${d.n} Lv.${d.lv}`,m.x,m.y-d.h-17,15,S.lv+3<d.lv?'#ff9d8f':'#fff');
}
function drawMe(){
  const A=ATLAS.hero;let x=P.x,y=P.y;
  shadow(x,y,25);
  if(P.buff.boots>0){g.fillStyle='#cfeeff66';for(let i=0;i<3;i++){g.beginPath();g.ellipse(x+Math.sin(now*9+i*2.1)*20,y+2,9,4,0,0,7);g.fill()}}
  if(P.atk>0&&S.job!=='archer'&&S.job!=='mage'){const k=Math.sin(P.atk/.26*Math.PI)*15;x+=Math.cos(P.ang)*k;y+=Math.sin(P.ang)*k}
  // 右走用左走翻面，四個職業的第 4 列是攻擊動作；劍士只挑收劍的格子走路，才不會閃爍
  let r=P.face,flip=false,W4=[0,1,2,3];const j=S.job;
  if(j!=='novice'&&r===3){r=2;flip=true}
  if(j==='sword')W4=[[2,3],[0,2],[1,3]][r];else if(j==='aco'&&r<2)W4=[0,2];
  let f=W4[P.moving?Math.floor(P.walk*(W4.length===2?6:8))%W4.length:0];
  if(P.an){r=3;f=P.an.f[Math.min(P.an.f.length-1,Math.floor(P.an.t/P.an.l*P.an.f.length))];flip=!!P.left&&!(j==='aco'&&f===3)}
  spr(IMG['job_'+j],A,f,r,x,y+3,.46,flip,S.hp<=0?.45:P.hurt>0&&Math.floor(P.hurt*20)%2?.55:1);
  const gl=Math.max(S.sword,S.shield);if(gl>=7){g.fillStyle=gl>=12?'#ff9de0':gl>=10?'#ffd23d':'#8fdcff';for(let i=0;i<(gl>=10?7:4);i++){const q=(now*.6+i*.29)%1,a=i*2.4+now;g.globalAlpha=Math.sin(q*Math.PI)*.9;const z=3+2*Math.sin(q*3);g.save();g.translate(P.x+Math.cos(a)*30,P.y-18-q*62);g.rotate(.785);g.fillRect(-z/2,-z/2,z,z);g.restore()}g.globalAlpha=1}
  if(S.title)txt(titleText(),P.x,P.y-104,14,'#ffe9a8');
  if(on('focus')||on('bless')){g.fillStyle=on('bless')?'#ffe58acc':'#a6f0a0cc';for(let i=0;i<5;i++){const q=(now*.7+i/5)%1;g.globalAlpha=1-q;g.fillRect(P.x+Math.sin(i*2.4)*28-2,P.y-q*84,5,5)}g.globalAlpha=1}
  if(P.buff.shield>0){const a=Math.min(1,P.buff.shield);g.strokeStyle=`rgba(255,221,120,${.85*a})`;g.fillStyle=`rgba(255,236,170,${.2*a})`;g.lineWidth=3;g.beginPath();g.ellipse(P.x,P.y-44,44,56,0,0,7);g.fill();g.stroke()}
}
function drawProp(p){const b=ATLAS.props[p.k],w=b[2]*p.s,h=b[3]*p.s,x=p.l!==undefined?p.l:p.x-w/2;
  if(!p.flat&&p.s>1.2)shadow(p.x,p.y-3,w*.36);
  // 樹擋住主角時變半透明
  if(p.s>1.2&&P.y<p.y&&P.y>p.y-h&&Math.abs(P.x-p.x)<w*.5)g.globalAlpha=.55;
  g.drawImage(IMG.props,b[0],b[1],b[2],b[3],x,p.y-h,w,h);g.globalAlpha=1}
function drawNpc(n){
  shadow(n.x,n.y,28);g.drawImage(IMG[n.img],n.x-n.w/2,n.y-n.h+2,n.w,n.h);txt(n.n,n.x,n.y+20,15,'#ffe9a8');if(!started)return;
  const q=QUESTS[S.q],job=S.job==='novice'&&S.lv>=JOBLV,ok=n===NPC?q&&questN(q)>=q.c:job,dots=n===NPC&&q;
  if(ok||dots)txt(ok?'！':'…',n.x,n.y-n.h-6+Math.sin(now*4)*4,ok?36:26,ok?'#ffd83d':'#fff');
}
function arrow(x,y,a){g.save();g.translate(x,y);g.rotate(a);g.lineWidth=5;g.strokeStyle='#3d2a1c';g.beginPath();g.moveTo(-32,0);g.lineTo(2,0);g.stroke();g.lineWidth=3;g.strokeStyle='#b67a43';g.stroke();g.fillStyle='#e6edf7';g.strokeStyle='#2d2440';g.lineWidth=1.5;g.beginPath();g.moveTo(11,0);g.lineTo(-1,-6);g.lineTo(-1,6);g.closePath();g.fill();g.stroke();g.fillStyle='#e2483f';g.fillRect(-35,-5,9,3.5);g.fillRect(-35,1.5,9,3.5);g.restore()}
function drawFx(f){
  const k=f.t/f.l;
  if(f.k==='num'){const p=Math.min(1,f.t*7);txt(f.txt,f.x,f.y-46*(1-(1-k)**2),24*f.s*(1.5-.5*p),f.c,k>.7?(1-k)/.3:1)}
  else if(f.k==='tap'){g.strokeStyle=`rgba(255,255,255,${1-k})`;g.lineWidth=3;g.beginPath();g.ellipse(f.x,f.y,8+16*k,4+7*k,0,0,7);g.stroke()}
  else if(f.k==='arc'){g.save();g.translate(f.x,f.y);g.rotate(f.a);g.globalAlpha=1-k*k;const e=-1.15+2.5*Math.min(1,k*1.5);
    for(const [w,c] of f.big?[[20,'#ff9d2e'],[11,'#ffe38a'],[4,'#fff']]:[[9,'#cfe6ff'],[4,'#fff']]){g.strokeStyle=c;g.lineWidth=w*(1-k*.6);g.lineCap='round';g.beginPath();g.arc(0,0,f.r,-1.25,e);g.stroke()}g.restore()}
  else if(f.k==='heal'||f.k==='up'){const up=f.k==='up';g.globalAlpha=1-k;g.fillStyle=up?'#ffe58a':'#8dff9c';for(let i=0;i<9;i++){const a=i*.7+f.t*3,r=up?40:26;g.fillRect(P.x+Math.cos(a)*r-3,P.y-8+Math.sin(a)*r*.35-k*100-(i%3)*14,6,6)}
    if(up){g.strokeStyle='#ffe58a';g.lineWidth=5;g.beginPath();g.ellipse(P.x,P.y,30+70*k,11+26*k,0,0,7);g.stroke()}g.globalAlpha=1}
  else if(f.k==='heart'){g.globalAlpha=1-k*k;g.fillStyle='#ff6f91';g.strokeStyle='#fff';g.lineWidth=2;for(let i=0;i<3;i++){const x=f.x+(i-1)*22+Math.sin(f.t*5+i)*4,y=f.y-k*50-(i%2)*14;g.beginPath();g.moveTo(x,y+9);g.bezierCurveTo(x-15,y-2,x-7,y-13,x,y-4);g.bezierCurveTo(x+7,y-13,x+15,y-2,x,y+9);g.fill();g.stroke()}g.globalAlpha=1}
  else if(f.k==='ring'){g.globalAlpha=1-k;g.strokeStyle=f.c;g.lineWidth=14*(1-k)+3;g.beginPath();g.ellipse(f.x,f.y,f.r*(.25+.75*k),f.r*.5*(.25+.75*k),0,0,7);g.stroke();g.globalAlpha=.25*(1-k);g.fillStyle=f.c;g.fill();g.globalAlpha=1}
  else if(f.k==='bolt'){if(!f.p){f.p=[];for(let i=0;i<=7;i++)f.p.push([i===7?0:rnd(-22,22),-300+i*300/7])}g.globalAlpha=1-k;g.lineJoin='round';for(const [w,c] of [[14,'#6fb8ff'],[5,'#fff']]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();f.p.forEach((p,i)=>g[i?'lineTo':'moveTo'](f.x+p[0],f.y+p[1]));g.stroke()}g.fillStyle='#cfe8ff';g.beginPath();g.ellipse(f.x,f.y,34,13,0,0,7);g.fill();g.globalAlpha=1}
  else if(f.k==='fall'){const h=Math.max(0,1-k*1.8);g.globalAlpha=k>.7?(1-k)/.3:1;arrow(f.x-h*50,f.y-h*220,Math.PI*.43);g.globalAlpha=1}
  else if(f.k==='boom'){g.globalAlpha=1-k;for(const [r,c] of [[52,'#ff7a1f'],[36,'#ffc23d'],[18,'#fff6cf']]){g.fillStyle=c;g.beginPath();g.arc(f.x,f.y,r*(.4+.6*k),0,7);g.fill()}g.globalAlpha=1}
}
function draw(){
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#3c6b35';g.fillRect(0,0,VW,VH);
  const px=CH*T*Z,ox=cam.x*Z,oy=cam.y*Z;
  for(let j=Math.max(0,Math.floor(oy/px));j*px<oy+VH&&j*CH<H;j++)for(let i=Math.max(0,Math.floor(ox/px));i*px<ox+VW&&i*CH<W;i++){const a=Math.round(i*px-ox),b=Math.round(j*px-oy);g.drawImage(chunk(i,j),a,b,Math.round((i+1)*px-ox)-a,Math.round((j+1)*px-oy)-b)}
  g.setTransform(Z,0,0,Z,-ox,-oy);
  const x0=cam.x-110,x1=cam.x+VW/Z+110,y0=cam.y-20,y1=cam.y+VH/Z+220,L=[];
  for(const p of props){if(p.y<y0||p.x<x0||p.x>x1)continue;if(p.y>y1)break;p.flat?drawProp(p):L.push([p.y,drawProp,p])}
  // 掉落物：去背圖示直接放在地上，加淡淡的光圈比較好找
  for(const d of drops){const c=d.k.startsWith('c_'),b=c?27:23,y=d.y-Math.abs(Math.sin(Math.min(1,d.t*2.5)*Math.PI))*26-Math.sin(now*3+d.x)*2;g.fillStyle=c?'#ffe16b77':'#ffffff55';g.beginPath();g.ellipse(d.x,d.y+13,b,b*.42,0,0,7);g.fill();g.drawImage(IMG.icons,ATLAS.icons.indexOf(d.k)*112,0,112,112,d.x-b,y-b,b*2,b*2)}
  for(const m of mons)if(m.x>x0-60&&m.x<x1+60&&m.y>y0&&m.y<y1)L.push([m.dead?m.y-20:m.y,drawMon,m]);
  if(started&&myPet())L.push([pet.y,drawPet]);
  L.push([P.y,drawMe],...NPCS.map(n=>[n.y,drawNpc,n]));L.sort((a,b)=>a[0]-b[0]);for(const e of L)e[1](e[2]);
  for(const s of shots){
    if(s.k==='arrow'){arrow(s.x,s.y,s.a);continue}
    if(s.k==='snack'){g.save();g.translate(s.x,s.y);g.rotate(now*9);g.drawImage(IMG.icons,ATLAS.icons.indexOf('snack')*112,0,112,112,-17,-17,34,34);g.restore();continue}
    if(s.k==='fire'||s.k==='ice'){const z=s.k==='ice'?20:28;g.save();g.translate(s.x,s.y);g.rotate(s.a+Math.PI*.75);g.drawImage(s.k==='ice'?IMG.iceball:IMG.fireball,-z,-z,z*2,z*2);g.restore();continue}
    const h=s.k==='holy';for(const [r,c] of h?[[20,'#ffe16b55'],[12,'#ffe58a'],[6,'#fff']]:[[16,'#6fc8ff55'],[9,'#7fd4ff'],[4,'#fff']]){g.fillStyle=c;g.beginPath();g.arc(s.x,s.y,r,0,7);g.fill()}
  }
  for(const f of fx)drawFx(f);
}
const mc=$('mini').getContext('2d');let miniBase=null;
function drawMini(){
  const s=3;if(!miniBase){miniBase=document.createElement('canvas');miniBase.width=W*s;miniBase.height=H*s;const x=miniBase.getContext('2d');
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=idx(i,j);x.fillStyle=water[k]?'#5b9cc4':plaza[k]?'#b9b4a4':dirt[k]?'#d9b984':block[k]?(inR(TOWN,i,j)?'#8b887c':'#4c7d3a'):'#8fc065';x.fillRect(i*s,j*s,s,s)}}
  mc.drawImage(miniBase,0,0);const dot=(x,y,r,c)=>{mc.fillStyle=c;mc.beginPath();mc.arc(x/T*s,y/T*s,r,0,7);mc.fill()};
  for(const m of mons)if(!m.dead)dot(m.x,m.y,m.d.boss?5:2,m.d.boss?'#b01818':'#e2483f');for(const n of NPCS)dot(n.x,n.y,3.5,'#ffd83d');dot(P.x,P.y,5,'#fff');dot(P.x,P.y,3.5,'#2468d8');
}

/* ───────── 主迴圈 ───────── */
let now=0,last=0,uiT=0,svT=0;
function step(dt){
  now+=dt;
  if(held&&started&&!P.target&&!P.go){held.t+=dt;if(held.t>.22){held.t=.1;const w=world({clientX:held.cx,clientY:held.cy});if(Math.hypot(w.x-P.x,w.y-P.y)>24)P.path=findPath(P,w.x,w.y)}}
  if(started){stepMe(dt);petStep(dt)}for(let i=queue.length-1;i>=0;i--)if((queue[i].t-=dt)<=0)queue.splice(i,1)[0].f();for(const m of mons)stepMon(m,dt);
  for(let i=shots.length-1;i>=0;i--){const s=shots[i],ty=s.m.y-s.m.d.h/2,dx=s.m.x-s.x,dy=ty-s.y,d=Math.hypot(dx,dy);s.a=Math.atan2(dy,dx);
    if(d<16||s.m.dead){shots.splice(i,1);if(!s.m.dead)s.f()}else{const v=Math.min(d,(s.k==='arrow'?900:560)*dt);s.x+=dx/d*v;s.y+=dy/d*v}}
  for(let i=fx.length-1;i>=0;i--)if((fx[i].t+=dt)>fx[i].l)fx.splice(i,1);
  const c=camGoal(),k=1-Math.exp(-dt*9);cam.x+=(c.x-cam.x)*k;cam.y+=(c.y-cam.y)*k;
}
function frame(ts){
  const dt=Math.min(.05,(ts-last)/1000||0);last=ts;pollPad(dt);
  if($('shade').hidden)step(dt);                // 開視窗時暫停
  draw();uiT+=dt;svT+=dt;if(uiT>.1&&started){uiT=0;ui();drawMini()}if(svT>10){svT=0;save()}
  requestAnimationFrame(frame);
}
function begin(isNew){
  if(isNew)S=fresh();
  try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}
  S.hp=S.hp<=0?maxHp()*.6:Math.min(S.hp,maxHp());S.sp=Math.min(S.sp,maxSp());
  Object.assign(P,freeAt(S.x,S.y)?{x:S.x,y:S.y}:START);for(const m of mons)place(m);petHome();
  buildBar();started=true;document.body.classList.remove('pre');$('title').hidden=true;resize();ui();drawMini();save();
  if(isNew)npc();
}
async function boot(){
  document.body.classList.add('pre');buildMap();Object.assign(P,START);resize();
  try{await Promise.all(['tiles','props','slime','wolf','boar','lava','snow','iron','king','wking','npc','coach','icons','fireball','iceball',...Object.keys(JOBS).map(j=>'job_'+j)].map(n=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(IMG[n]=i);i.onerror=()=>no(new Error(n));i.src=`img/${n}.webp`})))}
  catch(e){$('bStart').textContent='圖片載入失敗，請重新整理';return}
  for(const [k2,n,z] of ZONES)for(let i=0;i<n;i++){const m={k:k2,d:MON[k2],z};place(m);mons.push(m)}
  const has=load();$('bStart').disabled=false;$('bStart').textContent=has?`繼續冒險（${S.lv} 級${JOBS[S.job].n}）`:'開始冒險';$('bNew').hidden=!has;
  $('bStart').onclick=()=>begin(!has);
  let sure=false;$('bNew').onclick=()=>{if(!sure){sure=true;$('bNew').textContent='舊紀錄會消失，再按一次確定'}else begin(true)};
  requestAnimationFrame(frame);
}
boot();
