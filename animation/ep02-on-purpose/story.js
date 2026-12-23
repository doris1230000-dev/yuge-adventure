const LN={};TL.lines.forEach(l=>{LN[l.id]={...l,end:l.start+l.dur}});
const S0=id=>LN[id].start,E0=id=>LN[id].end;
const K=1.28,out=k=>1-Math.pow(1-cl(k),3),bk=k=>{k=cl(k);return 1+2.4*Math.pow(k-1,3)+1.4*Math.pow(k-1,2)};
// mouth shape right now for a speaker, plus loudness for gestures
function talk(who,t){for(const l of TL.lines){if(l.who!==who||t<l.start-.1||t>l.start+l.dur+.1)continue;const u=t-l.start;let o=0,w=1,r=0;
  for(let i=0;i<l.v.length;i++){const[a,b,so,sw,sr,lab,am]=l.v[i];if(u>=a-.03&&u<b+.05){const k=(u-a)/(b-a),e=Math.sin(Math.PI*cl(.12+k*.86));o=so*am*Math.max(0,e)*(lab&&k<.2?.1:1);w=sw;r=sr*cl(e*1.6)}}
  return{on:1,o,w,r}}return{on:0,o:0,w:1,r:0}}
function M(who,t,s,rest=0){const q=talk(who,t);return{o:Math.max(q.o,q.on?0:rest),w:q.w,r:q.on?q.r:0,s}}
const amp=(who,t)=>{let a=0;for(let i=0;i<5;i++)a+=talk(who,t-i*.06).o;return a/5};
function blink(t,sd){const p=3.1+sd*.37,u=(t+sd*1.3)%p;return u>.03&&u<.13?0:1}
function eyes(t,sd,o=1,tilt=0,ex={}){return{o:Math.min(o,blink(t,sd)*o),tilt,...ex}}
const act=(t,who,sd)=>({t,k:K,y:0,head:wob(t*.7,sd)*1.6+Math.sin(t*6.5+sd)*amp(who,t)*2.2,hdy:-amp(who,t)*3,tw:Math.pow(Math.max(0,Math.sin(t*.9+sd*2)),14),seed:sd,tail:Math.sin(t*1.1)*.05});
const go=(t,a,b,x0,x1,hz=2.5,ease=1)=>{const k=ease?ss(t,a,b):cl((t-a)/(b-a)),mv=t>a&&t<b?Math.min(1,(t-a)*6,(b-t)*6):0;return{x:mix(x0,x1,k),walk:t*TAU*hz,walkAmt:mv,hop:Math.abs(Math.sin(t*TAU*hz))*11*mv,lean:0}};
let LY;function soft(px,f){const m=x,q=m.getTransform();LY=LY||mkc(W,H);x=LY.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);x.setTransform(q);f();x=m;m.save();m.setTransform(1,0,0,1,0,0);m.filter=`blur(${px}px)`;m.drawImage(LY,0,0);m.restore()}
let cam;const setCam=(X,Y,z)=>cam={X,Y,z};
const C=t=>({x:Math.sin(t*.5)*4,y:Math.cos(t*.37)*3});
function scene(t,blur,f,o={}){const w=C(t);cam.X+=w.x;cam.Y+=w.y;drawBG(cam,t,blur);x.save();toWorld(cam);f();x.restore();if(o.fg!==0)drawFG(cam,t);petals(t,o.p??12,.85)}

// ---- 生活小教室 EP02 shots
const E=E0,S=S0,KM=1.34,dW=(id,n)=>(LN[id].v[n]||[0])[0],SITY=-104;
const T={s1:3.4,k1:5.75,cut2:E('s1b')+1.3};T.k2=T.cut2+3.75;T.cut3=E('s2b')+1.3;T.cut4=E('s3c')+1.35;T.cut4b=E('s4b')+.75;T.cut5=S('s5a')-1.9;
function room(t,key,blur,f){const w=C(t);cam.X+=w.x;cam.Y+=w.y;x.save();toWorld(cam);if(blur)x.filter=`blur(${blur}px)`;x.drawImage(LAY[key],-1400,-1050);x.filter='none';f();x.restore();
 for(let i=0;i<9;i++){const u=((t*.05+rnd(i))%1),X=W*rnd(i+9)+Math.sin(t*.6+i)*40,Y=H*(1-u);x.save();x.globalAlpha=.32*win(u,0,1,.25);x.fillStyle='#fffbe0';x.beginPath();x.arc(X,Y,3+rnd(i+4)*5,0,TAU);x.fill();x.restore()}}
// 手臂全部固定在客戶原圖的角度
const kid=(t,o)=>mita({...act(t,'mita',1),...o,armL:43.8,armR:43.4,lean:(o.lean||0)+Math.sin(t*1.5)*.5+amp('mita',t)*.8});
const bun=(t,o)=>qq({...act(t,'qq',3),k:K,ear:.35,blush:.25,...o,armL:61,armR:61});
const ram=(t,o)=>sheep({...act(t,'sheep',2),blush:.3,brow:-.2,ear:.5,...o,cross:1});
const momEyes=(t,ex={})=>{const e=eyes(t,4,1,0,ex);e.o=e.o<.6?0:1;return e};
const mom=(t,o)=>mama({...act(t,'mama',4),k:KM,seed:4,e:momEyes(t),m:M('mama',t,.9),...o});
function sparkle(X,Y,r,a){if(a<=0)return;x.save();x.translate(X,Y);x.scale(a,a);x.fillStyle='#fff6bf';x.strokeStyle='#f0b93c';x.lineWidth=2;x.beginPath();for(let i=0;i<8;i++){const q=i%2?r*.28:r,u=i*TAU/8;x[i?'lineTo':'moveTo'](Math.cos(u)*q,Math.sin(u)*q)}x.closePath();x.fill();x.stroke();x.restore()}
function burst(t,t0,X,Y,n=6){for(let i=0;i<n;i++){const u=(t-t0-i*.05)/.9;if(u>0&&u<1)sparkle(X+Math.cos(i*2.1)*(50+u*110),Y-Math.abs(Math.sin(i*1.7))*70-u*60,18,Math.sin(u*Math.PI))}}
function hearts(t,t0,X,Y,n=6){for(let i=0;i<n;i++){const u=(t-t0-i*.32)/2.2;if(u<=0||u>=1)continue;x.save();x.translate(X+(rnd(i)-.5)*230+Math.sin(u*5+i)*18,Y-u*210);const k=(.7+rnd(i+5)*.6)*bk(u*4);x.scale(k,k);x.rotate(Math.sin(t*2+i)*.2);x.globalAlpha=1-ss(u,.6,1);heart(20,['#f7a3ad','#ffc0b0','#f58c9c'][i%3]);x.restore()}}
// hand-inked ? and !
function mark(ch,s,c){x.save();x.scale(s,s);x.lineCap='round';x.lineJoin='round';const go=()=>{x.beginPath();if(ch=='?'){x.moveTo(-22,-34);x.bezierCurveTo(-20,-66,26,-66,26,-34);x.bezierCurveTo(26,-12,0,-14,0,12)}else{x.moveTo(0,-56);x.lineTo(0,10)}x.stroke();x.beginPath();x.moveTo(0,38);x.lineTo(0,38.1);x.stroke()};x.strokeStyle='#5b3b26';x.lineWidth=23;go();x.strokeStyle=c;x.lineWidth=14.5;go();x.restore()}
function pop(ch,t,t0,X,Y,s,c,d=1.1,r=0){const u=t-t0;if(u<0||u>d)return;x.save();x.translate(X,Y-bk(u/.25)*14);x.rotate(r+Math.sin(u*16)*.10*Math.exp(-u*3));const k=bk(u/.22)*(1-ss(u,d-.2,d));x.scale(k,k);mark(ch,s,c);x.restore()}
function speech(X,Y,k,dir,col,f){if(k<=.01)return;x.save();x.translate(X,Y);x.scale(k,k);x.shadowColor='rgba(150,110,80,.25)';x.shadowBlur=22;x.beginPath();x.roundRect(-120,-92,240,168,62);x.fillStyle='#fffdf6';x.fill();x.beginPath();x.moveTo(dir*30,66);x.quadraticCurveTo(dir*62,100,dir*104,112);x.quadraticCurveTo(dir*84,84,dir*82,50);x.closePath();x.fill();x.shadowBlur=0;x.strokeStyle=col;x.lineWidth=6;x.setLineDash([]);x.beginPath();x.roundRect(-106,-79,212,142,50);x.stroke();f();x.restore()}
// ---- the block tower: every block [x, level, colour, kind, landing x, landing depth, turns, delay]
const BK=66,TW=[[-70,0,3,0,-118,16,0,.10],[0,0,0,0,18,44,1,.16],[70,0,2,0,205,6,1,.10],[-36,1,1,0,-52,52,-1,.12],[36,1,4,0,120,36,2,.06],[0,2,5,0,262,40,3,.03],[0,3,0,1,340,14,4,0]];
function tower(X,Y,t,o={}){const kn=o.knock??1e9,dir=o.dir||1,pl=o.place;x.save();x.translate(X,Y);if(t<kn){x.save();x.translate(0,3);shadow(135);x.restore()}
 const L=TW.map((b,i)=>({b,i,z:t>kn?b[5]:0})).sort((p,q)=>p.z-q.z||p.b[1]-q.b[1]);
 for(const{b,i}of L){let bx=b[0],by=-b[1]*BK,r=0,z=0,u=0;
  if(t>kn){const d=.34+.13*b[1],q=t-kn-b[7];u=cl(q/d);z=b[5]*u;bx=mix(b[0],b[4]*dir,u<1?u*.86:.86+.14*out((q-d)/.45));by=-b[1]*BK*(1-u*u)-(q>d?Math.abs(Math.sin((q-d)*9))*14*(.4+b[1]*.4)*Math.exp(-(q-d)*5):0)-Math.sin(u*Math.PI)*(b[1]?10:16);r=dir*b[6]*TAU/4*(b[3]?1:1)*u;if(b[3])r=dir*TAU*u}
  else if(pl){const q=(t-pl[i])/.36;if(q<-.02)continue;const v=cl(q);by+=v<1?-(1-v*v)*150:-Math.abs(Math.sin((q-1)*7))*7*Math.exp(-(q-1)*3);r=(1-v)*(i%2?.3:-.3)}
  if(o.sway)bx+=Math.sin(t*22)*o.sway*b[1];
  if(u>.05){x.save();x.translate(bx,z+2);shadow(46,.22*u);x.restore()}
  block(bx,by+z,BK-2,b[2],b[3],r)}x.restore()}
const BL=TW.map((b,i)=>i);
// title: blocks hop into a tower under the name
function s0(t){setCam(0,-330,mix(1.06,1.12,ss(t,0,4)));room(t,'class',3,()=>{tower(0,40,t,{place:[.55,.7,.85,1.0,1.15,1.35,1.6]});for(const[X,c,kd,d]of[[-420,1,0,.8],[-330,4,1,1.0],[360,5,0,.9],[450,3,1,1.1]]){const q=cl((t-d)/.4);if(t>d)block(X,30-Math.sin(q*Math.PI)*60,66,c,kd,(1-q)*.6)}burst(t,1.95,0,-250)});
 const k=bk((t-.35)/.6),o=1-ss(t,3.1,3.6);if(t>.35){x.save();x.globalAlpha=o;x.translate(W/2,300+Math.sin(t*1.6)*5);x.scale(k*1.02,k*1.02);x.drawImage(IM.bg_title,-800,-260);x.restore()}}
const TX=150;
function mad(t,k,h){return{e:eyes(t,1,mix(1,.86,k),.75*k),brow:.95*k-.25*(1-k)*(h||0),ear:mix(.4,-.55,k),blush:.12+.24*k,m:M('mita',t,mix(1,-.75,k))}}
function s1(t){const h=S('s1h'),a=S('s1a'),b=S('s1b'),k=T.k1;
 if(t<a-.3)setCam(mix(190,220,ss(t,T.s1,h)),-325,mix(1.13,1.17,ss(t,k+.3,h+.6)));else if(t<b-.22)setCam(mix(-95,-80,ss(t,a,E('s1a'))),-385,mix(1.55,1.68,ss(t,a-.3,E('s1a'))));else setCam(mix(255,275,ss(t,b,E('s1b'))),-350,mix(1.26,1.32,ss(t,b,E('s1b'))));
 const close=t>=a-.3&&t<b-.22;
 room(t,'class',close?4:1.5,()=>{const laugh=win(t,h-.1,E('s1h')+.15,.15),pic=t>b+dW('s1b',6),gig=win(t,b,E('s1b')+1,.3);
  const sr=(o={})=>ram(t,{x:600,y:-14,flip:1,hop:laugh*Math.abs(Math.sin((t-h)*TAU*2.1))*13,lean:laugh*Math.sin((t-h)*TAU*2.1)*2-gig*1.5,head:act(t,'sheep',2).head+laugh*Math.sin((t-h)*13)*3+(t>b&&t<b+1?Math.sin((t-b)*11)*5:0),e:eyes(t,2,1,0,{wide:t>b-.4&&t<b+.7?.7:.2,happy:laugh>.4||pic&&t>b+2?1:0}),brow:-.2-.1*laugh,ear:.6+laugh*.3,m:M('sheep',t,1,pic&&t>E('s1b')?.35:0)});
  sr();
  // happy hum, then the tail swings into the tower
  const hum=1-ss(t,k-.5,k-.25),sw=win(t,k-.42,k+.02,.16),hit=ss(t,k-.12,k+.02)*(1-ss(t,k+.25,k+.8)),sh=ss(t,k+.12,k+.3)*(1-ss(t,h+.2,h+.9)),an=ss(t,h+.5,a),cool=ss(t,b+.2,E('s1b'));
  const mm=mad(t,an*(1-cool*.75),0),hap=hum>.5;
  tower(TX,26,t,{knock:k,dir:1});
  kid(t,{x:-150,y:14,turn:mix(mix(.25,.05,Math.sin(t*2)*.5+.5),1,ss(t,k+.1,k+.4)),tail:-sw*.32*(1-hit)+hit*.34,hop:hum*Math.abs(Math.sin((t-T.s1)*TAU*1.05))*16+win(t,k+.1,k+.45,.12)*18,lean:hit*3-an*1.5,head:act(t,'mita',1).head+hum*Math.sin(t*6.6)*4+an*(1-cool)*2,...mm,
   e:hap?{o:1,happy:1}:{...mm.e,wide:sh*.9},ear:mix(mm.ear,.8,Math.max(hum,sh)),brow:sh>.3?-.4*sh:mm.brow,m:hap?{o:0,s:1}:sh>.3?{o:.34*sh,r:.9,s:0}:mm.m});
  pop('!',t,k+.12,-345,-560,1.5,'#ff8a7c',1.1,-.22);
  if(pic)thought(255,-610,140,bk((t-b-dW('s1b',6))/.45),()=>{x.save();x.translate(4,84+Math.abs(Math.sin(t*7))*-9);x.rotate(Math.sin(t*7)*.08);piggy({X:0,Y:0,k:.98,sq:.05*Math.abs(Math.sin(t*7))});x.save();x.translate(-4,-116);x.rotate(-.1);block(0,4,62,4,1);x.restore();x.restore()},[.9,.42]);
 })}
function s2(t){const c=T.cut2,k=T.k2,a=S('s2a'),b=S('s2b'),e=E('s2b');
 if(t<a-.3)setCam(mix(-40,20,ss(t,c,k)),-325,mix(1.2,1.16,ss(t,c,k)));else if(t<b-.22)setCam(mix(-270,-255,ss(t,a,b)),-385,mix(1.55,1.68,ss(t,a-.3,E('s2a'))));else setCam(mix(20,40,ss(t,b,e)),-350,mix(1.24,1.32,ss(t,b,e)));
 const close=t>=a-.3&&t<b-.22;
 room(t,'class',close?4:1.5,()=>{const pr=ss(t,c+2.35,c+2.6)*(1-ss(t,k-.1,k)),w=go(t,c+1.6,k+.08,1050,268,2.5),st=ss(t,k+.05,k+.25),jump=win(t,k+.08,k+.42,.12),sorry=ss(t,k+.4,k+.9),fine=ss(t,e-.3,e+.4);
  const qx={...w,x:w.x+out(cl((t-k-.1)/.4))*52,y:-38,hop:w.hop+jump*20};
  bun(t,{...qx,e:eyes(t,3,1,0,{wide:st*.6,happy:t<k-.2&&t>c+1.6?1:0}),look:t<k?.6:-.3,brow:-1*sorry*(1-fine*.3),ear:mix(.4,-.35,sorry),lean:sorry*-3,head:act(t,'qq',3).head+(t<k?Math.sin(t*5)*3:0)+(t>b&&t<b+.9?Math.sin((t-b)*12)*5:0)+sorry*2,m:t<k?{o:.12,s:1}:t<k+.9?{o:.4*st,r:.9,s:0}:M('qq',t,-.2)});
  tower(40,30,t,{place:[c-.9,c-.7,c-.5,c+.35,c+.8,c+1.3,c+1.95],knock:k,dir:-1});
  const oops=ss(t,k+.12,k+.3)*(1-ss(t,k+.7,k+1.05)),an=ss(t,k+.75,k+1.1),soft_=ss(t,b+1.2,e),mm=mad(t,an*(1-soft_*.7)),hop=(q)=>win(t,q-.12,q+.12,.1)*8;
  kid(t,{x:-330,y:16,turn:1,hop:hop(c+.4)+hop(c+.85)+hop(c+1.35)+pr*Math.abs(Math.sin((t-c)*TAU*1.4))*14+win(t,k+.1,k+.45,.12)*20,lean:oops*-3-an*1.2,...mm,head:act(t,'mita',1).head+an*(1-soft_)*2+soft_*3,e:pr>.4?{o:1,happy:1}:{...mm.e,wide:oops*.9},ear:mix(mm.ear,.8,Math.max(pr,oops)),brow:oops>.3?-.5*oops:mm.brow,m:pr>.4?{o:.4,s:1}:oops>.3?{o:.42*oops,r:.9,s:0}:mm.m});
  burst(t,c+2.4,40,-240);pop('!',t,k+.12,-525,-560,1.5,'#ff8a7c',1.1,-.22)})}
function s3(t){const st=T.cut3,a=S('s3a'),b=S('s3b'),c1=S('s3c'),e=E('s3c'),k=S('s3q'),ke=E('s3q');
 const w1=a+dW('s3a',3),w2=a+dW('s3a',11),no=a+dW('s3a',18),q1=b+dW('s3b',5),q2=b+dW('s3b',12);
 if(t<c1-.22){const i=ss(t,st,k),o=ss(t,ke+.1,a+.5);setCam(mix(mix(-60,-130,i),0,o),mix(mix(-400,-420,i),-405,o),mix(mix(1.3,1.46,i),1.24,o)-.11*ss(t,w1-.5,w1+.4)+.04*ss(t,b,E('s3b')))}else setCam(mix(-160,-150,ss(t,c1,e)),-430,mix(1.5,1.62,ss(t,c1-.2,e+1)));
 room(t,'living',2.5,()=>{const am=amp('mama',t),get=ss(t,b+.6,q2+.4),joy=ss(t,c1-.35,c1),off=1-ss(t,no+.1,no+.6),end=1-ss(t,E('s3b')+.1,E('s3b')+.5);
  if(t<b){thought(-590,-560,190,t>w1?bk((t-w1)/.5)*off:0,()=>{const q=(t*.7)%1;block(-62,78,78,3,0,.22);block(40,84,78,1,0,-.35);block(-4+q*70,-4-Math.sin(q*Math.PI)*50+q*40,74,0,1,q*2.4)},[.75,.55]);thought(600,-560,190,t>w2?bk((t-w2)/.5)*off:0,()=>{x.save();x.translate(0,14);x.rotate(Math.sin(t*3)*.12);mark('?',2,'#8fd0f0');x.restore()},[-.75,.6])}
  else{speech(-560,-560,t>q1?bk((t-q1)/.5)*end*1.35:0,1,'#8fd0f0',()=>{x.save();x.translate(0,0);x.rotate(Math.sin(t*3)*.08);mark('?',1.05,'#8fd0f0');x.restore()});speech(570,-560,t>q2?bk((t-q2)/.5)*end*1.35:0,-1,'#f7a3ad',()=>{const s=1+.08*Math.sin(t*5);x.save();x.translate(0,-6);x.scale(s,s);heart(44,'#f58c9c');x.restore()})}
  const lk=win(t,w1,w1+1.4,.4)*.8;
  kid(t,{x:-210,y:SITY,sit:1,turn:mix(mix(.2,1,ss(t,k-.6,k-.05)),.2,lk),head:mix(6,-1,get)-5*ss(t,k-.6,k-.05)*(1-get)+Math.sin(t*1.2)*1.4,hdy:mix(mix(4,1,ss(t,k-.6,k)),0,get),ear:mix(-.8,.75,Math.max(get*.7,joy)),brow:mix(-.85,-.05,get),e:eyes(t,1,mix(.86,1,get),-.5*(1-get),{wide:joy*.7+get*.25,happy:t>e+.1?1:0}),m:M('mita',t,mix(-.6,1,Math.max(get*.75,joy)),t>e+.1?.5:0),blush:.12+joy*.12,hop:joy*Math.abs(Math.sin((t-c1)*TAU*1.2))*7*(1-ss(t,e,e+.5))});
  mom(t,{x:178,y:4,k:1.2,flip:1,sit:1,lean:Math.sin(t*.9)*.5,head:am*2.2+Math.sin(t*1.3)*1.2+win(t,no,no+1.2,.2)*Math.sin((t-no)*8)*2+win(t,ke,ke+.75,.2)*Math.sin((t-ke)*TAU*1.35)*3,e:momEyes(t,{happy:t>c1+.3||t>st+.6&&t<st+1.5?1:0}),blush:joy*.15});
  if(joy>0){burst(t,c1+.05,-210,-640);hearts(t,e,-20,-640,5)}})}
function s4(t){const c=T.cut4,a=S('s4a'),b=S('s4b'),e=E('s4b');
 if(t<b-.25)setCam(mix(20,60,ss(t,a-.8,a+.6)),mix(-325,-345,ss(t,a-.8,a+.6)),mix(1.12,1.2,ss(t,a-.8,a+.6)));else setCam(mix(140,130,ss(t,b,e)),-350,mix(1.24,1.32,ss(t,b,e)));
 room(t,'class',1.5,()=>{const w=go(t,c+.25,a-.45,-1080,-330,2.5),am=amp('mita',t),bow=ss(t,a-.25,a+.2)*(1-ss(t,b+.1,b+.8)),glad=ss(t,b+.2,b+.9),see=ss(t,a-1,a-.6);
  ram(t,{x:590,y:-20,flip:1,e:eyes(t,2,1,0,{wide:.3,happy:glad>.6?1:0}),m:{o:0,s:.9},head:act(t,'sheep',2).head+glad*Math.sin(t*6)*2,hop:glad*Math.abs(Math.sin(t*TAU*.9))*7});
  bun(t,{x:235,y:-10,e:eyes(t,3,1,0,{wide:.3*see,happy:t>b+.15&&t<b+1||t>e?1:0}),look:-.3,hop:win(t,b,b+.7,.12)*Math.abs(Math.sin((t-b)*TAU*1.4))*16,head:act(t,'qq',3).head+(t>b&&t<b+.8?Math.sin((t-b)*9)*4:0),m:M('qq',t,1,t>e?.45:0)});
  tower(-20,52,99,{knock:0,dir:1});
  kid(t,{...w,y:14,turn:1,lean:bow*4.5,head:act(t,'mita',1).head*(1-bow)+bow*9,hdy:bow*5,ear:mix(.3,-.9,Math.max(bow,.5*(1-glad))),brow:-.9*(1-glad),e:eyes(t,1,mix(1,.8,bow),-.7*bow,{happy:t>b+1.5?1:0}),m:M('mita',t,mix(-.35,1,glad),t>b+1.5?.45:0),blush:.15+bow*.2+glad*.05});
  hearts(t,b+.4,-20,-520,6)})}
function s4b(t){const c=T.cut4b,P=[.55,1.0,1.45,2.0,2.5,3.1,3.8],pl=P.map(p=>c+p),yay=ss(t,c+4.1,c+4.4);setCam(0,mix(-290,-310,ss(t,c,c+5)),mix(1.12,1.24,ss(t,c,c+5)));
 room(t,'class',1.5,()=>{const nod=i=>{let v=0;P.forEach((p,n)=>{if(n%3==i)v=Math.max(v,win(t,c+p-.35,c+p+.3,.2))});return v},n0=nod(0),n1=nod(1),n2=nod(2),j=(p,h)=>yay*Math.abs(Math.sin((t-c)*TAU*1.15+p))*h;
  ram(t,{x:5,y:-100,k:1.12,hop:n2*12+j(0,26),lean:n2*2,e:eyes(t,2,1,0,{happy:yay>.5||win(t,c+1.2,c+2.3,.05)>.5?1:0}),m:{o:yay*.75+n2*.2,s:1},head:act(t,'sheep',2).head+Math.sin(t*5)*2,blush:.35});
  bun(t,{x:-365,y:18,kneel:1,hop:j(1,12),lean:n0*3.5,e:eyes(t,3,1,0,{happy:yay>.5||win(t,c+2.4,c+3.4,.05)>.5?1:0}),m:{o:yay*.6+.15*n0,s:1},head:act(t,'qq',3).head+n0*4+Math.sin(t*5.2)*2});
  kid(t,{x:380,y:24,sit:1,flip:1,turn:.85,hop:j(2,12),lean:-n1*3,head:Math.sin(t*5)*2+n1*3,ear:.7,blush:.22,e:eyes(t,1,1,0,{wide:.25,happy:yay>.5?1:0}),m:{o:yay*.65+n1*.15,s:1}});
  tower(5,62,t,{place:pl});block(-130,140,60,1,1);block(150,142,58,4,0,.08);
  burst(t,c+4.1,5,-230,8);hearts(t,c+4.3,5,-560,7)})}
function s5(t){const st=T.cut5,a=S('s5a'),b=S('s5b'),c1=S('s5c'),e=E('s5c');setCam(mix(30,0,ss(t,st,a)),mix(-345,-385,ss(t,st,a)),mix(1.14,1.36,ss(t,st,a))+.06*ss(t,a,e)-.12*ss(t,e,TL.total));
 room(t,'class',3.5,()=>{soft(3,()=>{tower(430,-30,t,{place:[-9,-9,-9,-9,-9,-9,-9]})});
  const b2=b+dW('s5b',12),b3=b+dW('s5b',16),A=(t0,t1)=>t>t0?bk((t-t0)/.5)*(1-ss(t,t1-.4,t1)):0,bye=ss(t,e+.05,e+.4),wag=win(t,b+.05,b+1.2,.15);
  x.save();x.translate(-430,-520);thought(0,0,150,A(a+dW('s5a',8),b+.1),()=>{x.save();x.translate(0,12);x.rotate(Math.sin(t*3)*.12);mark('?',1.6,'#8fd0f0');x.restore()},[.85,.5]);x.restore();
  speech(-430,-530,A(b2,c1+.2)*1.15,1,'#8fd0f0',()=>{x.save();x.rotate(Math.sin(t*3)*.08);mark('?',1.05,'#8fd0f0');x.restore()});
  speech(430,-530,A(b3,c1+.2)*1.15,-1,'#f0b04c',()=>{for(let i=0;i<3;i++){x.beginPath();x.arc(-46+i*46,-8-Math.max(0,Math.sin(t*7-i*.9))*12,13,0,TAU);x.fillStyle=['#ffd05c','#f7a3ad','#8fd0f0'][i];x.fill();x.strokeStyle='#5b3b26';x.lineWidth=3;x.stroke()}});
  for(const d of[-1,1])speech(d*430,-530,A(c1+.35+(d+1)*.12,TL.total+9)*1.15,-d,'#f7a3ad',()=>{const s=1+.09*Math.sin(t*5+d);x.save();x.translate(0,-6);x.scale(s,s);heart(42,'#f58c9c');x.restore()});
  kid(t,{x:0,y:16,turn:0,hop:bye*Math.abs(Math.sin((t-e)*TAU*.9))*13,head:act(t,'mita',1).head+wag*Math.sin((t-b)*10)*4+bye*Math.sin(t*4)*3,ear:.6,blush:.2,e:eyes(t,1,1,0,{wide:.2,happy:(t>st+.2&&t<a-.35)||win(t,E('s5a')-.05,b,.05)>.5||t>e+.15?1:0}),m:M('mita',t,1,Math.max(bye*.7,t<a-.2?.35:0))});
  for(const d of[-1,1])hearts(t,e+.1+(d+1)*.1,d*250,-300,6)})}
const SH=[[0,s0],[T.s1,s1],[T.cut2,s2],[T.cut3,s3],[T.cut4,s4],[T.cut4b,s4b],[T.cut5,s5]];
const XF={1:.6,2:.8,3:.9,4:.9,5:.6,6:.8};let o1;
function render(t){t=Math.min(t,TL.total-.001);let i=SH.length-1;while(i&&t<SH[i][0])i--;x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.fillStyle='#fdf8ec';x.fillRect(0,0,W,H);
 SH[i][1](t);const f=XF[i];
 if(i&&t<SH[i][0]+f){const k=ss(t,SH[i][0],SH[i][0]+f);if(!o1)o1=mkc(W,H);x=o1.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);SH[i-1][1](t);x=cv.getContext('2d');x.save();x.globalAlpha=1-k;x.drawImage(o1,0,0);x.restore();const g=Math.sin(k*Math.PI)*(i==3?.2:.5);x.fillStyle=`rgba(255,249,234,${g})`;x.fillRect(0,0,W,H)}
 x.save();x.globalCompositeOperation='multiply';x.drawImage(GRAIN,0,0);x.restore();
 const fa=Math.max(1-ss(t,0,.6),ss(t,TL.total-1.1,TL.total-.1));if(fa>0){x.fillStyle=`rgba(255,250,238,${fa})`;x.fillRect(0,0,W,H)}}
