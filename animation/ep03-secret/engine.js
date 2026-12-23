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
// Mita: s.turn 0 = the client's front drawing, 1 = the client's three-quarter drawing; levels between are warps of the two
const NLV=16;
function mita(s){const e=s.e,b=breathe(s),lv=Math.round(cl(s.turn||0)*NLV),T=lv/NLV,V=lv<=8?'F':'Q',hn=V+'head_'+(lv<=8?lv:NLV-lv),R=RIG.mq,lp=(p,q)=>p.map((v,i)=>mix(v,q[i],T)),dr=(n,g)=>x.drawImage(IM['mq_'+n],g[0],g[1],g[2],g[3]);
 begin(s,147,490);const lift=b*1.1,sit=s.sit;if(sit)x.translate(0,76);
 const tw=Math.sin(s.t*1.9)*.09+(s.tail||0);
 x.save();if(sit)x.translate(8,-6);rot(216,398,tw,()=>dr('tail',R.tail));x.restore();
 if(!sit)legs('mq',s,[['legL',117,412,0],['legR',181,412,Math.PI]]);
 const up=sit?31:0,aL=s.armL??30,aR=s.armR??30;
 const arm=(side,a)=>{const L=side<0,piv=L?[100.5,238]:[194.5,238],th=L?(90+a)*D:(90-a)*D,nat=L?Math.atan2(73,-70):Math.atan2(72,68);
  if(s.toy&&s.toyHand===side){const hp=handPos(piv,L?[30,311]:[263,310],th);x.save();x.translate(hp[0],hp[1]);x.rotate((s.toyTilt||0)*D);pinwheel(s.spin||0,s.toyK||.95);x.restore()}
  rot(piv[0],piv[1],th-nat,()=>dr(L?'armL':'armR',R[L?'armL':'armR']))};
 if(sit){x.save();x.translate(-25,6);dr('seat',R.seat);x.restore()}
 x.save();x.translate(0,up);x.save();x.translate(0,-lift*.4);arm(-1,aL);arm(1,aR);x.restore();
 if(sit){x.save();x.beginPath();x.moveTo(60,170);x.lineTo(240,170);x.lineTo(203,277);x.quadraticCurveTo(148,293,90,277);x.closePath();x.clip();dr('torso',R.torso);x.restore();
  x.strokeStyle='#1b2f78';x.lineWidth=2.4;x.beginPath();x.moveTo(89,277);x.quadraticCurveTo(148,293,204,277);x.stroke()}
 else dr('torso',R.torso);
 // head
 x.translate(147+(s.hdx||0),205+(s.hdy||0)-lift);x.rotate((s.head||0)*D);x.translate(-147,-205);
 const er=(s.ear||0),tk=s.tw||0; // + = perked, - = drooped
 rot(76,72,(er<0?er*.26:er*.05)-tk*.16,()=>dr(V+'earL',lp(R.FearL,R.QearL)));
 rot(216,62,-(er<0?er*.26:er*.05)+tk*.1,()=>dr(V+'earR',lp(R.FearR,R.QearR)));
 dr(hn,R[hn]);
 const bl=lp([72,157],[88,160]),bq=lp([217,155],[226,152]);blush(bl[0],bl[1],26,s.blush||0);blush(bq[0],bq[1],26*(1-T*.25),s.blush||0);
 const br=s.brow||0,E=[0,1].map(i=>lp(R.meta.F[i],R.meta.Q[i]));
 E.forEach((g,i)=>{const sd=i?1:-1;eye(g[0],g[1],g[2],g[3],0,sd,e,()=>dr(V+(i?'eyeR':'eyeL'),[-g[2]-.62,-g[3]-.62,2*g[2]+1.24,2*g[3]+1.24]),'#17110d',0);
  if(br<-.02)brow(g[0]+sd*2,g[1]-g[3]-8+br*3,0,12-T*i*2,sd,br,'#4a3425',4.2);else if(br>.02)brow(g[0]-sd*1,g[1]-g[3]-1-(1-br)*7,0,15-T*i*2,sd,br,'#3a2a1e',5)});
 const m=lp([144.5,154.5],[175.6,155.5]);x.save();x.translate(m[0],m[1]);x.scale(1-T*.05,1);mouth(0,0,0,25,s.m,'#7b2b2c');x.restore();
 if(s.tear)tear(E[0][0]-14,E[0][1]+E[0][3]+4+s.tear*26,.9*Math.min(1,s.tear*4)*(1-ss(s.tear,.8,1)));
 x.restore();x.restore()}
let creamP;
// Mama: arms are given as hand points hL/hR [x,y,bend] in body space; s.sit folds the skirt over a seat
// 咪搭媽媽：客戶的站姿／坐姿圖。手維持圖上的樣子，只動頭、眼、嘴、尾巴與走路的腳
function wolfMouth(m){const o=cl(m.o),r=cl(m.r||0),s=m.s??1,q=(1-.36*r)*(m.w||1),X=501,Y=575,p=(a,b)=>[X+(a-X)*q,Y+(b-Y)*q],A=p(418,628),B=p(584,523),c=50*s,d=c+o*(118+r*20),N=[.535,.845],C=[X+N[0]*c,Y+N[1]*c];
 x.lineCap='round';x.lineJoin='round';x.strokeStyle='#3b221b';x.lineWidth=5.2;
 if(o>.06){const p2=new Path2D(),k=.55*q;p2.moveTo(...A);p2.quadraticCurveTo(...C,...B);p2.bezierCurveTo(B[0]-8+N[0]*d*.55,B[1]+30+N[1]*d*.6,X+58*k+N[0]*d*.8,Y-37*k+N[1]*d*.8,X+N[0]*d*.72,Y+N[1]*d*.72);p2.bezierCurveTo(X-58*k+N[0]*d*.62,Y+37*k+N[1]*d*.62,A[0]+20+N[0]*d*.2,A[1]+10+N[1]*d*.25,...A);p2.closePath();
  x.fillStyle='#8d3b35';x.fill(p2);x.save();x.clip(p2);x.fillStyle='#ee8a7d';x.beginPath();x.ellipse(X-8+N[0]*d*.8,Y+6+N[1]*d*.8,62*q,30+o*22,-.56,0,TAU);x.fill();x.restore();
  if(o>.28){const u=.76,f=v=>[(1-v)**2*A[0]+2*v*(1-v)*C[0]+v*v*B[0],(1-v)**2*A[1]+2*v*(1-v)*C[1]+v*v*B[1]],a=f(u-.05),b=f(u+.07);x.beginPath();x.moveTo(...a);x.lineTo((a[0]+b[0])/2+8,(a[1]+b[1])/2+27*Math.min(1,o*1.6));x.lineTo(...b);x.closePath();x.fillStyle='#fffaf0';x.fill();x.lineWidth=3.4;x.stroke();x.lineWidth=5.2}
  x.stroke(p2)}
 x.beginPath();x.moveTo(...A);x.quadraticCurveTo(...C,...B);x.stroke();
 if(s>.2){x.beginPath();x.moveTo(A[0]-15,A[1]);x.lineTo(A[0]+4,A[1]+1);x.moveTo(B[0]-12,B[1]);x.quadraticCurveTo(B[0]+2,B[1]-6,B[0]+10,B[1]+4);x.stroke()}}
// 狼叔叔：客戶的圖。兩隻手維持圖上的姿勢。look 0 = 原圖的斜眼，1 = 看向畫面左邊；worry 0..1 眉毛
function wolfHead(s){const R=RIG.wf,dr=n=>{const g=R[n];x.drawImage(IM['wf_'+n],g[0],g[1],g[2],g[3])},e=s.e,px=f=>{x.save();x.translate(...R.O);x.scale(R.S,R.S);f();x.restore()};dr('head');
 for(const k of['L','R']){const E=R.E[k],lk=cl(s.look||0),ds=k=='L'?[-27*R.S*lk,0]:[-44*R.S*lk,23*R.S*lk];
  if(e.happy>.5||e.o<.5)eye(E[0],E[1]+(e.happy>.5?0:2),E[2],E[3],k=='L'?.06:-.32,k=='L'?-1:1,{...e,o:0},()=>{},'#1d1210',0);
  else if(lk<.02)dr('eye'+k);else{const q=R.shape[k],pt=()=>{x.beginPath();x.moveTo(...q[0]);for(let i=1;i<4;i++)x.lineTo(...q[i]);for(let i=4;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];x.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2)}x.closePath()};
   pt();x.fillStyle='#fdf7ee';x.fill();x.save();pt();x.clip();x.translate(...ds);dr('pup'+k);x.restore();x.lineJoin='round';x.lineCap='round';pt();x.strokeStyle='#5a463d';x.lineWidth=1.3;x.stroke();x.beginPath();x.moveTo(q[q.length-1][0],q[q.length-1][1]-9);x.lineTo(...q[0]);for(let i=1;i<4;i++)x.lineTo(...q[i]);x.strokeStyle='#1d1210';x.lineWidth=2.5;x.stroke()}
  const B=R.B[k],w=s.worry||0;rot(B[0],B[1],(k=='L'?-.72:.78)*w+(k=='L'?1:-1)*(s.browup||0)*.05,()=>{x.translate(0,-(s.browup||0)*5-w*3);dr('brow'+k)})}
 px(()=>wolfMouth(s.m))}
function wolf(s){const R=RIG.wf,dr=n=>{const g=R[n];x.drawImage(IM['wf_'+n],g[0],g[1],g[2],g[3])},b=breathe(s),w=s.walkAmt||0,p=s.walk||0,N=R.neck;begin({...s,shw:150},150,600);
 rot(R.tailp[0],R.tailp[1],Math.sin(s.t*2.1)*.07+(s.tail||0),()=>dr('tail'));
 for(const[n,ph]of[['footB',0],['footA',Math.PI]]){x.save();x.translate(Math.cos(p+ph)*w*8,-Math.max(0,Math.sin(p+ph))*w*13);dr(n);x.restore()}
 x.save();x.translate(150,560);x.rotate(Math.sin(p)*w*.022);x.scale(1,1+b*.004);x.translate(-150,-560);dr('body');
 x.save();x.translate(N[0]+(s.hdx||0),N[1]+Math.max(-1,s.hdy||0));x.rotate(cl(s.head||0,-4.5,4.5)*D);x.translate(-N[0],-N[1]);wolfHead(s);if(s.sweat)tear(252,118+s.sweat*26,1.15*win(s.sweat,0,1,.2));x.restore();
 dr('fist');x.restore();x.restore()}
function mamaHead(s){const R=RIG.mm;const g0=R.head;x.save();x.translate(-R.neck[0],-R.neck[1]);x.drawImage(IM.mm_head,...g0);R.meta.forEach((g,i)=>eye(g[0],g[1],g[2],g[3],-10*D,i?1:-1,{o:0,happy:1},()=>{},'#140d0a',1));mouth(R.mouth[0],R.mouth[1],-10*D,20.5,{o:0,s:1},'#6d1414');x.restore()}
function mama(s){const R=RIG.mm,dr=n=>{const g=R[n];x.drawImage(IM['mm_'+n],g[0],g[1],g[2],g[3])},e=s.e,b=breathe(s),sit=s.sit;begin({...s,shw:sit?210:150},150,600);
 const w=s.walkAmt||0,p=s.walk||0,br=1+b*.0035,N=R.neck;
 if(!sit){rot(R.tailp[0],R.tailp[1],Math.sin(s.t*1.4)*.06+(s.tail||0),()=>dr('tail'));
  for(const[n,ph]of[['footB',0],['footA',Math.PI]]){x.save();x.translate(Math.cos(p+ph)*w*9,-Math.max(0,Math.sin(p+ph))*w*12);dr(n);x.restore()}}
 x.save();x.translate(150,560);x.rotate(Math.sin(p)*w*.018);x.scale(1,br);x.translate(-150,-560);dr(sit?'sit':'stand');
 x.translate(N[0]+(s.hdx||0),N[1]+Math.max(-.6,s.hdy||0));x.rotate(cl(s.head||0,-5,5)*D);x.translate(-N[0],-N[1]);dr('head');
 blush(104,186,22,s.blush||0);blush(222,164,20,s.blush||0);
 R.meta.forEach((g,i)=>{const G=R[i?'eyeR':'eyeL'],an=-10*D;eye(g[0],g[1],g[2],g[3],an,i?1:-1,e,()=>{x.rotate(-an);x.translate(-g[0],-g[1]);x.drawImage(IM[i?'mm_eyeR':'mm_eyeL'],...G)},'#140d0a',1)});
 mouth(R.mouth[0],R.mouth[1],-10*D,20.5,s.m,'#6d1414');x.restore();x.restore()}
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
 if(s.kneel)x.translate(0,86);else legs('qq',s,[['leg',172,430,0,1,-36],['leg',172,430,Math.PI,0,22]]);
 const aL=s.armL??45,aR=s.armR??45;
 const arm=(side,a)=>{const L=side<0,up=a>92,piv=L?[112,297]:[201,274];x.save();x.translate(...piv);
  // artwork: armLd hangs on the viewer's left, armRu is raised on the right; mirror for the other side
  if(up){const nat=Math.atan2(-60,66),th=(90-a)*D;if(L)x.scale(-1,1);x.rotate(th-nat);x.translate(-199,-274);P('qq','armRu')}
  else{const nat=Math.atan2(42,-76),th=(90+a)*D;if(s.remote&&!L){x.save();x.rotate(-(a-90)*D);x.translate(86,-4);x.rotate((a-90)*D);remote(s.t);x.restore()}if(!L)x.scale(-1,1);x.rotate(th-nat);x.translate(-112,-297);P('qq','armLd')}x.restore()};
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
