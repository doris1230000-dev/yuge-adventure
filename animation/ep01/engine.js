const W=1920,H=1080,TAU=Math.PI*2,D=Math.PI/180;
const cv=document.getElementById('c');let x=cv.getContext('2d');
const mix=(a,b,k)=>a+(b-a)*k,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ss=(t,a,b)=>{t=cl((t-a)/(b-a));return t*t*(3-2*t)};
const win=(t,a,b,f=.3)=>ss(t,a,a+f)*(1-ss(t,b-f,b));
const rnd=n=>{const s=Math.sin(n*127.1+3.7)*43758.5453;return s-Math.floor(s)};
const wob=(t,s=0)=>Math.sin(t*1.7+s)*.6+Math.sin(t*2.9+s*2.3)*.4;
const IM={};
const loadAll=()=>Promise.all(Object.entries(SRC).map(([k,u])=>new Promise(r=>{const i=new Image;i.onload=()=>{IM[k]=i;r()};i.src=u})));
// ---------- drawing helpers
function P(ch,n,dx=0,dy=0){const b=RIG[ch][n];x.drawImage(IM[ch+'_'+n],b[0]+dx,b[1]+dy,b[2],b[3])}
function rot(px,py,a,f,sx=1,sy=1){x.save();x.translate(px,py);x.rotate(a);x.scale(sx,sy);x.translate(-px,-py);f();x.restore()}
// ---------- faces
// o: eye openness 0..1, tilt: + = angry (inner end low), - = sad; happy: closed eyes arch upward
function lidCurve(rx,ry,o,tl){const y=-ry+(1-o)*2*ry*.94;return q=>y+tl*q/rx*ry*.55-(1-q*q/(rx*rx))*ry*.28*(o>.25?1:o*4)}
function eye(cx,cy,rx,ry,ang,side,e,draw,col,lash){
 const o=cl(e.o),tl=(e.tilt||0)*-side;            // side -1 = left eye
 x.save();x.translate(cx,cy);x.rotate(ang);
 if(o<.14||e.happy>.5){ // closed
  const up=e.happy>.5?1:-1;x.strokeStyle=col;x.lineCap='round';x.lineJoin='round';
  const R=rx*.86,h=ry*(up>0?.52:.30),n=18,top=[],bot=[];
  for(let i=0;i<=n;i++){const q=i/n*2-1,yy=up>0?ry*.12-h*(1-q*q):ry*.22+h*(1-q*q),w=(up>0?2.9:2.2)*(1-.62*Math.pow(Math.abs(q),2.2));top.push([q*R,yy-w]);bot.unshift([q*R,yy+w])}
  x.beginPath();top.concat(bot).forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath();x.fillStyle=col;x.fill();x.lineWidth=1;x.stroke();
  if(lash){x.lineWidth=2.1;for(const k of[0,1]){const q=side*(.98-k*.24),yy=up>0?ry*.12-h*(1-q*q):ry*.22+h*(1-q*q);x.beginPath();x.moveTo(q*R,yy);x.lineTo(q*R+side*(5.2-k),yy+(up>0?-2.6-k*2:2.4));x.stroke()}}
  x.restore();return}
 const f=lidCurve(rx,ry,o,tl),wide=e.wide||0;x.scale(1+wide*.07,1+wide*.10);
 x.save();if(o<.97||tl){x.beginPath();x.moveTo(-rx-6,ry+8);for(let i=0;i<=16;i++){const q=(i/8-1)*(rx+4);x.lineTo(q,f(q))}x.lineTo(rx+6,ry+8);x.closePath();x.clip()}
 draw();x.restore();
 if(o<.97||tl){const pt=[];for(let i=0;i<=20;i++){const q=(i/10-1)*rx*1.03,yy=f(q),lim=ry*Math.sqrt(Math.max(0,1-Math.pow(q/(rx*1.04),2)));if(yy>-lim-1.5&&yy<lim+2)pt.push([q,yy])}
  if(pt.length>2){x.beginPath();pt.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.strokeStyle=col;x.lineWidth=3.6;x.lineCap='round';x.lineJoin='round';x.stroke()}}
 x.restore()}
function iris(rx,ry,c1,c2,look){ // painted eye for characters without an open-eye drawing
 const g=x.createRadialGradient(look*3,ry*.35,1,look*2,0,ry*1.15);g.addColorStop(0,c2);g.addColorStop(.55,c1);g.addColorStop(1,'#170c09');
 x.fillStyle='#fffaf4';x.beginPath();x.ellipse(0,0,rx+2.4,ry+.6,0,0,TAU);x.fill();
 x.fillStyle=g;x.beginPath();x.ellipse(look*2.2,.5,rx-.6,ry,0,0,TAU);x.fill();
 x.fillStyle='#120907';x.beginPath();x.ellipse(look*2.6,.5,rx*.5,ry*.55,0,0,TAU);x.fill();
 x.strokeStyle='#170c09';x.lineWidth=2.6;x.beginPath();x.ellipse(look*1.6,.2,rx+.8,ry+.8,0,Math.PI*1.03,Math.PI*1.97);x.stroke();
 x.fillStyle='#fff';x.beginPath();x.arc(look*2.4+rx*.28,-ry*.42,rx*.27,0,TAU);x.fill();x.globalAlpha=.75;x.beginPath();x.arc(look*2.4-rx*.35,ry*.42,rx*.13,0,TAU);x.fill();x.globalAlpha=1}
// mouth: m={o:open 0..1, w:width, r:roundness, s:smile -1..1}
function mouth(cx,cy,ang,W0,m,line){
 const o=cl(m.o),r=cl(m.r||0),s=m.s||0,w=W0*(m.w||1)*(1-.42*r);
 x.save();x.translate(cx,cy);x.rotate(ang);x.lineCap='round';x.lineJoin='round';x.strokeStyle=line;x.lineWidth=2.1;
 if(o<.07){x.beginPath();
  if(s>=0){const c=4+4.5*s;x.moveTo(-w*.62,-1.5*s+1.5);x.quadraticCurveTo(-w*.33,c+1.5,0,-1.2);x.quadraticCurveTo(w*.33,c+1.5,w*.62,-1.5*s+1.5)}
  else{x.moveTo(-w*.42,5);x.quadraticCurveTo(0,5+9*s*1.15,w*.42,5)}
  x.stroke();x.restore();return}
 const d=6+o*31,p=new Path2D(),up=-3.5*Math.max(s,0)-0,ww=w*(.72+.28*(1-o*.3));
 if(r>.55||s<-.25){const rw=ww*(s<-.25?.72:.62),top=s<-.25?1:-1;p.moveTo(-rw,d*.55);p.bezierCurveTo(-rw*.95,top-2,-rw*.4,top-1.5,0,top-1.5);p.bezierCurveTo(rw*.4,top-1.5,rw*.95,top-2,rw,d*.55);p.bezierCurveTo(rw*.95,d*1.06,-rw*.95,d*1.06,-rw,d*.55);p.closePath()}
 else{p.moveTo(-ww*.82,up+1);p.quadraticCurveTo(-ww*.4,6,0,-1);p.quadraticCurveTo(ww*.4,6,ww*.82,up+1);p.bezierCurveTo(ww*.80,d*.72,ww*.42,d*1.05,0,d*1.05);p.bezierCurveTo(-ww*.42,d*1.05,-ww*.80,d*.72,-ww*.82,up+1);p.closePath()}
 x.fillStyle='#b53d44';x.fill(p);x.save();x.clip(p);const g=x.createLinearGradient(0,d*.4,0,d*1.05);g.addColorStop(0,'#f7888a');g.addColorStop(1,'#ffb3ac');x.fillStyle=g;x.beginPath();x.ellipse(0,d*1.08,ww*.62,d*.55,0,0,TAU);x.fill();x.restore();
 x.stroke(p);
 if(!(r>.55||s<-.25)){x.beginPath();x.moveTo(-w,up-3.5);x.quadraticCurveTo(-w*.95,up+1,-ww*.80,up+1.5);x.moveTo(w,up-3.5);x.quadraticCurveTo(w*.95,up+1,ww*.80,up+1.5);x.stroke()}
 x.restore()}
function brow(cx,cy,ang,len,side,k,col,wd){ // k:+ angry, - worried
 x.save();x.translate(cx,cy);x.rotate(ang+side*-k*.42);x.strokeStyle=col;x.lineWidth=wd;x.lineCap='round';x.beginPath();x.moveTo(-len,k<0?1.5:0);x.quadraticCurveTo(0,k<0?-3:-1,len,k<0?1.5:0);x.stroke();x.restore()}
function blush(cx,cy,r,a){if(a<=0)return;const g=x.createRadialGradient(cx,cy,1,cx,cy,r);g.addColorStop(0,`rgba(240,110,110,${a})`);g.addColorStop(1,'rgba(240,110,110,0)');x.fillStyle=g;x.fillRect(cx-r,cy-r,2*r,2*r)}
function tear(cx,cy,s){x.save();x.translate(cx,cy);x.scale(s,s);x.beginPath();x.moveTo(0,-9);x.bezierCurveTo(7,1,6,8,0,8);x.bezierCurveTo(-6,8,-7,1,0,-9);x.fillStyle='rgba(170,220,250,.92)';x.fill();x.strokeStyle='#6aa9d6';x.lineWidth=1.3;x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(-2,2,1.7,0,TAU);x.fill();x.restore()}
// ---------- toy pinwheel, origin at the grip
let dotPat;
function pinwheel(spin,s=1){x.save();x.scale(s,s);x.lineCap='round';
 x.strokeStyle='#5b3b26';x.lineWidth=8.5;x.beginPath();x.moveTo(0,34);x.lineTo(0,-92);x.stroke();x.strokeStyle='#fbe9c8';x.lineWidth=5;x.stroke();
 x.strokeStyle='#ef8f9b';x.lineWidth=5;x.setLineDash([7,11]);x.lineCap='butt';x.stroke();x.setLineDash([]);
 x.translate(0,-94);x.rotate(spin);const col=[['#ff8a80','#ffc1b5'],['#ffd05c','#ffeab0'],['#7ecb8f','#c9efcb'],['#6fb8ec','#c6e6fb'],['#b48be0','#e2d0f6']];
 for(let i=0;i<5;i++){x.save();x.rotate(i*TAU/5);x.beginPath();x.moveTo(0,0);x.bezierCurveTo(-8,-20,-10,-44,6,-58);x.bezierCurveTo(26,-56,42,-40,38,-20);x.quadraticCurveTo(20,-22,0,0);x.closePath();
  const g=x.createLinearGradient(0,-55,30,-10);g.addColorStop(0,col[i][0]);g.addColorStop(1,col[i][1]);x.fillStyle=g;x.fill();x.strokeStyle='#5b3b26';x.lineWidth=2.6;x.lineJoin='round';x.stroke();
  x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(14,-26,38,-20);x.lineWidth=1.4;x.globalAlpha=.5;x.stroke();x.globalAlpha=.8;x.fillStyle='#fff';x.beginPath();x.arc(8,-40,3,0,TAU);x.arc(19,-36,2.2,0,TAU);x.fill();x.restore()}
 x.beginPath();x.arc(0,0,8.5,0,TAU);x.fillStyle='#ffdf7a';x.fill();x.strokeStyle='#5b3b26';x.lineWidth=2.6;x.stroke();x.restore()}
// ---------- characters. s = {x,y,flip,k(scale), lean,hop,sq, head,hdx,hdy, armL,armR (deg, 0 down .. 180 up, outward), e:{o,tilt,wide,happy}, m:{}, ear, walk (phase) walkAmt, toy, blush, tear, t}
function begin(s,cx,foot){x.save();x.translate(s.x,s.y);
 // soft contact shadow
 const h=s.hop||0;x.save();x.globalAlpha=.30*(1-cl(h/160)*.6);x.translate(0,3);const sw=(s.shw||125)*s.k*(1-h/600);x.scale(1,.15);const sg=x.createRadialGradient(0,0,sw*.55,0,0,sw*1.12);sg.addColorStop(0,'#3f5a2c');sg.addColorStop(1,'rgba(63,90,44,0)');x.fillStyle=sg;x.fillRect(-sw*1.2,-sw*1.2,sw*2.4,sw*2.4);x.restore();
 x.scale(s.k*(s.flip?-1:1),s.k);x.translate(0,-h);x.rotate((s.lean||0)*D);const q=s.sq||0;x.scale(1+q*.5,1-q);x.translate(-cx,-foot)}
const breathe=s=>Math.sin(s.t*2.1+(s.seed||0));
function legs(ch,s,a){const w=s.walkAmt||0,p=s.walk||0;for(const[n,px,py,ph,mir,dx]of a){const l=Math.max(0,Math.sin(p+ph))*w,sw=Math.cos(p+ph)*w;
 x.save();x.translate(sw*7,-l*17);if(mir){x.translate(px+dx,0);x.scale(-1,1);x.translate(-px,0)}else x.translate(dx||0,0);rot(px,py,-sw*.16*(mir?-1:1),()=>P(ch,n));x.restore()}}
function handPos(piv,nat,a){const l=Math.hypot(nat[0]-piv[0],nat[1]-piv[1]);return[piv[0]+Math.cos(a)*l,piv[1]+Math.sin(a)*l]}
// three-quarter turn: forward maps matching turn.py
const NLV=16,A0=8.5*D;
function wh(px,py,t){const c=Math.cos(A0),n=Math.sin(A0),q=(px-156)*c+(py-146)*n,v=-(px-156)*n+(py-146)*c,a=131*Math.pow(cl(1-Math.pow(Math.abs(v/101),2.4),1e-4,1),1/2.4),u=q/a;
 const d=t*.38*a*cl(1-u*u)+t*7*Math.exp(-Math.pow((q+8)/34,2)-Math.pow((v-36)/26,2));return[px+d*c,py+d*n]}
function mita(s){const e=s.e,b=breathe(s),lv=Math.round(cl(s.turn||0)*NLV),T=lv/NLV,part=n=>{const g=RIG.mita[n];x.drawImage(IM['mita_'+n+(lv?'_'+lv:'')],g[0],g[1],g[2],g[3])};begin(s,147,490);const lift=b*1.1;
 const sit=s.sit;
 if(sit){x.translate(0,76)}
 const tw=Math.sin(s.t*1.9)*.09+(s.tail||0);
 // the tail trails behind her, so it swings to the other side as she turns
 {const c=Math.cos(T*Math.PI);x.save();x.translate(147,0);x.scale(Math.abs(c)<.05?.05:c,1);x.translate(-147,0);if(sit){x.translate(-25,6);rot(290,378,tw,()=>P('mita','tailS'))}else rot(222,410,tw,()=>P('mita','tail'));x.restore()}
 if(!sit)legs('mita',s,[['legL',112,424,0],['legR',186,424,Math.PI]]);
 const aL=s.armL??30,aR=s.armR??30;
 const arm=(side,a)=>{const L=side<0,up=a>80,piv=L?[86+T*7,264]:[205-T*7,268];const th=L?(90+a)*D:(90-a)*D;
  if(s.toy&&s.toyHand===side){const hp=handPos(piv,up?(L?[86-84,264-60]:[205+94,268-24]):(L?[36,332]:[255,332]),th);x.save();x.translate(hp[0]+(L?2:-2),hp[1]);x.rotate((s.toyTilt||0)*D);pinwheel(s.spin||0,s.toyK||.95);x.restore()}
  x.save();if(up){const p2=L?[106,264]:[212,270];const nat=L?Math.atan2(-64,-82):Math.atan2(-22,92);x.translate(piv[0],piv[1]);x.rotate(th-nat);x.translate(-p2[0],-p2[1]);P('mita',L?'armLu':'armRu')}
  else{const nat=L?Math.atan2(68,-50):Math.atan2(64,50);x.translate(piv[0],piv[1]);x.rotate(th-nat);x.translate(-piv[0],-piv[1]);P('mita',L?'armLd':'armRd')}x.restore()};
 x.save();x.translate(0,-lift*.4);arm(-1,aL);arm(1,aR);x.restore();
 if(sit){x.save();x.translate(-25,6);P('mita','seat');x.restore();
  x.save();x.beginPath();x.moveTo(60,200);x.lineTo(240,200);x.lineTo(213,311);x.quadraticCurveTo(148,326,82,311);x.closePath();x.clip();part('torso');x.restore();
  x.strokeStyle='#16306e';x.lineWidth=2.4;x.beginPath();x.moveTo(86,311);x.quadraticCurveTo(148,326,208,311);x.stroke()}
 else part('torso');
 // head
 x.translate(150+T*7+(s.hdx||0),238+(s.hdy||0)-lift);x.rotate((s.head||0)*D-T*.06);x.translate(-150,-238);
 const er=(s.ear||0),tk=s.tw||0; // + = perked, - = drooped
 x.save();x.translate(T*13,T*2);rot(84,82,(er<0?er*.30:er*.05)-tk*.16+T*.05,()=>P('mita','earL'),1+T*.04,1);x.restore();
 x.save();x.translate(-T*13,-T*5);rot(246,98,-(er<0?er*.30:er*.05)+tk*.1-T*.10,()=>P('mita','earR'),1-T*.24,1);x.restore();
 part('head');const at=(a,b,f)=>{const p=wh(a,b,T);x.save();x.translate(p[0]-a,p[1]-b);f();x.restore()};
 at(72,184,()=>blush(72,184,30,s.blush||0));at(228,206,()=>blush(228,206,30*(1-T*.3),s.blush||0));
 const sq=(px,py,k,f)=>{x.translate(px,py);x.rotate(A0);x.scale(k,1);x.rotate(-A0);x.translate(-px,-py);f()};
 const br=s.brow||0;
 at(94.5,145.5,()=>sq(94.5,145.5,1-T*.03,()=>{eye(94.5,145.5,28,27,9*D,-1,e,()=>{x.rotate(-9*D);x.translate(-94.5,-145.5);P('mita','eyeL')},'#17110d',0);if(br<0)brow(100,109+br*3,9*D,13,-1,br,'#4a3425',4.2)}));
 at(210.5,163.5,()=>sq(210.5,163.5,1-T*.27,()=>{eye(210.5,163.5,30.5,27.5,9*D,1,e,()=>{x.rotate(-9*D);x.translate(-210.5,-163.5);P('mita','eyeR')},'#17110d',0);if(br<0)brow(214,127+br*3,9*D,13,1,br,'#4a3425',4.2)}));
 at(145,186,()=>sq(145,186,1-T*.12,()=>mouth(145,186,8*D,27,s.m,'#7b2b2c')));
 if(s.tear)tear(70+T*16,178+s.tear*26,.9*Math.min(1,s.tear*4)*(1-ss(s.tear,.8,1)));
 x.restore()}
let purp;
function limb(pts,wd,out,fill){x.lineJoin='round';x.lineCap='round';const go=()=>{x.beginPath();x.moveTo(...pts[0]);x.quadraticCurveTo(pts[1][0],pts[1][1],pts[2][0],pts[2][1]);x.stroke()};x.strokeStyle=out;x.lineWidth=wd+5;go();x.strokeStyle=fill;x.lineWidth=wd;go()}
function sheepArm(side,h){ // h = hand position in body space; elbow solved by two-bone IK, bending outward
 const sh=side<0?[128,252]:[231,254],l1=44,l2=44;let dx=h[0]-sh[0],dy=h[1]-sh[1],d=Math.hypot(dx,dy),q=Math.min(d,l1+l2-1);const hx=sh[0]+dx/d*q,hy=sh[1]+dy/d*q;
 const a=Math.acos(cl(q/(2*l1),0,1)),b=Math.atan2(dy,dx);const s2=side*(h[2]||1),el=[sh[0]+Math.cos(b-a*s2)*l1*1.18,sh[1]+Math.sin(b-a*s2)*l1*1.18];
 const wa=Math.atan2(hy-el[1],hx-el[0]);
 x.save();x.translate(hx+Math.cos(wa)*19,hy+Math.sin(wa)*19);x.rotate(wa-TAU/4);const pb=RIG.sheep.paw;x.scale(.66,.70);x.drawImage(IM.sheep_paw,-pb[2]/2,-pb[3]/2+2,pb[2],pb[3]);x.restore();
 limb([sh,el,[hx,hy]],33,'#26123a',purp);
 // cuff
 x.save();x.translate(hx,hy);x.rotate(wa);x.beginPath();x.moveTo(8,-15);x.quadraticCurveTo(12,0,8,15);x.strokeStyle='#26123a';x.lineWidth=2.4;x.stroke();x.restore()}
function sheep(s){const e=s.e,b=breathe(s);begin(s,172,480);
 rot(98,360,Math.sin(s.t*5)*.05,()=>P('sheep','tail'));
 legs('sheep',s,[['legL',134,398,0],['legR',224,398,Math.PI]]);
 const lift=b*1.1;x.save();
 const head=()=>{x.save();x.translate(190+(s.hdx||0),228+(s.hdy||0)-lift);x.rotate((s.head||0)*D);x.translate(-190,-228);const er=s.ear||0;
  rot(94,116,(er<0?er*.26:-(-er)*.16)-(s.tw||0)*.1,()=>P('sheep','earL'));rot(278,142,-(er<0?er*.26:er*.16)+(s.tw||0)*.1,()=>P('sheep','earR'));
  P('sheep','head');blush(140,182,26,s.blush||0);blush(256,196,22,s.blush||0);
  const lk=s.look||0;
  eye(161,155,16,18.5,8*D,-1,e,()=>iris(16,18.5,'#3a2415','#6b5426',lk+.3),'#120b08',0);
  eye(241,171,12.5,17.5,8*D,1,e,()=>iris(12.5,17.5,'#3a2415','#6b5426',lk+.3),'#120b08',0);
  const br=s.brow||0;brow(163,132-Math.max(0,-br)*6+Math.max(0,br)*8,10*D,23,-1,br,'#120b08',br>.3?6.5:4.6);brow(246,148-Math.max(0,-br)*6+Math.max(0,br)*8,10*D,17,1,br,'#120b08',br>.3?6.5:4.6);
  mouth(210,197,8*D,19,s.m,'#7b2020');x.restore()};
 head();
 if(s.cross>.5)P('sheep','torsoX');else{P('sheep','torso');const hl=s.hL||[96,322],hr=s.hR||[256,322];sheepArm(-1,hl);sheepArm(1,hr)}
 x.restore();x.restore()}
function qq(s){const e=s.e,b=breathe(s);begin(s,165,512);const lift=b*1.1;
 legs('qq',s,[['leg',172,430,0,1,-36],['leg',172,430,Math.PI,0,22]]);
 const aL=s.armL??45,aR=s.armR??45;
 const arm=(side,a)=>{const L=side<0,up=a>92,piv=L?[112,297]:[201,274];x.save();x.translate(...piv);
  // artwork: armLd hangs on the viewer's left, armRu is raised on the right; mirror for the other side
  if(up){const nat=Math.atan2(-60,66),th=(90-a)*D;if(L)x.scale(-1,1);x.rotate(th-nat);x.translate(-199,-274);P('qq','armRu')}
  else{const nat=Math.atan2(42,-76),th=(90+a)*D;if(!L)x.scale(-1,1);x.rotate(th-nat);x.translate(-112,-297);P('qq','armLd')}x.restore()};
 arm(1,aR);if(aL>75)arm(-1,aL);P('qq','torso');if(aL<=75)arm(-1,aL);
 x.translate(148+(s.hdx||0),268+(s.hdy||0)-lift);x.rotate((s.head||0)*D);x.translate(-148,-268);
 const er=s.ear||0,sway=Math.sin(s.t*2.3)*.02;
 rot(84,122,(er<0?er*.42:er*.05)+sway-(s.tw||0)*.18,()=>P('qq','earL'));rot(135,108,-(er<0?er*.10:er*.02)-sway*.6,()=>P('qq','earR'));
 P('qq','head');blush(72,232,28,s.blush||0);blush(210,196,28,s.blush||0);
 if(e.happy>.5){P('qq','closedL');P('qq','closedR')}
 else{eye(86,205,16.5,20,-15*D,-1,e,()=>{iris(16.5,20,'#5a2a2a','#a5605a',s.look||.2)},'#1d0d0c',1);eye(182,179,16.5,20,-15*D,1,e,()=>{iris(16.5,20,'#5a2a2a','#a5605a',s.look||.2)},'#1d0d0c',1);
  if(e.o>.2){x.strokeStyle='#1d0d0c';x.lineWidth=2.3;x.lineCap='round';for(const[cx,cy,sd]of[[86,205,-1],[182,179,1]])for(const k of[0,1]){x.save();x.translate(cx,cy);x.rotate(-15*D);const top=-20+(1-e.o)*36;x.beginPath();x.moveTo(sd*(16-k*3.5),top+9-k*5);x.lineTo(sd*(23-k*3),top+4-k*6);x.stroke();x.restore()}}}
 const br=s.brow||0;if(br<0){brow(80,167,-15*D,11,-1,br,'#b8626a',3.4);brow(168,146,-15*D,11,1,br,'#b8626a',3.4)}
 mouth(141,214,-14*D,24,s.m,'#6d2226');
 x.restore()}
