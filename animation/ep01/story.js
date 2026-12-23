const LN={};TL.lines.forEach(l=>{LN[l.id]={...l,end:l.start+l.dur}});
const S0=id=>LN[id].start,E0=id=>LN[id].end;
const K=1.28,out=k=>1-Math.pow(1-cl(k),3),bk=k=>{k=cl(k);return 1+2.4*Math.pow(k-1,3)+1.4*Math.pow(k-1,2)};
// mouth shape right now for a speaker, plus loudness for gestures
function talk(who,t){for(const l of TL.lines){if(l.who!==who||t<l.start-.1||t>l.start+l.dur+.1)continue;const u=t-l.start;let o=0,w=1,r=0;
  for(let i=0;i<l.v.length;i++){const[a,b,so,sw,sr,lab,am]=l.v[i];if(u>=a-.03&&u<b+.05){const k=(u-a)/(b-a),e=Math.sin(Math.PI*cl(.12+k*.86));o=so*am*Math.max(0,e)*(lab&&k<.2?.1:1);w=sw;r=sr*cl(e*1.6)}}
  return{on:1,o,w,r}}return{on:0,o:0,w:1,r:0}}
function M(who,t,s,rest=0){const q=talk(who,t);return{o:Math.max(q.o,q.on?0:rest),w:q.w,r:q.on?q.r:0,s}}
const amp=(who,t)=>{let a=0;for(let i=0;i<5;i++)a+=talk(who,t-i*.06).o;return a/5};
function blink(t,sd){const p=3.1+sd*.37,u=(t+sd*1.3)%p;return u<.16?1-Math.sin(u/.16*Math.PI)*1.0:1}
function eyes(t,sd,o=1,tilt=0,ex={}){return{o:Math.min(o,blink(t,sd)*o),tilt,...ex}}
const act=(t,who,sd)=>({t,k:K,y:0,head:wob(t*.7,sd)*1.6+Math.sin(t*6.5+sd)*amp(who,t)*2.2,hdy:-amp(who,t)*3,tw:Math.pow(Math.max(0,Math.sin(t*.9+sd*2)),14),seed:sd,tail:Math.sin(t*1.1)*.05});
const go=(t,a,b,x0,x1,hz=2.5,ease=1)=>{const k=ease?ss(t,a,b):cl((t-a)/(b-a)),mv=t>a&&t<b?Math.min(1,(t-a)*6,(b-t)*6):0;return{x:mix(x0,x1,k),walk:t*TAU*hz,walkAmt:mv,hop:Math.abs(Math.sin(t*TAU*hz))*11*mv,lean:0}};
let LY;function soft(px,f){const m=x,q=m.getTransform();LY=LY||mkc(W,H);x=LY.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);x.setTransform(q);f();x=m;m.save();m.setTransform(1,0,0,1,0,0);m.filter=`blur(${px}px)`;m.drawImage(LY,0,0);m.restore()}
let cam;const setCam=(X,Y,z)=>cam={X,Y,z};
const C=t=>({x:Math.sin(t*.5)*4,y:Math.cos(t*.37)*3});
function scene(t,blur,f,o={}){const w=C(t);cam.X+=w.x;cam.Y+=w.y;drawBG(cam,t,blur);x.save();toWorld(cam);f();x.restore();if(o.fg!==0)drawFG(cam,t);petals(t,o.p??12,.85)}
// ---- shots
const T={run:E0('s1n')+.25,cut2:E0('s1c')+.95,off:E0('s2d')+.35,sad:E0('s2d')+1.75,cut3:E0('s2e')+.8,res:E0('s3d')+.35,cut4:E0('s3d')+1.75,cut5:E0('s4c')+1.6,play:E0('s5d')+.7,play2:E0('s5d')+3.7,cut6:E0('s5d')+7.0};
const toyArm=(t,b=104)=>b+Math.sin(t*1.6)*4;
const mitaToy=(t,o)=>({toy:1,toyHand:o.h??-1,toyTilt:o.tl??-10,spin:o.sp??t*4.5,...o});
function s1(t){const r=T.run,near=ss(t,r-.3,r+1.6),talkB=t>S0('s1b')-.1;
 setCam(mix(-170,40,near),mix(-300,-345,near),mix(1.34-.10*ss(t,0,E0('s1n')),1.08,near));
 if(t>S0('s1c')-.25){const k=ss(t,S0('s1c')-.3,S0('s1c')+.4);setCam(mix(40,-120,k),mix(-345,-300,k),mix(1.08,1.42,k))}
 scene(t,0,()=>{const look=ss(t,r+.2,r+.8),sm=talk('mita',t).on;
  const spn=t*6+Math.sin(t*1.3)*2;
  if(t>r-.05){const g=go(t,r,r+1.55,1150,300,3.1,0),ar=ss(t,r+1.4,r+1.75),am=amp('sheep',t),ex=ar*win(t,S0('s1b')-.2,E0('s1b')+.2);
   const jump=ex*Math.abs(Math.sin((t-S0('s1b'))*TAU*1.25))*20;
   sheep({...act(t,'sheep',2),...g,flip:1,hop:g.hop*1.4+jump,lean:9*(1-ar)+4*ex,sq:ar<1?0:(jump<4?.03:0),e:eyes(t,2,1,0,{wide:.8}),brow:-.35,ear:.8,m:M('sheep',t,1,.55),blush:.3,
    hL:ar<.6?[84+Math.sin(t*20)*12,268,-1]:[mix(100,76,ex),mix(296,262,ex)-am*16,ex>.4?-1:1],hR:ar<.6?[270-Math.sin(t*20)*12,268,-1]:[mix(260,300,ex)+am*6,mix(296,240,ex)-am*22,ex>.4?-1:1]})}
  const pull=ss(t,S0('s1c')-.2,S0('s1c')+.3);
  mita({...act(t,'mita',1),x:-200,sit:1,turn:ss(t,r+.05,r+.65),...mitaToy(t,{h:-1,sp:spn,tl:-8}),armL:toyArm(t,108)+pull*10,armR:36+amp('mita',t)*30,head:act(t,'mita',1).head+mix(-6,6,look)+pull*-5,hdx:look*3,ear:look*.8,
   e:t<r?eyes(t,1,1,0,{happy:win(t,2.6,4.2,.12)>.5?1:0}):eyes(t,1,1,0,{wide:.4*(1-pull)}),m:M('mita',t,t<r?1:.7,t<r&&t>2.6&&t<4.2?.6:0),brow:-.25*pull});
  if(t<r+1){const u=t*.8;butterfly(-60+Math.sin(u)*150,-560+Math.sin(u*2.1)*46,t,'#ffd98a',1.3)}},{p:14})}
function stand2(t,o={}){ // the two-shot staging of scene 2
 const st=win(t,E0('s2b')+.25,S0('s2c')+.5,.12),ph=(t-E0('s2b')-.25)*TAU*2.2,stomp=st*Math.max(0,Math.sin(ph));
 const off=T.off,hm=win(t,S0('s2d')-.1,off),aw=ss(t,off,off+.25);const g=go(t,off+.15,off+1.6,270,760,2.6);
 const am=amp('sheep',t),ang=t>S0('s2c')-.6?1:.75;
 const fl=t<off+.1?1:0;
 sheep({...act(t,'sheep',2),...g,x:g.x+(o.sx||0),flip:fl,hop:g.hop+stomp*5,sq:st&&stomp<.1?.04:0,walk:st>.1?ph:g.walk,walkAmt:st>.1?st:g.walkAmt,lean:st*Math.sin(ph)*2+am*3,
  cross:(t>S0('s2d')-.15)?1:0,e:t>S0('s2d')&&t<S0('s2d')+.7?{o:0,happy:0}:eyes(t,2,.86,ang),brow:ang,ear:-.45,m:M('sheep',t,-.7),head:act(t,'sheep',2).head+(hm*-5*Math.min(1,Math.max(0,(t-S0('s2d'))*4)))+am*3,
  hL:[104-am*6,300,1],hR:[254+am*6,302,1]});
 const sup=ss(t,E0('s2c')-.6,E0('s2c')-.2),dn=ss(t,S0('s2d')+1.2,E0('s2d')+.3);
 mita({...act(t,'mita',1),x:-250+(o.mx||0),turn:1-.6*ss(t,T.off+.2,T.off+1.4),...mitaToy(t,{h:-1,sp:t*mix(3.4,.8,dn),tl:mix(-10,-22,dn)}),armL:mix(toyArm(t,102),82,dn),armR:34+amp('mita',t)*42+sup*16*(1-dn),
  e:eyes(t,1,mix(1,.8,dn),-.75*dn,{wide:sup*(1-dn)}),brow:-.5*sup-.3*dn,ear:mix(.4,-.9,dn),m:(q=>talk('mita',t).on?q:{...q,r:sup*(1-dn),w:.8})(M('mita',t,mix(mix(.35,-.15,ss(t,E0('s2b'),S0('s2c'))),-.7,dn),sup*(1-dn)*.34)),head:act(t,'mita',1).head+mix(3,-4,sup)+dn*5,hdy:dn*4,lean:-sup*3*(1-dn)})}
function s2(t){const a=S0('s2a'),b=S0('s2b'),c1=S0('s2c'),d=S0('s2d');
 if(t<b-.2){setCam(mix(180,225,ss(t,a-.6,E0('s2a'))),-385,mix(1.55,1.72,ss(t,a-.6,E0('s2a'))));scene(t,3,()=>stand2(t))}
 else if(t<c1-.95){setCam(-205,-385,mix(1.62,1.70,ss(t,b-.2,c1)));scene(t,3,()=>stand2(t))}
 else if(t<d-.55){const k=ss(t,c1-.3,E0('s2c')),st=win(t,E0('s2b')+.25,S0('s2c')+.5,.12);setCam(10,-330+st*Math.sin(t*46)*3.5,mix(1.10,1.26,k));scene(t,0,()=>stand2(t))}
 else{const k=ss(t,d,E0('s2d'));setCam(mix(60,40,k),-335,mix(1.20,1.12,ss(t,T.off,T.off+1.2)));scene(t,0,()=>stand2(t))}}
function vign(a,c='40,52,92'){const g=x.createRadialGradient(W/2,H*.46,H*.34,W/2,H*.5,H*1.02);g.addColorStop(0,`rgba(${c},0)`);g.addColorStop(1,`rgba(${c},${a})`);x.fillStyle=g;x.fillRect(0,0,W,H)}
function s2sad(t){const k=ss(t,T.sad,T.cut3);setCam(mix(-150,-205,k),mix(-355,-385,k),mix(1.5,1.86,k));
 scene(t,4,()=>{soft(5,()=>{sheep({...act(t,'sheep',2),x:210,y:-46,k:.92,flip:0,cross:1,e:{o:.8,tilt:1},brow:1,m:{o:0,s:-.8},ear:-.4});});
  const hes=Math.sin((t-S0('s2e'))*1.9);
  mita({...act(t,'mita',1),x:-250,turn:.4-.1*hes,...mitaToy(t,{h:-1,sp:t*.7,tl:-24}),armL:80+Math.sin(t*1.1)*2,armR:30,e:eyes(t,1.6,.70,-.95),brow:-1,ear:-1,m:{o:0,s:-.85+.2*hes},head:7+hes*3.2,hdy:7,sq:.012,tear:cl((t-S0('s2e')-1.7)/2.1)%1})},{p:5});
 x.save();x.globalCompositeOperation='multiply';x.fillStyle='rgba(176,190,226,.42)';x.fillRect(0,0,W,H);x.restore();vign(.40)}
function s3(t){const a=S0('s3a'),b=S0('s3b'),c1=S0('s3c'),d=S0('s3d'),r=T.res;const st=T.cut3;
 const g=go(t,st+.1,a-.15,-1180,-640,2.3);const hug=ss(t,c1-.2,c1+.5)*(1-ss(t,r+.6,r+1.2)),up=ss(t,d+.6,E0('s3d')+.2),det=ss(t,E0('s3d')-.4,r+.5);
 const rise=ss(t,a,a+.7);
 if(t<b-.25){const k=ss(t,st,a);setCam(mix(-560,-440,k),-340,mix(1.12,1.22,k))}
 else if(t<c1-.3)setCam(-235,-385,mix(1.62,1.72,ss(t,b,E0('s3b'))));
 else if(t<d-.18)setCam(-590,-405,mix(1.55,1.64,ss(t,c1,E0('s3c'))));
 else if(t<r+.15)setCam(-440,-350,mix(1.26,1.34,ss(t,d,r)));
 else setCam(-262,-395,mix(1.55,2.0,out((t-r-.15)/1.2)));
 const bl=(t>b-.25&&t<d-.18)||t>r+.15?3:0;
 scene(t,bl,()=>{const am=amp('qq',t),nod=win(t,E0('s3d')-.2,r+1.2)*Math.sin(t*9)*2;
  mita({...act(t,'mita',1),x:-250,flip:t<r+.15?1:0,turn:t<r+.15?mix(.25,.95,rise):ss(t,r+.3,r+.95),...mitaToy(t,{h:t<r+.15?1:-1,sp:t*mix(.8,5,det),tl:t<r+.15?mix(22,10,up):-10}),
   armR:t<r+.15?mix(80,102,up):34+det*8,armL:t<r+.15?32+amp('mita',t)*34:mix(82,108,det),e:eyes(t,1,mix(mix(.74,.86,rise),1,up),mix(-.95,.30*det,up)),brow:-(1-up)*.9,ear:mix(-1,1,up),m:M('mita',t,mix(-.7,.75,up)),head:act(t,'mita',1).head+mix(7,-1,up)-rise*2*(1-up),hdy:mix(6,-2,up)});
  qq({...act(t,'qq',3),...g,x:g.x+hug*22,armL:42+am*16,armR:mix(46+am*34+(t<b?ss(t,a-.1,a+.3)*24:0),118+am*5,Math.max(hug*.0,ss(t,d-.1,d+.4)*(1-ss(t,r+.4,r+.9)))),lean:3+hug*2,ear:t<c1?-.35:.2,
   e:g.walkAmt>.2&&t<st+1.0?{o:1,happy:1}:t>E0('s3d')?{o:1,happy:1}:eyes(t,3,t<c1?.95:.98,0),brow:t<d?-.8:-.4,m:M('qq',t,t<c1?.2:.8),head:act(t,'qq',3).head+4+nod,blush:.15})},{p:12})}
function s4(t){const st=T.cut4,a=S0('s4a'),b=S0('s4b'),c1=S0('s4c'),e1=E0('s4c');
 const g=go(t,st+.35,a-.55,-420,120,2.1),turn=a-.35,sh=ss(t,e1+.05,e1+.35);
 if(t<b-.2){const k=ss(t,st,a-.3);setCam(mix(-60,360,k),-340,mix(1.12,1.26,k))}
 else if(t<c1-.2)setCam(150,-392,mix(1.62,1.74,ss(t,b,E0('s4b'))));
 else if(t<e1+.05)setCam(340,-350,mix(1.26,1.42,ss(t,c1,e1)));
 else setCam(640,-392,mix(1.62,1.80,out((t-e1)/.7)));
 const bl=(t>b-.2&&t<c1-.2)||t>e1+.05?3:0;
 scene(t,bl,()=>{const am=amp('mita',t),shake=win(t,c1+.2,c1+1.5)*Math.sin(t*11)*4;
  qq({...act(t,'qq',3),x:mix(-760,-330,ss(t,st+.5,a+.3)),y:-34,k:K*.93,walk:t*TAU*2,walkAmt:win(t,st+.5,a+.3),armL:120*win(t,b,E0('s4c'))+40*(1-win(t,b,E0('s4c'))),armR:44,e:{o:1,happy:1},m:{o:0,s:1}});
  sheep({...act(t,'sheep',2),x:640,flip:t>turn?1:0,cross:sh>.5?0:1,hop:Math.sin(sh*Math.PI)*22,sq:0,e:eyes(t,2,mix(.8,1,Math.max(sh,ss(t,b,b+1)*.5)),mix(.9,0,Math.max(sh,ss(t,b,c1)*.6)),{wide:sh}),brow:mix(mix(.95,.35,ss(t,b,c1)),-1,sh),ear:mix(-.4,1,sh),m:{o:sh*.34,r:sh,s:-.6*(1-sh)},head:act(t,'sheep',2).head-sh*5,lean:-sh*4,hL:[74,250,-1],hR:[290,246,-1]});
  mita({...act(t,'mita',1),...g,turn:1,...mitaToy(t,{h:-1,sp:t*4,tl:-10}),armL:toyArm(t,102),armR:36+am*46+(t>b&&t<E0('s4b')?22:0)+(t>c1?ss(t,c1,c1+.3)*52:0),e:eyes(t,1,1,t>a?.32:.15),ear:.8,m:M('mita',t,t<b?.8:.35),head:act(t,'mita',1).head+shake,lean:1.5+am*2})},{p:10})}
function s5(t){const a=S0('s5a'),b=S0('s5b'),c1=S0('s5c'),d=S0('s5d'),st=T.cut5;
 const sorry=ss(t,st+.1,st+1.1)*(1-ss(t,b+1.0,b+2.4)),glad=ss(t,c1+.6,d),am=amp('sheep',t);
 if(t<b-.2)setCam(615,mix(-385,-375,ss(t,a,b)),mix(1.62,1.72,ss(t,st,b)));
 else if(t<c1-.2)setCam(mix(330,390,ss(t,b,c1)),-352,1.32);
 else{const k=ss(t,c1-.2,d);setCam(mix(150,170,k),-342,mix(1.06,1.10,k))}
 scene(t,t<b-.2?3:0,()=>{const q=go(t,b,c1-.1,-420,-240,2),jm=win(t,d-.1,T.play+.5,.1)*Math.abs(Math.sin((t-d)*TAU*1.3))*26;
  qq({...act(t,'qq',3),...q,hop:q.hop+jm*.7,armL:mix(42,122,win(t,c1-.1,c1+1.6)),armR:mix(44+amp('qq',t)*20,124+Math.sin(t*8)*8,ss(t,c1-.1,c1+.2)),e:{o:1,happy:1},m:M('qq',t,1,t>d?.5:.0),ear:.6,blush:.2});
  sheep({...act(t,'sheep',2),x:640,flip:1,hop:jm,e:eyes(t,2,mix(1,.72,sorry),-.85*sorry,{happy:t>d-.1?1:0}),look:-sorry*1.2,brow:mix(-.3,-1,sorry),ear:mix(.5,-1,sorry),m:M('sheep',t,mix(.9,-.35,sorry),t>c1+.8?.35:0),head:act(t,'sheep',2).head*(1-sorry*.5)+sorry*8,hdy:sorry*8-am*2,blush:.25+sorry*.55,lean:sorry*3,
   hL:glad>.5?[74,226-jm*.6,-1]:[mix(100,158,sorry),mix(292,302,sorry)+Math.sin(t*7)*3*sorry,1],hR:glad>.5?[290,222-jm*.6,-1]:[mix(258,196,sorry),mix(292,304,sorry)-Math.sin(t*7)*3*sorry,1]});
  mita({...act(t,'mita',1),x:150,turn:1-ss(t,c1+.1,c1+.7)+.6*ss(t,d-.2,d+.3),hop:jm*.8,...mitaToy(t,{h:-1,sp:t*4.5,tl:-10}),armL:toyArm(t,102)+(t>d?8:0),armR:36+amp('mita',t)*44+(t>b+1.7&&t<E0('s5b')?46:0)+(t>d?70:0),e:t>d||win(t,b,b+.9)>.5?{o:1,happy:1}:eyes(t,1,1,0),ear:.8,m:M('mita',t,1,t>d?.5:0)})},{p:14})}
function s5play(t){const u=t-T.play;
 if(t<T.play2){const X=-1100+u*560;setCam(X+90,-335,1.12);
  scene(t,0,()=>{const r=(off,ph,sp=2.7)=>({x:X+off+Math.sin(t*1.7+ph)*26,walk:t*TAU*sp+ph,walkAmt:1,hop:Math.abs(Math.sin(t*TAU*sp+ph))*24,lean:8});
   qq({...act(t,'qq',3),...r(-440,1),armL:mix(60,120,.5+.5*Math.sin(t*9)),armR:mix(60,122,.5-.5*Math.sin(t*9)),ear:-.5+.5*Math.sin(t*10),e:{o:1,happy:1},m:{o:.75,s:1}});
   sheep({...act(t,'sheep',2),...r(10,2.4),e:{o:1,happy:1},brow:-.4,m:{o:.7+.2*Math.sin(t*8),s:1},blush:.35,ear:.4*Math.sin(t*10),hL:[74+Math.sin(t*17)*10,240+Math.sin(t*17)*16,-1],hR:[290-Math.sin(t*17)*10,240-Math.sin(t*17)*16,-1]});
   mita({...act(t,'mita',1),...r(490,.3),turn:.75,...mitaToy(t,{h:-1,sp:t*13,tl:-22}),armL:112+Math.sin(t*8)*6,armR:62+Math.sin(t*17)*18,e:eyes(t,1,1,0,{happy:u>1.6?1:0}),m:{o:.8,s:1},ear:-.2+.4*Math.sin(t*10)})},{p:22})}
 else{const v=t-T.play2;setCam(120,mix(-350,-372,ss(v,0,3)),mix(1.0,1.10,ss(v,0,3)));
  scene(t,0,()=>{const j=p=>{const a=(t*1.45+p)%1;return{hop:Math.sin(a*Math.PI)*92,sq:a<.12||a>.9?.06:-.02}},sw=Math.sin(t*4.5);
   [[-560,-690,'heart-big'],[-90,-690,'star-big'],[350,-700,'heart-small'],[760,-600,'star-big'],[-250,-740,'star-small']].forEach(([a,b,n],i)=>{const p=bk((v-.3-i*.18)/.35);if(v<.3+i*.18)return;const im=IM['fx_'+n];x.save();x.translate(a,b+Math.sin(t*3+i)*12);x.rotate(Math.sin(t*2.4+i)*.2);x.scale(p*1.5,p*1.5);x.drawImage(im,-im.width/2,-im.height/2);x.restore()});
   qq({...act(t,'qq',3),x:-330,...j(0),armL:112+sw*14,armR:116-sw*14,ear:.6,e:{o:1,happy:1},m:{o:.85,s:1},lean:sw*4,blush:.2});
   sheep({...act(t,'sheep',2),x:570,flip:1,...j(.66),e:{o:1,happy:1},brow:-.5,m:{o:.85,s:1},blush:.4,ear:.7,hL:[72,206,-1],hR:[290,204,-1],lean:-sw*4});
   mita({...act(t,'mita',1),x:120,...j(.33),...mitaToy(t,{h:-1,sp:t*12,tl:-14}),armL:112+sw*8,armR:108-sw*12,ear:.8,e:{o:1,happy:1},m:{o:.9,s:1},lean:sw*3});},{p:24})}}
function s6(t){const st=T.cut6,a=S0('s6a'),b=S0('s6b'),c1=S0('s6c'),e1=E0('s6c');
 const k=ss(t,st,a-.1),wv=ss(t,e1-.1,e1+.3),am=amp('mita',t);setCam(0,mix(-345,-395,k),mix(1.06,1.42,k)+.10*ss(t,a,e1)-.12*ss(t,e1,TL.total));
 const mv=t<a-.1?Math.min(1,(t-st)*5,(a-.1-t)*6):0;
 scene(t,3,()=>{soft(4,()=>{const h=p=>Math.abs(Math.sin(t*TAU*.62+p))*(t>e1?52:22);
   qq({...act(t,'nobody',3),x:-420,y:-70,k:.94,hop:h(0),armL:112+Math.sin(t*5)*12*(t>e1?1:0),armR:mix(60,124,wv),e:{o:1,happy:1},m:{o:t>e1?.6:0,s:1}});
   sheep({...act(t,'nobody',2),x:425,y:-70,k:.94,flip:1,hop:h(1.4),e:{o:1,happy:1},brow:-.4,m:{o:t>e1?.6:0,s:1},blush:.3,hL:[mix(100,74,wv),mix(290,214,wv),wv>.5?-1:1],hR:[mix(260,290,wv),mix(290,210,wv)+Math.sin(t*9)*8*wv,wv>.5?-1:1]});});
  const no=win(t,b+1.1,E0('s6b'))*Math.sin(t*11)*4;
  mita({...act(t,'mita',1),x:0,y:mix(-60,0,k),k:mix(1.02,K,k),walk:t*TAU*2.1,walkAmt:mv,hop:Math.abs(Math.sin(t*TAU*2.1))*10*mv+wv*Math.abs(Math.sin(t*TAU*.9))*10,...mitaToy(t,{h:-1,sp:t*4.5,tl:-10}),armL:toyArm(t,100),
   armR:wv>.02?mix(60,118+Math.sin(t*TAU*1.9)*20,wv):36+am*40+(t>b&&t<c1?ss(t,b,b+.4)*48:0)+(t>c1?ss(t,c1,c1+.4)*30:0),
   e:wv>.6&&t>e1+.7||win(t,E0('s6a')-.35,b-.05)>.3?{o:1,happy:1}:eyes(t,1,1,t>b+.9&&t<E0('s6b')?.25:0),ear:.7,blush:.18,m:M('mita',t,1,wv*.75),head:act(t,'mita',1).head+no+wv*Math.sin(t*4)*4})},{p:18})}
const SH=[[0,s1],[T.cut2,s2],[T.sad,s2sad],[T.cut3,s3],[T.cut4,s4],[T.cut5,s5],[T.play,s5play],[T.play2,s5play],[T.cut6,s6]];
const XF={1:.7,2:.6,3:.9,4:.8,5:.5,6:.5,7:.35,8:.9};let o1,o2;
function render(t){t=Math.min(t,TL.total-.001);let i=SH.length-1;while(i&&t<SH[i][0])i--;x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.fillStyle='#fdf8ec';x.fillRect(0,0,W,H);
 SH[i][1](t);const f=XF[i];
 if(i&&t<SH[i][0]+f){ // watercolour dissolve: the previous shot melts away
  const k=ss(t,SH[i][0],SH[i][0]+f);if(!o1)o1=mkc(W,H);x=o1.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);
  const pf=SH[i-1][1]===s5play&&i==7?(()=>{const q=T.play2;T.play2=1e9;s5play(t);T.play2=q}):SH[i-1][1];pf(t);x=cv.getContext('2d');x.save();x.globalAlpha=1-k;x.drawImage(o1,0,0);x.restore();const g=Math.sin(k*Math.PI)*(i==3||i==4||i==8||i==1?.5:.22);x.fillStyle=`rgba(255,249,234,${g})`;x.fillRect(0,0,W,H)}
 x.save();x.globalCompositeOperation='multiply';x.drawImage(GRAIN,0,0);x.restore();
 const fa=Math.max(1-ss(t,0,.9),ss(t,TL.total-1.1,TL.total-.1));if(fa>0){x.fillStyle=`rgba(255,250,238,${fa})`;x.fillRect(0,0,W,H)}}
