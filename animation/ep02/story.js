const LN={};TL.lines.forEach(l=>{LN[l.id]={...l,end:l.start+l.dur}});
const S0=id=>LN[id].start,E0=id=>LN[id].end;
const K=1.28,out=k=>1-Math.pow(1-cl(k),3),bk=k=>{k=cl(k);return 1+2.4*Math.pow(k-1,3)+1.4*Math.pow(k-1,2)};
// mouth shape right now for a speaker, plus loudness for gestures
function talk(who,t){for(const l of TL.lines){if(l.who!==who||t<l.start-.1||t>l.start+l.dur+.1)continue;const u=t-l.start;let o=0,w=1,r=0;
  for(let i=0;i<l.v.length;i++){const[a,b,so,sw,sr,lab,am]=l.v[i];if(u>=a-.03&&u<b+.05){const k=(u-a)/(b-a),e=Math.sin(Math.PI*cl(.12+k*.86));o=so*am*Math.max(0,e)*(lab&&k<.2?.1:1);w=sw;r=sr*cl(e*1.6)}}
  return{on:1,o,w,r}}return{on:0,o:0,w:1,r:0}}
function M(who,t,s,rest=0){const q=talk(who,t);return{o:Math.max(q.o,q.on?0:rest),w:q.w,r:q.on?q.r:0,s}}
const amp=(who,t)=>{let a=0;for(let i=0;i<5;i++)a+=talk(who,t-i*.06).o;return a/5};
function blink(t,sd){const p=3.1+sd*.37,u=(t+sd*1.3)%p;return u<.16?1-Math.pow(Math.max(0,Math.sin(u/.16*Math.PI)),.3):1}
function eyes(t,sd,o=1,tilt=0,ex={}){return{o:Math.min(o,blink(t,sd)*o),tilt,...ex}}
const act=(t,who,sd)=>({t,k:K,y:0,head:wob(t*.7,sd)*1.6+Math.sin(t*6.5+sd)*amp(who,t)*2.2,hdy:-amp(who,t)*3,tw:Math.pow(Math.max(0,Math.sin(t*.9+sd*2)),14),seed:sd,tail:Math.sin(t*1.1)*.05});
const go=(t,a,b,x0,x1,hz=2.5,ease=1)=>{const k=ease?ss(t,a,b):cl((t-a)/(b-a)),mv=t>a&&t<b?Math.min(1,(t-a)*6,(b-t)*6):0;return{x:mix(x0,x1,k),walk:t*TAU*hz,walkAmt:mv,hop:Math.abs(Math.sin(t*TAU*hz))*11*mv,lean:0}};
let LY;function soft(px,f){const m=x,q=m.getTransform();LY=LY||mkc(W,H);x=LY.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);x.setTransform(q);f();x=m;m.save();m.setTransform(1,0,0,1,0,0);m.filter=`blur(${px}px)`;m.drawImage(LY,0,0);m.restore()}
let cam;const setCam=(X,Y,z)=>cam={X,Y,z};
const C=t=>({x:Math.sin(t*.5)*4,y:Math.cos(t*.37)*3});
function scene(t,blur,f,o={}){const w=C(t);cam.X+=w.x;cam.Y+=w.y;drawBG(cam,t,blur);x.save();toWorld(cam);f();x.restore();if(o.fg!==0)drawFG(cam,t);petals(t,o.p??12,.85)}

// ---- EP02 shots
const E=E0,S=S0,KM=1.34;
const T={s1:3.5,cut2:E('s1b')+2.6,cut3:E('s2c')+1.1,cut4:E('s3e')+1.4,cut4b:E('s3e')+6.3,cut5:E('s4a')+1.6};
function room(t,key,blur,f){const w=C(t);cam.X+=w.x;cam.Y+=w.y;x.save();toWorld(cam);const q=x;if(blur){x.filter=`blur(${blur}px)`}x.drawImage(LAY[key],-1400,-1050);x.filter='none';f();x.restore();
 // dust of light
 for(let i=0;i<9;i++){const u=((t*.05+rnd(i))%1),X=W*rnd(i+9)+Math.sin(t*.6+i)*40,Y=H*(1-u);x.save();x.globalAlpha=.32*win(u,0,1,.25);x.fillStyle='#fffbe0';x.beginPath();x.arc(X,Y,3+rnd(i+4)*5,0,TAU);x.fill();x.restore()}}
const kid=(t,o)=>mita({...act(t,'mita',1),armL:30+amp('mita',t)*18,armR:34+amp('mita',t)*30,...o});
const mom=(t,o)=>mama({...act(t,'mama',4),k:KM,seed:4,e:momEyes(t),brow:-.32,m:M('mama',t,.9),ear:.2,...o});
const momEyes=(t,o=1,ex={})=>eyes(t,4,o,0,{wide:.9,...ex});
function sparkle(X,Y,r,a){if(a<=0)return;x.save();x.translate(X,Y);x.scale(a,a);x.fillStyle='#fff6bf';x.strokeStyle='#f0b93c';x.lineWidth=2;x.beginPath();for(let i=0;i<8;i++){const q=i%2?r*.28:r,u=i*TAU/8;x[i?'lineTo':'moveTo'](Math.cos(u)*q,Math.sin(u)*q)}x.closePath();x.fill();x.stroke();x.restore()}
function hearts(t,t0,X,Y,n=6){for(let i=0;i<n;i++){const u=(t-t0-i*.32)/2.2;if(u<=0||u>=1)continue;x.save();x.translate(X+(rnd(i)-.5)*230+Math.sin(u*5+i)*18,Y-u*210);const k=(.7+rnd(i+5)*.6)*bk(u*4);x.scale(k,k);x.rotate(Math.sin(t*2+i)*.2);x.globalAlpha=1-ss(u,.6,1);heart(20,['#f7a3ad','#ffc0b0','#f58c9c'][i%3]);x.restore()}}
// title over the park, the new car drives through
function s0(t){setCam(mix(60,20,ss(t,0,4)),-330,1.06);
 scene(t,2,()=>{const u=cl((t-.5)/2.9),X=mix(-1150,1150,u);x.save();for(let i=0;i<4;i++){const q=u*1-.03*i-.05,A=mix(-1150,1150,q);x.globalAlpha=.34-.07*i;x.fillStyle='#efe2bf';x.beginPath();x.ellipse(A-90,8-i*5,34+i*12,18+i*8,0,0,TAU);x.fill()}x.restore();car({X,Y:30,k:1.5,roll:X/37,bob:Math.abs(Math.sin(t*19))*3,t,lean:-.02})},{p:14});
 const k=bk((t-.45)/.6),im=IM.bg_title,o=1-ss(t,3.2,3.8);if(t>.45){x.save();x.globalAlpha=o;x.translate(W/2,330+Math.sin(t*1.6)*5);x.scale(k*1.12,k*1.12);x.drawImage(im,-750,-150);x.restore()}}
function carPath(t){ // drives in, stops between them; later runs a happy loop
 const a=S('s1a'),e=E('s1b')+.15;if(t<a+1.2){const u=out((t-a+.9)/2.1),X=mix(-1250,-10,u);return{X,Y:44,roll:X/33,bob:u<.98?Math.abs(Math.sin(t*20))*2.5:0,flip:0}}
 if(t<e)return{X:-10,Y:44,roll:0,bob:Math.max(0,Math.sin((t-S('s1b'))*9))*2,flip:0};
 const q=(t-e)*2.5*ss(t,e,e+.7),X=-10+Math.sin(q)*330,v=Math.cos(q);return{X,Y:62-Math.cos(q)*20,roll:X/33,bob:Math.abs(Math.sin(t*20))*2.5,flip:v<0?1:0}}
function s1(t){const a=S('s1a'),b=S('s1b'),e=E('s1b'),cu=t>b-.25&&t<e+.25;
 if(cu)setCam(mix(215,235,ss(t,b,e)),-375,mix(1.55,1.72,ss(t,b-.2,e)));else if(t<b)setCam(mix(-150,-60,ss(t,a-1,E('s1a'))),-330,mix(1.16,1.24,ss(t,a-1,E('s1a'))));else setCam(0,-315,mix(1.12,1.05,ss(t,e,e+2)));
 scene(t,cu?4:0,()=>{const qa=amp('qq',t),jq=(win(t,a-.1,a+1.6)+win(t,e+.2,T.cut2+1,.2)*.8)*Math.abs(Math.sin((t-a)*TAU*1.15))*24;
  const w=go(t,2.4,a-.1,900,330,2.6);
  qq({...act(t,'qq',3),x:-345,k:K,hop:jq,remote:1,armR:78+Math.sin(t*3)*5+qa*8,armL:t<a+1.7?112+Math.sin(t*9)*14:58+qa*18,e:eyes(t,3,1,0,{happy:(t>a+.1&&t<a+.9)||t>e+.4?1:0}),m:M('qq',t,1,t>e+.4?.55:0),blush:.25,ear:.4,head:act(t,'qq',3).head+3});
  const ex=ss(t,b-.15,b+.2)*(1-ss(t,e-.1,e+.5)),want=ss(t,S('s1b')+dW('s1b',5),e),aft=ss(t,e+.5,e+1.2),jm=ex*(1-want)*Math.abs(Math.sin((t-b)*TAU*1.3))*20;
  kid(t,{...w,flip:1,turn:.85,hop:w.hop+jm,armL:mix(34,96,ex*(1-want*.55))+Math.sin(t*10)*6*ex*(1-want),armR:mix(34,100,ex*(1-want*.55))-Math.sin(t*10)*6*ex*(1-want),
   e:eyes(t,1,1,-.25*want-.25*aft,{wide:.9*ex}),ear:mix(.6*(ex+.3),-.55,aft),brow:-.45*want*(1-aft)-.55*aft,m:M('mita',t,mix(1,-.35,aft),ex*.2),head:mix(-3,6,Math.max(want*.5,aft)),hdx:3,blush:.12+.2*ex});
  if(ex>.05)for(let i=0;i<5;i++){const u=((t*1.2+i*.37)%1);sparkle(330+[-215,-175,190,215,-10][i],-[560,300,500,330,660][i],20,Math.sin(u*Math.PI)*ex)}
  if(!cu||1)car({...carPath(t),k:1.12,t})},{p:14})}
// time of the n-th syllable inside a line
const dW=(id,n)=>(LN[id].v[n]||[0])[0];
const SITY=-104;
function s2(t){const st=T.cut2,a=S('s2a'),b=S('s2b'),c1=S('s2c'),en=E('s2a')+.35;
 if(t<E('s2a')+.3){const k=ss(t,st,E('s2a'));setCam(mix(-120,-250,k),mix(-355,-395,k),mix(1.12,1.52,k))}
 else{const k=ss(t,E('s2a')+.3,b);setCam(mix(-60,10,ss(t,c1,E('s2c'))),mix(-395,-400,k),mix(1.12,1.18,ss(t,b,E('s2c'))))}
 room(t,'living',0,()=>{const sg=win(t,st+.9,st+2.2,.4),look=ss(t,b-.6,b),mw=go(t,en,b-.25,1180,285,1.9),yes=win(t,c1-.05,E('s2c')+.2,.15);
  kid(t,{x:-300,y:SITY,sit:1,turn:mix(mix(0,.2,Math.sin(t*.8)*.5+.5),1,look),armL:28+amp('mita',t)*34,armR:30+amp('mita',t)*26,head:mix(7,1,look)+Math.sin(t*1.3)*1.6+yes*Math.sin((t-c1)*9)*4,hdy:mix(6,1,look)+sg*4-sg*3,sq:sg*.02,ear:mix(-1,-.45,look),
   e:eyes(t,1.6,mix(.74,.92,look),-.85+.35*look),brow:-1+.2*look,m:M('mita',t,-.75,sg*.18)});
  if(t>en-.1){const am=amp('mama',t),ln=ss(t,b-.3,b+.2);mom(t,{...mw,flip:1,hop:mw.hop*.5,lean:ln*5,head:-2+ln*5+Math.sin(t*1.7)*1.2+am*2,hL:[mix(84,112,ln),mix(338,318,ln)],hR:[mix(214,236,ln)+am*8,mix(338,300,ln)-am*16],m:M('mama',t,.6)})}})}
function pair(t,o={}){ // Mita and Mama side by side on the sofa
 const am=amp('mama',t),pat=o.pat||0,hug=o.hug||0;
 kid(t,{x:-185,y:SITY,sit:1,turn:1,...o.m});
 mom(t,{x:150,y:14,flip:1,sit:1,arm:1.3,hR:[322+Math.sin(t*5)*pat*5,316-Math.abs(Math.sin(t*5))*pat*9],hL:[mix(112,78,am),mix(344,296,am),1],lean:hug*4,head:1+am*2.5+Math.sin(t*1.3)*1.4+hug*4,...o.a})}
function s3(t){const st=T.cut3,a=S('s3a'),b=S('s3b'),c1=S('s3c'),d=S('s3d'),f=S('s3e');
 const no=b+dW('s3b',LN.s3b.v.length-13),b2=b+dW('s3b',7);
 if(t<b-.3)setCam(0,-400,mix(1.24,1.32,ss(t,st,E('s3a'))));else if(t<c1-.25)setCam(0,-405,mix(1.32,1.14,ss(t,b-.3,b+.5)));
 else if(t<d-.2)setCam(mix(-150,-160,ss(t,c1,d)),-435,mix(1.62,1.70,ss(t,c1,d)));else if(t<f-.35)setCam(mix(20,0,ss(t,d,f)),-410,mix(1.42,1.34,ss(t,d,f)));else setCam(0,-405,mix(1.22,1.14,ss(t,f-.35,f+.5)));
 room(t,'living',2.5,()=>{const th=ss(t,no,no+.6),hop=ss(t,E('s3c')-.5,d+.6),joy=ss(t,d+.3,d+1.2),wd=win(t,f+.2,E('s3e')+2,.4);
  const p1=bk((t-b-.15)/.5)*(1-ss(t,no+.1,no+.6)),p2=bk((t-b2)/.5)*(1-ss(t,no+.2,no+.7)),l5=LN.s3e.v,p3=bk((t-f-dW('s3e',7))/.5),p4=bk((t-f-dW('s3e',l5.length-8))/.5);
  if(t<c1){thought(-590,-560,190,t>b?Math.max(0,p1):0,()=>{x.scale(1.12,1.12);car({X:0,Y:48,roll:t*4,bob:Math.abs(Math.sin(t*12))*2,t,ghost:1})},[.75,.55]);
   thought(600,-560,190,t>b2?Math.max(0,p2):0,()=>{ball(-72,74,48,Math.sin(t*2)*.2);x.save();x.translate(18,86);pinwheel(t*3,1.05);x.restore();block(96,74,64,3)},[-.75,.6])}
  if(t>f){thought(-590,-560,195,t>f+dW('s3e',7)?p3:0,()=>{piggy({X:4,Y:92,k:1.12,sq:.05*Math.max(0,Math.sin(t*6))});const u=(t*1.0)%1;coin(8,mix(-130,-46,u*u),19*(u<.96?1:0)+.01,t*5)},[.75,.55]);
   thought(600,-560,195,t>f+dW('s3e',l5.length-8)?p4:0,()=>{x.scale(1.12,1.12);car({X:0,Y:50,t,ghost:1,bob:Math.abs(Math.sin(t*5))*5});for(let i=0;i<4;i++)sparkle([-120,110,-60,70][i],[-40,-60,-110,-112][i],15,Math.abs(Math.sin(t*2.4+i)))},[-.75,.6])}
  const look1=win(t,b+.2,no+.2,.4),look2=win(t,b2,no+.2,.4);
  pair(t,{pat:win(t,a,b,.3)+win(t,d,f+.4,.3),hug:joy*(1-ss(t,f-.3,f)),
   m:{turn:mix(1,.15,look1*(1-look2)*.9)*1,head:mix(4,-2,joy)+Math.sin(t*1.2)*1.5-look1*3,ear:mix(-.6,.7,Math.max(joy,look1*.7+.0)),brow:-.7*(1-joy)*(1-look1*.6),e:eyes(t,1,mix(.88,1,Math.max(look1,joy)),-.45*(1-Math.max(joy,look1)),{wide:joy*.4+look1*.4,happy:(t>E('s3d')-.7&&t<f+.1)||t>E('s3e')+.15?1:0}),
    m:M('mita',t,mix(mix(-.35,.25,look1),1,joy),t>E('s3e')+.15?.45:0),armR:32+amp('mita',t)*30+joy*10,blush:.12+joy*.15},
   a:{e:momEyes(t,1,{happy:win(t,d-.05,d+.9,.05)>.5||t>E('s3d')-.2&&t<f?1:0}),m:M('mama',t,1),blush:joy*.15}});
  hearts(t,d+.5,-20,-640,8)})}
const SHX=-930,SHY=-610; // toy shelf of the bedroom, world coords of its corner
function toys(t){x.save();x.translate(SHX,SHY);
 ball(95,176,56,0);block(192,176,62,3);block(256,176,62,1);block(224,114,58,4,1);x.save();x.translate(385,180);x.scale(.92,.92);pinwheel(t*1.2,1);x.restore();
 for(let i=0,X=40;i<6;i++){const c=['#8fc3e3','#f4a99f','#ffd98a','#a7d3a0','#cdb4e6','#f2b57f'][i],w=26+rnd(i)*12,h=96+rnd(i+3)*26;sh(()=>x.roundRect(X,352-h,w,h,4),c,3);x.fillStyle='rgba(255,255,255,.7)';x.fillRect(X+6,352-h+16,w-12,8);X+=w+3}
 // drum
 x.save();x.translate(345,352);sh(()=>x.roundRect(-62,-84,124,84,14),lg('#ff9d8d','#e9635f',-84,0),3.2);sh(()=>x.ellipse(0,-84,62,17,0,0,TAU),'#fff8e6',3.2);x.strokeStyle='#ffe39a';x.lineWidth=5;x.beginPath();for(let i=0;i<=6;i++)x[i?'lineTo':'moveTo'](-60+i*20,i%2?-14:-62);x.stroke();x.restore();
 // wooden train
 x.save();x.translate(60,528);sh(()=>x.roundRect(0,-72,96,52,10),'#8fd0f0',3.2);sh(()=>x.roundRect(4,-112,48,46,8),'#5aa9dc',3.2);sh(()=>x.roundRect(68,-98,16,28,4),'#ffd866',3);sh(()=>x.roundRect(116,-66,92,46,10),'#ffb48a',3.2);block(140,-66,34,2);block(180,-66,34,4);for(const X of[22,74,138,186])sh(()=>x.arc(X,-15,15,0,TAU),'#f7e7c4',3.2);x.restore();
 // kite
 x.save();x.translate(352,455);x.rotate(.2);sh(()=>{x.moveTo(0,-62);x.lineTo(48,-6);x.lineTo(0,64);x.lineTo(-48,-6);x.closePath()},'#a7d3a0',3.2);x.beginPath();x.moveTo(0,-62);x.lineTo(0,64);x.moveTo(-48,-6);x.lineTo(48,-6);x.lineWidth=2.4;x.stroke();heart(15,'#fff1ee',0);x.restore();x.restore()}
function table(X,Y,w=300){x.save();x.translate(X,Y);shadow(w*.62);for(const d of[-1,1])sh(()=>{x.moveTo(d*w*.36-12,-150);x.lineTo(d*w*.36+12,-150);x.lineTo(d*w*.40+9,0);x.lineTo(d*w*.40-9,0);x.closePath()},'#d9a978',3.4);sh(()=>x.ellipse(0,-146,w/2,34,0,0,TAU),'#cf9c69',3.6);sh(()=>x.ellipse(0,-158,w/2,34,0,0,TAU),lg('#f7dbb0','#e8bf8c',-192,-124),3.6);x.restore()}
function s4(t){const st=T.cut4,mx=-150,px=mx+172,ty=10;setCam(mix(-30,20,ss(t,st,T.cut4b)),mix(-345,-360,ss(t,st,T.cut4b)),mix(1.2,1.42,ss(t,st,T.cut4b)));
 room(t,'bed',2,()=>{toys(t);let arm=44,ho=0,sq=0,hp=0;const hits=[1.35,2.55,3.75];const fall=[];
  hits.forEach((h,i)=>{const u=t-st-h;if(u>-.75&&u<.45){const up=ss(u,-.75,-.25)*(1-ss(u,.1,.45));arm=44+up*62;ho=u<0?1:0}if(u>=0&&u<.3)fall.push(u/.3);if(u>.3)sq=Math.max(sq,Math.exp(-(u-.3)*6)*Math.abs(Math.cos((u-.3)*14))*.10);if(u>.25&&u<1)hp=1});
  const done=t>st+4.05;const th=(90-arm)*D,hx=mx+K*(194.5+Math.cos(th)*99-147),hy=20+K*(238+Math.sin(th)*99-490);
  kid(t,{x:mx,y:20,turn:.9,armR:arm,armL:done?108+Math.sin(t*11)*10:36,hop:done?Math.abs(Math.sin((t-st-4.05)*TAU*1.3))*18:0,head:done?-3:3+Math.sin(t*2)*1.5,ear:.7,blush:.2,e:done?{o:1,happy:1}:eyes(t,1,1,0,{wide:.4}),m:{o:done?.7:hp?.3:0,s:1}});
  table(px+30,46,330);piggy({X:px+30,Y:-112,k:1.12,sq});
  if(ho&&arm>50)coin(hx+4,hy-26,21,0);
  for(const u of fall)coin(mix(px+36,px+40,u),mix(-345,-252,u*u),21*(u>.8?1-(u-.8)*3:1),u*5);
  hits.forEach((h,i)=>{const u=(t-st-h-.3)/.7;if(u>0&&u<1)for(let j=0;j<5;j++){const a=-TAU/4+(j-2)*.5;sparkle(px+36+Math.cos(a)*(40+u*70),-275+Math.sin(a)*(30+u*70),15,Math.sin(u*Math.PI))}})})}
const BL=[[-74,0,3,0,.5],[0,0,0,0,.9],[74,0,2,0,1.3],[-38,1,1,0,1.8],[38,1,4,0,2.25],[0,2,5,0,2.8],[0,3,0,1,3.6]];
function s4b(t){const st=T.cut4b,a=S('s4a'),k=ss(t,a-.5,a+.1);setCam(mix(0,150,k),mix(-250,-300,k),mix(1.18,1.5,k));
 room(t,'bed',2.5,()=>{toys(t);const ph=(t-st)*TAU*.9;let la=0,lb=0;BL.forEach((q,i)=>{const w=win(t,st+q[4]-.45,st+q[4]+.25,.2);if(i%2)lb=Math.max(lb,w);else la=Math.max(la,w)});const yay=ss(t,st+3.75,st+4);
  qq({...act(t,'qq',3),x:-285,y:14,k:K,kneel:1,armR:mix(58,84,lb)+yay*Math.sin(t*10)*6+yay*34,armL:mix(50,112,yay),e:eyes(t,3,1,0,{happy:yay>.5||win(t,st+1,st+2.4,.05)>.5?1:0}),m:{o:yay*.6*(1-k*.6)+.12*lb,s:1},blush:.25,ear:.3,head:act(t,'qq',3).head+2+Math.sin(ph)*2});
  kid(t,{x:290,y:26,sit:1,flip:1,turn:mix(.9,.12,ss(t,a-.35,a+.15)),armR:mix(38,82,la)+amp('mita',t)*28*k,armL:mix(34,60,la*.4)+yay*(1-k)*40+k*34+k*amp('mita',t)*24,head:Math.sin(ph+1)*2-k*2,ear:.7,blush:.2,e:eyes(t,1,1,0,{wide:.2,happy:(yay>.5&&t<a-.3)||t>E('s4a')+.1?1:0}),m:M('mita',t,1,yay&&t<a-.1?.5:t>E('s4a')+.1?.5:0)});
  x.save();x.translate(0,52);x.save();x.translate(0,2);shadow(150);x.restore();const s=72;BL.forEach((q,i)=>{const u=(t-st-q[4])/.38;if(u<-.02)return;const v=cl(u),bn=v<1?-(1-v*v)*150:-Math.abs(Math.sin((u-1)*7))*7*Math.exp(-(u-1)*3);block(q[0],-q[1]*s+bn,s-2,q[2],q[3],(1-v)*(i%2?.3:-.3))});x.restore();
  block(-120,150,64,5,0,.1);block(150,150,60,1,1);ball(560,120,54,t*.2);
  if(yay)for(let i=0;i<6;i++){const u=(t-st-3.7-i*.07)/.9;if(u>0&&u<1)sparkle(Math.cos(i)*(60+u*90),-230-Math.abs(Math.sin(i*2))*80-u*50,18,Math.sin(u*Math.PI))}})}
function s5(t){const st=T.cut5,a=S('s5a'),b=S('s5b'),c1=S('s5c'),e=E('s5c');setCam(mix(20,0,ss(t,st,a)),mix(-345,-385,ss(t,st,a)),mix(1.16,1.42,ss(t,st,a))+.10*ss(t,a,e)-.16*ss(t,e,TL.total));
 room(t,'bed',4,()=>{soft(3,()=>{toys(t);table(430,-40,300);piggy({X:430,Y:-196,k:1.05})});
  const wv=ss(t,e+.05,e+.5),am=amp('mita',t),nn=win(t,b+.05,b+1.2,.15),n2=win(t,b+dW('s5b',8),b+dW('s5b',8)+1.1,.15),ch=ss(t,c1,c1+.4)*(1-ss(t,c1+dW('s5c',8)-.2,c1+dW('s5c',8)+.2)),wi=ss(t,c1+dW('s5c',8),c1+dW('s5c',8)+.4);
  kid(t,{x:0,y:16,turn:0,hop:wv*Math.abs(Math.sin(t*TAU*.9))*12,armR:mix(34+am*42+win(t,a,E('s5a'),.4)*38+ch*8+wi*52,124+Math.sin(t*TAU*1.8)*20,wv),armL:34+am*30+win(t,a+.8,E('s5a'),.4)*40+wi*46*(1-wv*.5),head:act(t,'mita',1).head+(nn+n2*.8)*Math.sin(t*10)*4+wv*Math.sin(t*4)*4,ear:.6,blush:.2,
   e:eyes(t,1,1,0,{wide:.2,happy:(t>st+.2&&t<a-.35)||win(t,E('s5a')-.1,b,.05)>.5||t>e+.15?1:0}),m:M('mita',t,1,Math.max(wv*.7,t<a-.2?.35:0))});
  for(const d of[-1,1])hearts(t,e+.1+(d+1)*.1,d*300,-420,7)})}
const SH=[[0,s0],[T.s1,s1],[T.cut2,s2],[T.cut3,s3],[T.cut4,s4],[T.cut4b,s4b],[T.cut5,s5]];
const XF={1:.6,2:.9,3:.6,4:.9,5:.7,6:.8};let o1;
function render(t){t=Math.min(t,TL.total-.001);let i=SH.length-1;while(i&&t<SH[i][0])i--;x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.fillStyle='#fdf8ec';x.fillRect(0,0,W,H);
 SH[i][1](t);const f=XF[i];
 if(i&&t<SH[i][0]+f){const k=ss(t,SH[i][0],SH[i][0]+f);if(!o1)o1=mkc(W,H);x=o1.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);SH[i-1][1](t);x=cv.getContext('2d');x.save();x.globalAlpha=1-k;x.drawImage(o1,0,0);x.restore();const g=Math.sin(k*Math.PI)*(i==3?.2:.5);x.fillStyle=`rgba(255,249,234,${g})`;x.fillRect(0,0,W,H)}
 x.save();x.globalCompositeOperation='multiply';x.drawImage(GRAIN,0,0);x.restore();
 const fa=Math.max(1-ss(t,0,.6),ss(t,TL.total-1.1,TL.total-.1));if(fa>0){x.fillStyle=`rgba(255,250,238,${fa})`;x.fillRect(0,0,W,H)}}
