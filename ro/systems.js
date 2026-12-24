'use strict';
/* 寵物、成就、每日任務、精煉、選單。這個檔案先載入，內容都是等遊戲開始後才呼叫 game.js 的東西 */

/* ───────── 寵物 ───────── */
const PETS={
  slime:{d:L=>`每 5 秒恢復 ${1+L}% HP`},
  wolf:{hit:1,d:L=>`一起攻擊，傷害是你的 ${20+8*L}%`},
  boar:{d:L=>`防禦 +${3*L}`},
  lava:{hit:1,d:L=>`一起攻擊，傷害是你的 ${26+9*L}%`},
  snow:{d:L=>`閃避 +${2*L}%`},
  iron:{d:L=>`最大 HP +${4*L}%`},
};
const LOVE=['陌生','普通','友好','親密','最好的朋友'];
const pet={x:0,y:0,path:[],an:0,t:0,cd:0,atk:0,rt:0,flip:false,face:0};
const myPet=()=>S.pets[S.pet]||null, loveLv=p=>Math.min(5,1+Math.floor(p.love/25));
const petB=k=>{const p=myPet();return p&&p.k===k&&p.food>0?loveLv(p):0};
const petHome=()=>Object.assign(pet,{x:P.x-30,y:P.y+6,path:[]});
function tame(){
  const no=t=>{log(t,'r');snd('bad')};
  if(!S.bag.snack)return no('沒有寵物零食，可以向商人購買');
  const m=P.target&&!P.target.dead&&dist(P.target,P)<6*T?P.target:mons.filter(m=>!m.dead&&dist(m,P)<5*T).sort((a,b)=>dist(a,P)-dist(b,P))[0];
  if(!m)return no('附近沒有怪物可以餵');
  if(!PETS[m.k])return no(`${m.d.n}不肯吃零食`);
  if(S.pets.some(p=>p.k===m.k))return no(`你已經有${m.d.n}寵物了`);
  S.bag.snack--;P.target=null;P.idle=0;ui();
  shoot(m,'snack',()=>{
    const p=(.12+.68*(1-m.hp/m.d.hp))*(S.lv<m.d.lv?.5:1);
    if(Math.random()<p){
      m.dead=3;m.hp=0;m.path=[];S.pets.push({k:m.k,love:0,food:80});S.pet=S.pets.length-1;Object.assign(pet,{x:m.x,y:m.y,path:[]});S.st.tame++;
      banner(`${m.d.n}成為你的寵物！`);log('在「選單」可以餵食和更換寵物','g');fx.push({k:'heart',x:m.x,y:m.y-40,t:0,l:1.4});snd('up');save();
    }else{num(m.x,m.y-m.d.h,'不要！','#ffb3ab',.9);m.st='chase';log(`馴服失敗。先把 HP 打低一點，成功率更高`,'r');snd('bad')}
  });
}
function feed(){
  const p=myPet();if(!p||!S.bag.snack||p.food>90)return;
  S.bag.snack--;p.food=Math.min(100,p.food+40);const a=loveLv(p);p.love=Math.min(100,p.love+8);S.st.feed++;prog('feed');snd('heal');
  fx.push({k:'heart',x:pet.x,y:pet.y-40,t:0,l:1.4});if(loveLv(p)>a){banner(`親密度提升：${LOVE[loveLv(p)-1]}！`);snd('up')}
}
function petStep(dt){
  const p=myPet();if(!p||S.hp<=0)return;const d=MON[p.k];
  pet.an+=dt;pet.t+=dt;pet.cd-=dt;pet.atk-=dt;pet.rt-=dt;pet.moving=false;
  const was=p.food;p.food=Math.max(0,p.food-dt/11);if(p.food>0)p.love=Math.min(100,p.love+dt/50);
  if(was>20&&p.food<=20)log('寵物肚子餓了，去選單餵牠吧','r');if(was>0&&!p.food)log('寵物太餓，暫時不幫忙了','r');
  const L=p.food>0?loveLv(p):0;
  if(p.k==='slime'&&L&&pet.t>5){pet.t=0;if(S.hp<maxHp()&&S.hp>0)healUp(Math.round(maxHp()*(1+L)/100),1)}
  if(dist(pet,P)>8*T||!freeAt(pet.x,pet.y))petHome();
  if(pet.atk>0)return;
  const go=(x,y,s)=>{if(pet.rt<=0||!pet.path.length){pet.rt=.3;pet.path=findPath(pet,x,y)}pet.moving=follow(pet,s,dt)};
  const m=P.target;
  if(L&&PETS[p.k].hit&&m&&!m.dead&&dist(m,P)<6.5*T){
    if(dist(pet,m)<reach(m)){pet.path=[];pet.flip=m.x<pet.x;if(pet.cd<=0){pet.cd=1.5;pet.atk=.45;const pw=Math.max(atk(),matk())*(p.k==='wolf'?.2+.08*L:.26+.09*L);later(.2,()=>hitMon(m,pw+m.d.def*.5))}}
    else go(m.x,m.y,250);return;
  }
  const o=L&&drops.filter(o=>o.t>.5&&dist(o,P)<5.5*T).sort((a,b)=>dist(a,pet)-dist(b,pet))[0];
  if(o){if(dist(o,pet)<40){pet.path=[];take(o)}else go(o.x,o.y,250);return}
  if(dist(pet,P)>78){const b=P.face===2?1:-1;go(P.x+b*46,P.y+8,dist(pet,P)>200?330:P.moving?215*(on('boots')?1.5:1):130)}else pet.path=[];
}
function drawPet(){
  const p=myPet(),d=MON[p.k],s=d.s*.62;let r=0,c=0,y=pet.y;shadow(pet.x,pet.y,d.left?18:23);
  if(pet.atk>0){r=1;const n=d.left?5:4;c=clamp(Math.floor((.45-pet.atk)/.45*n),0,n-1)}else if(d.left)c=Math.floor(pet.an*(pet.moving?7:3))%4;else if(pet.moving)c=Math.floor(pet.an*8)%4;
  if(d.left&&pet.moving)y-=Math.abs(Math.sin(pet.an*9))*8;
  spr(IMG[p.k],ATLAS[d.img],c,r,pet.x,y+2,s,d.left?!pet.flip:pet.flip);
  // 綠色名字：和同種的敵人區分開來
  txt(p.food<=20?'肚子餓…':'我的'+d.n,pet.x,pet.y-d.h*.62-6,13,p.food<=20?'#ffd9a0':'#a9f59a');
}
function petPanel(){
  const cur=myPet();
  panel('寵物',`<p>打低怪物的 HP，再丟「寵物零食」就有機會收服。寵物會幫你撿東西，還有各自的能力。零食剩 ${S.bag.snack} 個。</p>`+
    btn('tame','對附近的怪物丟零食',!S.bag.snack)+
    (cur?`<h3>跟隨中</h3>`+row('c_'+cur.k,`<b>${MON[cur.k].n}</b>　${LOVE[loveLv(cur)-1]}`,PETS[cur.k].d(loveLv(cur)))+meter('親密度',cur.love)+meter('飽足度',cur.food)+`<div class="two">${btn('feed',cur.food>90?'吃飽了':'餵零食',!S.bag.snack||cur.food>90)}${btn('pet:-1','讓牠休息')}</div>`:'')+
    '<h3>寵物收集 '+S.pets.length+'/'+Object.keys(PETS).length+'</h3>'+Object.keys(PETS).map(k=>{const i=S.pets.findIndex(p=>p.k===k),p=S.pets[i];
      return p?row('c_'+k,MON[k].n+`　${LOVE[loveLv(p)-1]}`,PETS[k].d(loveLv(p)),i===S.pet?'<b>跟隨中</b>':btn('pet:'+i,'帶出門')):`<div class="row off">${ICON('c_'+k)}<div>${MON[k].n}<small>${PETS[k].d(1)}</small></div></div>`}).join(''),false,petPanel);
}
const meter=(n,v,m=100)=>`<div class="meter"><span>${n}</span><i><b style="width:${clamp(v/m*100,0,100)}%"></b></i><span>${Math.floor(v)}/${m}</span></div>`;

/* ───────── 每日任務 ───────── */
const today=()=>{const d=new Date();return`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`};
const DAILY={kill:q=>`打倒${MON[q.k].n}`,any:()=>'打倒任何怪物',skill:()=>'使用技能',pick:()=>'撿起掉落物',ref:()=>'精煉裝備',feed:()=>'餵寵物',boss:()=>'打倒一隻頭目'};
function dayCheck(){
  const d=today();if(S.day&&S.day.d===d)return;
  let h=0;for(const c of d)h=Math.imul(h,31)+c.charCodeAt(0)|0;const pickOne=a=>{h=Math.imul(h^h>>>13,1597334677)|0;return a[(h>>>8)%a.length]};
  const ks=Object.keys(MON).filter(k=>!MON[k].boss&&MON[k].lv<=S.lv+1).slice(-3);
  const q=[{t:'kill',k:pickOne(ks),c:12},pickOne([{t:'any',c:25},{t:'skill',c:25},{t:'pick',c:15}])],last=[];
  if(S.sword>=0||S.shield>=0)last.push({t:'ref',c:1});if(S.pets.length)last.push({t:'feed',c:1});if(S.lv>=14)last.push({t:'boss',c:1});if(!last.length)last.push({t:q[1].t==='pick'?'any':'pick',c:15});
  q.push(pickOne(last));S.day={d,all:false,q:q.map(o=>({...o,n:0,got:false}))};
}
function prog(t,k){if(!S.day)return;for(const q of S.day.q)if(q.t===t&&(!q.k||q.k===k)&&q.n<q.c&&++q.n===q.c){log(`每日任務完成：${DAILY[q.t](q)}`,'g');snd('up')}}
const dayPay=()=>({z:60+S.lv*25,x:Math.round(needXp()*.12)});
function daily(){
  dayCheck();const r=dayPay(),done=S.day.q.every(q=>q.got);
  panel('每日任務',`<p>每天換三個新任務。打開這裡就能領獎，不用回城。</p>`+S.day.q.map((q,i)=>`<div class="row"><div><b>${DAILY[q.t](q)}</b>${meter('',q.n,q.c)}<small>${r.z} 金幣、${r.x} 經驗</small></div>${q.got?'<b>已領取</b>':btn('day:'+i,'領取',q.n<q.c)}</div>`).join('')+
    `<h3>三個都完成</h3>`+row('ore','祝福礦石 × 2、寵物零食 × 2','祝福礦石可以保護精煉',S.day.all?'<b>已領取</b>':btn('dayall','領取',!done))+`<p style="margin-top:10px">累計完成 ${S.st.daily} 天</p>`,false,daily);
}

/* ───────── 成就 ───────── */
const kills=()=>Object.values(S.st.kill).reduce((a,b)=>a+b,0), kn=k=>S.st.kill[k]||0;
const ACH=[
  {id:'k1',n:'初試身手',d:'打倒 10 隻怪物',v:kills,c:10,z:100},
  {id:'k2',n:'怪物獵人',d:'打倒 200 隻怪物',v:kills,c:200,z:1000,t:'怪物獵人'},
  {id:'k3',n:'千隻斬',d:'打倒 1000 隻怪物',v:kills,c:1000,z:5000,t:'千隻斬'},
  {id:'sl',n:'史萊姆剋星',d:'打倒 100 隻史萊姆',v:()=>kn('slime')+kn('lava'),c:100,z:800,t:'史萊姆剋星'},
  {id:'wf',n:'馴狼人',d:'打倒 100 隻狼',v:()=>kn('wolf')+kn('snow'),c:100,z:1200,t:'馴狼人'},
  {id:'bo',n:'野豬騎士',d:'打倒 100 隻野豬',v:()=>kn('boar')+kn('iron'),c:100,z:1200,t:'野豬騎士'},
  {id:'b1',n:'擊敗野豬王',d:'討伐野豬王',v:()=>Math.max(kn('king'),S.q>6?1:0),c:1,z:1000,t:'野豬王終結者'},
  {id:'b2',n:'擊敗暗影狼王',d:'討伐暗影狼王',v:()=>Math.max(kn('wking'),S.hero?1:0),c:1,z:3000,t:'晨露城勇者'},
  {id:'jb',n:'新的道路',d:'完成轉職',v:()=>S.job==='novice'?0:1,c:1,z:300},
  {id:'l1',n:'小有名氣',d:'升到 10 級',v:()=>S.lv,c:10,z:500},
  {id:'l2',n:'身經百戰',d:'升到 25 級',v:()=>S.lv,c:25,z:4000,t:'身經百戰'},
  {id:'c1',n:'第一張卡片',d:'收集 1 種卡片',v:()=>Object.keys(S.cards).length,c:1,z:300},
  {id:'c2',n:'卡片大師',d:'收集全部 8 種卡片',v:()=>Object.keys(S.cards).length,c:8,z:8000,t:'卡片大師'},
  {id:'p1',n:'新朋友',d:'收服 1 隻寵物',v:()=>S.pets.length,c:1,z:300},
  {id:'p2',n:'寵物專家',d:'收服全部 6 種寵物',v:()=>S.pets.length,c:6,z:5000,t:'寵物專家'},
  {id:'p3',n:'最好的朋友',d:'把一隻寵物養到最高親密度',v:()=>Math.max(0,...S.pets.map(loveLv)),c:5,z:3000,t:'寵物的好朋友'},
  {id:'r1',n:'發光的裝備',d:'把裝備精煉到 +7',v:()=>Math.max(S.st.refMax,S.sword,S.shield,0),c:7,z:1000},
  {id:'r2',n:'傳說工匠',d:'把裝備精煉到 +12',v:()=>Math.max(S.st.refMax,S.sword,S.shield,0),c:12,z:8000,t:'傳說工匠'},
  {id:'dy',n:'每日一練',d:'完成 7 天每日任務',v:()=>S.st.daily,c:7,z:3000,t:'勤勞冒險家'},
];
function achCheck(){for(const a of ACH)if(!S.ach[a.id]&&a.v()>=a.c){S.ach[a.id]=1;log(`達成成就「${a.n}」，到選單領獎`,'g');snd('up')}}
const todo=()=>({ach:ACH.filter(a=>S.ach[a.id]===1).length,day:S.day?S.day.q.filter(q=>q.n>=q.c&&!q.got).length+(!S.day.all&&S.day.q.every(q=>q.got)?1:0):0});
function achPanel(){
  achCheck();const list=[...ACH].sort((a,b)=>(S.ach[a.id]===1?0:S.ach[a.id]?2:1)-(S.ach[b.id]===1?0:S.ach[b.id]?2:1)),got=ACH.filter(a=>S.ach[a.id]).length,ts=ACH.filter(a=>a.t&&S.ach[a.id]===2);
  panel(`成就 ${got}/${ACH.length}`,(ts.length?`<h3 style="margin-top:0">頭上的稱號</h3><div class="chips">${btn('ttl:','不顯示',!S.title)}${ts.map(a=>btn('ttl:'+a.id,a.t,S.title===a.id)).join('')}</div>`:'')+
    list.map(a=>`<div class="row${S.ach[a.id]===2?' off':''}"><div><b>${a.n}</b><small>${a.d}，獎勵 ${a.z} 金幣${a.t?`、稱號「${a.t}」`:''}</small>${S.ach[a.id]===2?'':meter('',Math.min(a.c,a.v()),a.c)}</div>${S.ach[a.id]===2?'<b>已領取</b>':btn('ach:'+a.id,'領取',S.ach[a.id]!==1)}</div>`).join(''),false,achPanel);
}
const titleText=()=>{const a=ACH.find(a=>a.id===S.title);return a?a.t:''};

/* ───────── 精煉 ───────── */
const REFMAX=15, REFP=[100,100,100,100,80,70,60,55,50,45,40,35,30,25,20];
const refCost=k=>{const n=S[k];return{z:n<7?60*(n+1):180*(n+1),m:n+1,mat:k==='sword'?'fur':'tusk',p:REFP[n]}};
let smithing=null,smithMsg='';
const canRef=(k,ore)=>{if(S[k]<0||S[k]>=REFMAX)return false;const c=refCost(k);return S.z>=c.z&&S.bag[c.mat]>=c.m&&(!ore||S.bag.ore>0)};
function refine(k,ore){
  if(smithing||!canRef(k,ore))return;
  const c=refCost(k),n=S[k],ok=Math.random()*100<c.p+(ore?10:0);S.z-=c.z;S.bag[c.mat]-=c.m;if(ore)S.bag.ore--;
  // 結果先算好並存檔，動畫只是演出
  if(ok)S[k]++;else if(n>=4&&!ore)S[k]--;S.st.ref++;S.st.refMax=Math.max(S.st.refMax,S[k]);prog('ref');save();
  smithing={k,n};smithMsg='';smith();let i=0;
  const hit=()=>{snd('clang');const e=$('anvil');if(e){e.classList.remove('hit');void e.offsetWidth;e.classList.add('hit')}
    if(++i<3)setTimeout(hit,380);else setTimeout(()=>{smithing=null;smithMsg=ok?`<b class="ok">精煉成功！${gearName(k)}</b>`:n>=4&&!ore?`<b class="no">失敗了，降為 ${gearName(k)}</b>`:`<b class="no">失敗了${ore?'，祝福礦石保護了裝備':'，裝備沒有損壞'}</b>`;
      snd(ok?'up':'die');if(cur===smith){smith();const e=$('anvil');if(e)e.classList.add(ok?'win1':'lose1')}else banner(ok?'精煉成功！':'精煉失敗')},420)};hit();
}
function smith(){
  const g=['sword','shield'].filter(k=>S[k]>=0),show=smithing?smithing.k:g[0],lvTxt=smithing?`+${smithing.n} → ？`:smithMsg||'選擇要精煉的裝備';
  panel('精煉',`<div id="anvil">${ICON(smithKey||show)}<p>${lvTxt}</p></div><p>+4 以前一定成功。之後失敗會降 1 級，用祝福礦石可以保護裝備，成功率還會多 10%。</p>`+
    g.map(k=>{smithKey=smithKey||k;if(S[k]>=REFMAX)return row(k,gearName(k),'已經精煉到最高！');const c=refCost(k),b=smithing&&true;
      return`<div class="row">${ICON(k)}<div><b>${smithing&&smithing.k===k?gearName(k).replace(/ \+\d+$/,''):`${gearName(k)} → +${S[k]+1}`}</b><small>${c.z} 金幣（有 ${S.z}）、${ITEMS[c.mat].n} ${S.bag[c.mat]}/${c.m}</small><small>成功率 ${smithing?'…':c.p+'%'}</small></div></div><div class="two">${btn('ref:'+k,'精煉',b||!canRef(k))}${btn('refo:'+k,`加礦石精煉（${S.bag.ore}）`,b||S[k]<4||!canRef(k,1))}</div>`}).join('')+
    `<h3>祝福礦石</h3>`+row('ore',`祝福礦石 × ${S.bag.ore}`,'每日任務、頭目掉落，或用 500 金幣購買',btn('buy:ore:1','買 1',smithing||S.z<ITEMS.ore.buy)),false,smith);
}
let smithKey='';

/* ───────── 選單 ───────── */
let bigMode='auto';try{bigMode=localStorage.getItem('yuge_ro_save_v1_big')||'auto'}catch(e){}
const isBig=()=>bigMode==='1'||bigMode==='auto'&&padOn&&innerWidth>=1100;
function setBig(){const b=isBig();if(document.body.classList.toggle('big',b)!==setBig.was){setBig.was=b;resize()}}
function menu(){
  const t=todo(),dot=n=>n?`<em>${n}</em>`:'',full=document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen;
  panel('選單',`<div class="grid">${[['pets','寵物',0],['daily','每日任務',t.day],['ach','成就',t.ach],['bag','背包',0],['stats','能力',S.pts],['skills','技能',S.skp&&canLearn()?S.skp:0]].map(([a,n,c])=>`<button data-a="open:${a}">${n}${dot(c)}</button>`).join('')}</div>
    <h3>設定</h3><div class="row"><div>音效</div>${btn('mute',mute?'已關閉':'已開啟')}</div><div class="row"><div>電視大字模式<small>坐遠一點也看得清楚</small></div>${btn('big',isBig()?'已開啟':'已關閉')}</div>${full?`<div class="row"><div>全螢幕</div>${btn('full',document.fullscreenElement?'離開':'進入')}</div>`:''}
    <h3>操作方式</h3><div class="keys"><b>手把</b><span>左搖桿移動，A 攻擊或對話，B 喝紅藥水，LT 喝藍藥水</span><span>X、Y、RB、LB、RT 是技能 1 到 5</span><span>右搖桿換目標，START 選單，SELECT 背包</span><b>鍵盤</b><span>WASD 或方向鍵移動，Enter 攻擊或對話</span><span>1～5 技能，Q、E 藥水，M 選單</span><b>電視遙控器</b><span>方向鍵移動和選擇，確定鍵攻擊</span></div>`,false,menu);
}
const OPEN={pets:()=>petPanel(),daily:()=>daily(),ach:()=>achPanel(),bag:()=>bag(),stats:()=>stats(),skills:()=>skills()};
/* 新系統的按鈕動作；有處理就回傳 true */
function actMore(c,k,n){
  if(c==='open'){OPEN[k]();return'stop'}
  if(c==='mute'){mute=!mute;try{localStorage.setItem(KEY+'_mute',mute?'1':'0')}catch(e){}}
  else if(c==='big'){bigMode=isBig()?'0':'1';try{localStorage.setItem(KEY+'_big',bigMode)}catch(e){}setBig()}
  else if(c==='full'){const d=document,e=d.documentElement;try{const r=d.fullscreenElement?d.exitFullscreen():(e.requestFullscreen||e.webkitRequestFullscreen).call(e);if(r&&r.catch)r.catch(()=>banner('這個瀏覽器不能全螢幕'))}catch(x){}}
  else if(c==='tame'){closePanel();tame();return'stop'}
  else if(c==='feed')feed();
  else if(c==='pet'){S.pet=+k;petHome();snd('get')}
  else if(c==='day'){const q=S.day.q[k],r=dayPay();if(q&&q.n>=q.c&&!q.got){q.got=true;S.z+=r.z;gainXp(r.x);snd('get')}}
  else if(c==='dayall'){if(!S.day.all&&S.day.q.every(q=>q.got)){S.day.all=true;S.bag.ore+=2;S.bag.snack+=2;S.st.daily++;banner('今天的任務全部完成！');snd('up')}}
  else if(c==='ach'){const a=ACH.find(a=>a.id===k);if(a&&S.ach[k]===1){S.ach[k]=2;S.z+=a.z;if(a.t&&!S.title)S.title=k;snd('get')}}
  else if(c==='ttl')S.title=k||'';
  else if(c==='smith'){smithMsg='';smithKey='';smith();return'stop'}
  else if(c==='ref'||c==='refo'){smithKey=k;refine(k,c==='refo');return'stop'}
}
