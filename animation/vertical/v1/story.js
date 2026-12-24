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

// ---- 生活故事 EP01，手機直式版（手臂固定在客戶原圖的角度）
const E=E0,S=S0,dW=(id,n)=>(LN[id].v[n]||[0])[0];
// 手臂全部固定在客戶原圖的角度
const kid=(t,o)=>mita({...act(t,'mita',1),...o,armL:43.8,armR:43.4,lean:(o.lean||0)+Math.sin(t*1.5)*.5+amp('mita',t)*.8});
const bun=(t,o)=>qq({...act(t,'qq',3),k:K,ear:.35,blush:.25,...o,armL:61,armR:61});
const ram=(t,o)=>sheep({...act(t,'sheep',2),blush:.3,brow:-.2,ear:.5,...o,cross:1});
function sparkle(X,Y,r,a){if(a<=0)return;x.save();x.translate(X,Y);x.scale(a,a);x.fillStyle='#fff6bf';x.strokeStyle='#f0b93c';x.lineWidth=2;x.beginPath();for(let i=0;i<8;i++){const q=i%2?r*.28:r,u=i*TAU/8;x[i?'lineTo':'moveTo'](Math.cos(u)*q,Math.sin(u)*q)}x.closePath();x.fill();x.stroke();x.restore()}
function burst(t,t0,X,Y,n=6){for(let i=0;i<n;i++){const u=(t-t0-i*.05)/.9;if(u>0&&u<1)sparkle(X+Math.cos(i*2.1)*(50+u*110),Y-Math.abs(Math.sin(i*1.7))*70-u*60,18,Math.sin(u*Math.PI))}}
function hearts(t,t0,X,Y,n=6){for(let i=0;i<n;i++){const u=(t-t0-i*.32)/2.2;if(u<=0||u>=1)continue;x.save();x.translate(X+(rnd(i)-.5)*230+Math.sin(u*5+i)*18,Y-u*210);const k=(.7+rnd(i+5)*.6)*bk(u*4);x.scale(k,k);x.rotate(Math.sin(t*2+i)*.2);x.globalAlpha=1-ss(u,.6,1);heart(20,['#f7a3ad','#ffc0b0','#f58c9c'][i%3]);x.restore()}}
// hand-inked ? and !
function mark(ch,s,c){x.save();x.scale(s,s);x.lineCap='round';x.lineJoin='round';const go=()=>{x.beginPath();if(ch=='?'){x.moveTo(-22,-34);x.bezierCurveTo(-20,-66,26,-66,26,-34);x.bezierCurveTo(26,-12,0,-14,0,12)}else{x.moveTo(0,-56);x.lineTo(0,10)}x.stroke();x.beginPath();x.moveTo(0,38);x.lineTo(0,38.1);x.stroke()};x.strokeStyle='#5b3b26';x.lineWidth=23;go();x.strokeStyle=c;x.lineWidth=14.5;go();x.restore()}
function pop(ch,t,t0,X,Y,s,c,d=1.1,r=0){const u=t-t0;if(u<0||u>d)return;x.save();x.translate(X,Y-bk(u/.25)*14);x.rotate(r+Math.sin(u*16)*.10*Math.exp(-u*3));const k=bk(u/.22)*(1-ss(u,d-.2,d));x.scale(k,k);mark(ch,s,c);x.restore()}

const T={run:E('s1n')-.75,cut2:E('s1c')+.12,off:E('s2d')+.02,sad:E('s2d')+.4,cut3:E('s2e')+.2,cut4:E('s3d')+.3,cut5:E('s4c')+.12,play:S('s5d')-.12,cut6:S('s6a')-.5};
const MX=-235,RX=255;
const toyKid=(t,o)=>kid(t,{toy:1,toyHand:-1,toyTilt:-12,toyK:1.02,spin:t*4.5,...o});
function vign(a,c='40,52,92'){const g=x.createRadialGradient(W/2,H*.46,H*.22,W/2,H*.5,H*.72);g.addColorStop(0,`rgba(${c},0)`);g.addColorStop(1,`rgba(${c},${a})`);x.fillStyle=g;x.fillRect(0,0,W,H)}
// 1. the new toy
function s1(t){const r=T.run,a=S('s1b'),c=S('s1c'),near=ss(t,r-.2,a),cu=t>c-.1;
 if(cu)setCam(-222,-330,mix(1.3,1.38,ss(t,c,E('s1c'))));else setCam(mix(-200,-12,near),mix(-330,-350,near),mix(1.26+.08*ss(t,0,r),.99,near));
 scene(t,cu?3:0,()=>{const g=go(t,r,a+.25,780,RX,3.1),ex=win(t,a+.1,E('s1b')+.1,.15),look=ss(t,r+.2,a),pull=ss(t,c-.1,c+.25);
  if(t>r-.05&&!cu)ram(t,{...g,flip:1,hop:g.hop*1.5+ex*Math.abs(Math.sin((t-a)*TAU*1.25))*22,lean:g.walkAmt*5+ex*2,e:eyes(t,2,1,0,{wide:.8}),brow:-.35,ear:.8,m:M('sheep',t,1,.5)});
  const glad=1-ss(t,r+.1,r+.4);
  toyKid(t,{x:MX,y:10,sit:1,turn:mix(mix(0,.25,Math.sin(t*1.2)*.5+.5),1,look),spin:t*6+Math.sin(t*1.3)*2,hop:glad*Math.abs(Math.sin(t*TAU*.9))*8,head:act(t,'mita',1).head+glad*Math.sin(t*3.6)*4-pull*3,ear:mix(.6,.35,pull),brow:-.45*pull,blush:.2,
   e:eyes(t,1,1,0,{wide:.35*look*(1-pull),happy:t<r&&win(t,.9,3.4,.05)>.5?1:0}),m:M('mita',t,mix(1,.1,pull),glad*.5)});
  if(t<r+1){const u=t*.9+1;butterfly(-90+Math.sin(u)*170,-760+Math.sin(u*2.1)*50,t,'#ffd98a',1.4)}
  if(t>a&&!cu)burst(t,a+.05,-330,-330)},{p:14})}
// 2. cross sheep
function s2(t){const a=S('s2a'),b=S('s2b'),c=S('s2c'),d=S('s2d'),off=T.off,cA=t<b-.1,cB=!cA&&t<c-.3;
 const st=win(t,E('s2b')+.08,c+.75,.1),ph=(t-E('s2b')-.08)*TAU*2.2,stomp=st*Math.max(0,Math.sin(ph));
 if(cA)setCam(mix(RX-10,RX,ss(t,a,b)),-385,mix(1.36,1.48,ss(t,a-.4,E('s2a'))));else if(cB)setCam(MX+8,-385,mix(1.36,1.44,ss(t,b,c)));else setCam(-12,-365+st*Math.sin(t*46)*3,mix(.97,1.02,ss(t,c,E('s2c')))-.03*ss(t,d,E('s2d')));
 scene(t,cA||cB?3:0,()=>{const g=go(t,off,off+1.2,RX,760,2.6),hm=win(t,d-.05,d+.55,.12),sup=ss(t,E('s2c')-.6,E('s2c')-.2),dn=ss(t,d+.6,E('s2d')+.2);
  if(!cB)ram(t,{...g,flip:t<off?1:0,hop:g.hop+stomp*7,sq:st>.3&&stomp<.1?.035:0,walk:st>.1?ph:g.walk,walkAmt:st>.1?st:g.walkAmt,lean:st*Math.sin(ph)*2+amp('sheep',t)*3,brow:t>c-.4?1:.8,ear:-.45,e:t>d&&t<d+.45?{o:0,happy:0}:eyes(t,2,.88,.95),m:M('sheep',t,-.7),head:act(t,'sheep',2).head-hm*5+amp('sheep',t)*3});
  if(!cA)toyKid(t,{x:MX,y:10,turn:1-.4*ss(t,off,off+.6),spin:t*3+Math.sin(t)*2,toyTilt:mix(-12,-20,dn),e:eyes(t,1,mix(1,.82,dn),-.7*dn,{wide:sup*(1-dn)}),brow:-.45*sup-.35*dn-.25*(cB?1:0),ear:mix(.35,-.8,dn),m:(q=>talk('mita',t).on?q:{...q,r:sup*(1-dn),w:.8})(M('mita',t,mix(.1,-.7,dn),sup*(1-dn)*.34)),head:act(t,'mita',1).head+mix(3,-4,sup)+dn*7,hdy:dn*4,lean:-sup*2.5*(1-dn)});
  if(!cA&&!cB)pop('!',t,c+dW('s2c',6),20,-790,1.5,'#ff8a7c',1.1,-.15)})}
function s2sad(t){const a=S('s2e'),k=ss(t,T.sad,T.cut3);setCam(mix(-40,-70,k),mix(-400,-415,k),mix(1.16,1.32,k));
 scene(t,4,()=>{const hes=Math.sin((t-a)*1.9);
  toyKid(t,{x:-70,y:10,turn:.35-.1*hes,spin:t*.7,toyTilt:-22,e:eyes(t,1.6,.74,-.9),brow:-1,ear:-.95,m:{o:0,s:-.8+.2*hes},head:6+hes*3,hdy:6,tear:cl((t-a-1.2)/2)%1});
  thought(150,-905,165,bk((t-a-.1)/.4),()=>{x.save();x.translate(0,14);x.rotate(Math.sin(t*3)*.12);mark('?',1.9,'#8fd0f0');x.restore()},[-.45,.82])},{p:5});
 x.save();x.globalCompositeOperation='multiply';x.fillStyle='rgba(176,190,226,.36)';x.fillRect(0,0,W,H);x.restore();vign(.30)}
// 3. QQ comes over
const QX=-262,M3=212;
function s3(t){const a=S('s3a'),b=S('s3b'),c=S('s3c'),d=S('s3d'),st=T.cut3,cB=t>=b-.1&&t<c-.12,cC=t>=c-.12&&t<d-.1;
 if(cB)setCam(M3,-385,mix(1.34,1.44,ss(t,b,E('s3b'))));else if(cC)setCam(QX+20,-385,mix(1.34,1.42,ss(t,c,d)));else if(t<b)setCam(mix(20,-10,ss(t,st,a)),-370,mix(1.0,1.05,ss(t,st,b)));else setCam(-15,-370,mix(1.03,1.1,ss(t,d,T.cut4)));
 scene(t,cB||cC?3:0,()=>{const g=go(t,st-.1,a+.1,-760,QX,2.6),rise=ss(t,a,a+.5),up=ss(t,d+.5,E('s3d')),nod=win(t,E('s3d')-.5,T.cut4+.3,.15)*Math.sin(t*11)*2.5;
  if(!cC)toyKid(t,{x:M3,y:10,flip:1,toyHand:1,turn:mix(.3,1,rise),spin:t*mix(1,4,up),toyTilt:mix(16,8,up),e:eyes(t,1,mix(mix(.76,.9,rise),1,up),mix(-.9,.1,up)),brow:mix(-.95,.3,up),ear:mix(-.9,.8,up),m:M('mita',t,mix(-.65,.8,up)),head:act(t,'mita',1).head+mix(6,-2,up)-rise*2*(1-up),hdy:mix(5,-2,up)});
  if(!cB)bun(t,{...g,y:0,lean:2,ear:t<c?-.2:.3,brow:t<d?-.8:-.4,e:t<st+.4||t>E('s3d')-.1?{o:1,happy:1}:eyes(t,3,.98),m:M('qq',t,t<c?.3:.8,t>E('s3d')?.4:0),head:act(t,'qq',3).head+3+nod,blush:.18});
  if(!cB&&!cC&&t>d)hearts(t,d+.4,-20,-700,5)},{p:12})}
// 4 and 5. the three of them
const Q4=-355,M4=-35,R4=325;
function trio(t,o={}){bun(t,{x:Q4,y:-100,k:K*.94,...o.q});ram(t,{x:R4,y:-30,...o.r});toyKid(t,{x:M4,y:24,turn:1,...o.m})}
function s4(t){const st=T.cut4,a=S('s4a'),b=S('s4b'),c=S('s4c'),e=E('s4c'),cu=t>=b-.1&&t<c-.1;
 if(cu)setCam(M4,-385,mix(1.36,1.46,ss(t,b,c)));else if(t<b)setCam(mix(-60,-5,ss(t,st,a)),-370,mix(.96,1.0,ss(t,st,b)));else setCam(5,-370,mix(.98,1.04,ss(t,c,e)));
 const m={e:eyes(t,1,1,.12,{}),brow:.38,ear:.8,m:M('mita',t,cu?.3:.55),lean:1.2+amp('mita',t)*1.5,head:act(t,'mita',1).head+win(t,c+.1,c+1.1,.15)*Math.sin((t-c)*11)*4};
 scene(t,cu?3:0,()=>{const g=go(t,st-.1,a,-330,M4,2.3),sh=ss(t,c+.5,c+.9);
  if(cu)toyKid(t,{x:M4,y:24,turn:1,...m});
  else trio(t,{q:{x:mix(-640,Q4,ss(t,st-.1,a+.2)),walk:t*TAU*2.2,walkAmt:win(t,st,a+.2,.2),e:eyes(t,3,1),m:{o:0,s:1},brow:-.2},
   r:{flip:t>a-.1?1:0,hop:Math.sin(cl((t-c-.5)/.4)*Math.PI)*20,e:eyes(t,2,mix(.84,1,sh),mix(.85,0,sh),{wide:sh}),brow:mix(.9,-.9,sh),ear:mix(-.4,.9,sh),m:{o:sh*.34,r:sh,s:-.6*(1-sh)},lean:-sh*3},m:{...g,...m,y:24}});
  if(!cu&&t>c)pop('!',t,c+.55,345,-790,1.4,'#ffd05c',1,.15)},{p:10})}
function s5(t){const st=T.cut5,a=S('s5a'),b=S('s5b'),c=S('s5c'),cu=t<b-.1;
 if(cu)setCam(R4,-385,mix(1.36,1.46,ss(t,st,b)));else setCam(mix(0,-10,ss(t,b,c)),-370,mix(1.02,.98,ss(t,c-.2,c+.4)));
 scene(t,cu?3:0,()=>{const sorry=ss(t,st+.1,st+.7)*(1-ss(t,b+.7,b+1.6)),r={flip:1,e:eyes(t,2,mix(1,.76,sorry),-.85*sorry),look:-sorry*1.2,brow:mix(-.3,-1,sorry),ear:mix(.5,-1,sorry),m:M('sheep',t,mix(.9,-.35,sorry)),head:act(t,'sheep',2).head*(1-sorry*.5)+sorry*7,hdy:sorry*7,blush:.25+sorry*.5,lean:sorry*2};
  if(cu)ram(t,{x:R4,y:-30,...r});
  else{const tq=ss(t,c-.2,c+.2);trio(t,{r,q:{e:t>c?{o:1,happy:1}:eyes(t,3,1),m:M('qq',t,1),hop:win(t,c,c+1,.15)*Math.abs(Math.sin((t-c)*TAU*1.4))*18,ear:.6},m:{turn:1-.8*tq,e:t<b+.7||t>c+.3?{o:1,happy:1}:eyes(t,1,1),ear:.8,m:M('mita',t,1,t>c+.3?.35:0),head:act(t,'mita',1).head+win(t,b+1.6,E('s5b'),.2)*Math.sin(t*10)*3}});hearts(t,b+.2,60,-760,5)}},{p:12})}
function s5play(t){const v=t-T.play;setCam(0,mix(-385,-400,ss(v,0,2)),mix(.96,1.02,ss(v,0,2.2)));
 scene(t,0,()=>{const j=p=>{const a=(t*1.45+p)%1;return{hop:Math.sin(a*Math.PI)*88,sq:a<.12||a>.9?.05:-.02}},sw=Math.sin(t*4.5);
  [[-330,-900,'heart-big'],[-110,-985,'star-big'],[130,-930,'heart-small'],[345,-960,'star-big'],[10,-850,'star-small']].forEach(([a,b,n],i)=>{const p=bk((v-.15-i*.1)/.35);if(v<.15+i*.1)return;const im=IM['fx_'+n];x.save();x.translate(a,b+Math.sin(t*3+i)*12);x.rotate(Math.sin(t*2.4+i)*.2);x.scale(p*1.5,p*1.5);x.drawImage(im,-im.width/2,-im.height/2);x.restore()});
  bun(t,{x:-325,y:-70,...j(0),ear:.6,e:{o:1,happy:1},m:{o:.85,s:1},lean:sw*3});
  ram(t,{x:325,y:-60,flip:1,...j(.6),e:{o:1,happy:1},brow:-.5,m:M('sheep',t,1,.8),blush:.4,ear:.7,lean:-sw*3});
  toyKid(t,{x:0,y:30,...j(.3),turn:0,spin:t*12,ear:.8,e:{o:1,happy:1},m:{o:.9,s:1},lean:sw*2})},{p:24})}
// 6. to the children watching
function s6(t){const st=T.cut6,a=S('s6a'),b=S('s6b'),c=S('s6c'),e=E('s6c'),k=ss(t,st,a),bye=ss(t,e+.02,e+.35);setCam(0,mix(-370,-395,k),mix(1.04,1.18,k)+.05*ss(t,a,e)-.10*ss(t,e,TL.total));
 scene(t,3,()=>{soft(4,()=>{const h=p=>Math.abs(Math.sin(t*TAU*.62+p))*(16+bye*30);
   bun(t,{x:-318,y:-120,k:.98,hop:h(0),e:{o:1,happy:1},m:{o:bye*.6,s:1}});ram(t,{x:322,y:-120,k:.98,flip:1,hop:h(1.4),e:{o:1,happy:1},brow:-.4,m:{o:bye*.6,s:1}})});
  toyKid(t,{x:0,y:16,turn:0,hop:bye*Math.abs(Math.sin((t-e)*TAU*.95))*14,ear:.7,blush:.2,head:act(t,'mita',1).head+win(t,b+.7,E('s6b'),.12)*Math.sin((t-b)*12)*4+bye*Math.sin(t*4)*3,brow:.25*win(t,b,E('s6b'),.2),
   e:eyes(t,1,1,0,{wide:.2,happy:win(t,E('s6a')-.05,b,.03)>.5||t>e+.1||t<a-.1?1:0}),m:M('mita',t,1,Math.max(bye*.75,t<a-.1?.4:0))});
  hearts(t,b+1,-250,-620,3);for(const d of[-1,1])hearts(t,e+(d+1)*.08,d*230,-600,6)},{p:18})}
const SH=[[0,s1],[T.cut2,s2],[T.sad,s2sad],[T.cut3,s3],[T.cut4,s4],[T.cut5,s5],[T.play,s5play],[T.cut6,s6]];
const XF={1:.25,2:.4,3:.45,4:.45,5:.25,6:.3,7:.45};let o1;
function render(t){t=Math.min(t,TL.total-.001);let i=SH.length-1;while(i&&t<SH[i][0])i--;x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.fillStyle='#fdf8ec';x.fillRect(0,0,W,H);
 SH[i][1](t);const f=XF[i];
 if(i&&t<SH[i][0]+f){const k=ss(t,SH[i][0],SH[i][0]+f);if(!o1)o1=mkc(W,H);x=o1.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);SH[i-1][1](t);x=cv.getContext('2d');x.save();x.globalAlpha=1-k;x.drawImage(o1,0,0);x.restore();const g=Math.sin(k*Math.PI)*(i==3?.2:.5);x.fillStyle=`rgba(255,249,234,${g})`;x.fillRect(0,0,W,H)}
 x.save();x.globalCompositeOperation='multiply';x.drawImage(GRAIN,0,0);x.restore();
 const fa=Math.max(1-ss(t,0,.25),ss(t,TL.total-.6,TL.total-.04));if(fa>0){x.fillStyle=`rgba(255,250,238,${fa})`;x.fillRect(0,0,W,H)}}
