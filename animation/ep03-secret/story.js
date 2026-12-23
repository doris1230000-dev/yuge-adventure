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

// ---- 生活小教室 EP03 shots
const E=E0,S=S0,KM=1.34,dW=(id,n)=>(LN[id].v[n]||[0])[0],SITY=0;
const T={s1:3.3,cut2:E('s1e')+.55,cut4:S('s4a')-1.9};T.leave=E('s2a')+.25;T.cut3=T.leave+1.15;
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
const wf=(t,o)=>wolf({...act(t,'wolf',5),k:1.42,look:1,...o,e:o.e||eyes(t,5)});
const kc='#5b3b26';
function lock(s,open=0,col=['#ffd98a','#f0b04c']){x.save();x.scale(s,s);x.lineCap='round';x.save();x.translate(-24,-14);x.rotate(-open*.5);x.translate(24,14-open*10);for(const[c,w]of[[kc,19],['#d7dee8',11]]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(-24,-8);x.lineTo(-24,-26);x.arc(0,-26,24,Math.PI,0);x.lineTo(24,open>.5?-22:-8);x.stroke()}x.restore();
 sh(()=>x.roundRect(-40,-12,80,62,14),lg(col[0],col[1],-12,50),5);x.fillStyle=kc;x.beginPath();x.arc(0,12,8,0,TAU);x.fill();x.beginPath();x.moveTo(-4,14);x.lineTo(4,14);x.lineTo(7,34);x.lineTo(-7,34);x.closePath();x.fill();x.restore()}
function cross(s,k=1){x.save();x.scale(s,s);x.lineCap='round';for(const[c,w]of[[kc,26],['#f0685f',16]]){x.strokeStyle=c;x.lineWidth=w;const a=cl(k*2),b=cl(k*2-1);x.beginPath();x.moveTo(-32,-32);x.lineTo(-32+64*a,-32+64*a);if(b){x.moveTo(32,-32);x.lineTo(32-64*b,-32+64*b)}x.stroke()}x.restore()}
function door(s){x.save();x.scale(s,s);sh(()=>x.roundRect(-46,-62,92,124,6),'#c99a6c',5);sh(()=>x.roundRect(-34,-50,68,112,3),lg('#8f97b8','#b3b5ca',-50,62),3.5);x.restore()}
const bobk=(t,q=3)=>x.rotate(Math.sin(t*q)*.07);
function blocks(X,Y){for(const[a,b,c,kd,r]of[[-34,0,3,0,0],[32,0,1,0,0],[0,-1,0,0,0],[0,-2,4,1,0]])block(X+a,Y+b*62,62,c,kd,r)}
// title: the wolf peeks from the empty doorway
function s0(t){setCam(0,-330,mix(1.0,1.05,ss(t,0,4)));room(t,'party',3,()=>{x.save();x.translate(0,14);shadow(110);x.restore();blocks(-10,30);car({X:mix(-330,-230,ss(t,.6,1.7)),Y:44,k:.62,roll:t*6*(1-ss(t,1.5,1.8)),t});burst(t,1.5,0,-250)});
 const k=bk((t-.3)/.6),o=1-ss(t,3,3.5);if(t>.3){x.save();x.globalAlpha=o;x.translate(W/2,330+Math.sin(t*1.6)*5);x.scale(k*1.08,k*1.08);x.drawImage(IM.bg_title,-800,-260);x.restore()}}
const MX=-150,WX=400;
const mom3=(t,o)=>mom(t,{x:-900,y:-6,k:KM,...o});
function s1(t){const a=S('s1a'),b=S('s1b'),c=S('s1c'),d=S('s1d'),f=S('s1e'),fe=E('s1e');
 const cC=t>=c-.3&&t<d-.25,cD=t>=d-.25&&t<f-.22;
 if(t<b-.22)setCam(mix(-250,110,ss(t,T.s1+1,a-.4)),-350,mix(1.02,1.14,ss(t,T.s1+1,a)));else if(t<c-.3)setCam(-60,-330,mix(1.3,1.36,ss(t,b,c)));else if(cC)setCam(mix(270,262,ss(t,c,d)),mix(-400,-408,ss(t,c,d)),mix(1.3,1.42,ss(t,c,E('s1c'))));else if(cD)setCam(mix(-140,-135,ss(t,d,f)),-300,mix(1.62,1.74,ss(t,d,f)));else setCam(mix(170,180,ss(t,f,fe)),-370,mix(1.2,1.26,ss(t,f,fe)));
 room(t,'party',cC||cD?4:1.5,()=>{
  if(!cC&&!cD)mom3(t,{flip:1,head:Math.sin(t*2.2)*2,m:{o:Math.max(0,Math.sin(t*7))*.25*win(t,T.s1,a,.3),s:1}});
  const w=go(t,T.s1+1.5,a-.35,1050,WX,2,1),side=c+dW('s1c',2),sec=c+dW('s1c',11),no=c+dW('s1c',20),gl=win(t,side-.05,sec-.05,.18),lean=ss(t,c-.1,c+.4)*(1-ss(t,d-.1,d)),fl=ss(t,f-.12,f+.12);
  const look=t<a-.3?.0:t<c-.3?1:t<d?mix(1,0,gl):t<f-.1?1:mix(1,.0,win(t,f+.75,fe+.2,.15));
  if(!cD)wf(t,{x:w.x,y:-6,hop:w.hop*.8+(t>a&&t<b?Math.abs(Math.sin((t-a)*TAU*1.1))*7*(1-ss(t,E('s1a')-.3,E('s1a'))):0),walk:w.walk,walkAmt:w.walkAmt,look:t<a-.3&&t>T.s1+2.4&&t<T.s1+3.4?1:look,browup:Math.max(win(t,a,a+.9,.2),win(t,no,no+1.2,.2)),lean:-lean*2.2,tail:lean*.05*Math.sin(t*7),
   head:act(t,'wolf',5).head*.8-lean*1.5+(fl?Math.sin((t-f)*15)*3.2*(1-ss(t,f+.9,fe)):0),worry:fl,sweat:fl?((t-f)*.75)%1:0,e:eyes(t,5,1,0,{happy:t>a+dW('s1a',3)&&t<a+dW('s1a',7)||fl&&t<f+.8?1:0}),m:M('wolf',t,fl?.35:1,t>=b-.1&&t<c-.2?.3:0)});
  // Mita plays with the car, then looks up
  const pl=1-ss(t,a-.5,a-.1),un=ss(t,c+2.2,d-.2),q=t>=c-.3;
  car({X:-350+Math.sin((t-T.s1)*2.2)*62*pl,Y:62,k:.62,roll:Math.sin((t-T.s1)*2.2)*5,t});x.save();x.translate(125,36);shadow(74);x.restore();blocks(128,50);
  kid(t,{x:MX,y:26,sit:1,turn:mix(mix(0,.3,Math.sin(t*1.1)*.5+.5),1,ss(t,a-.5,a-.1)),hop:pl*Math.abs(Math.sin(t*TAU*.85))*7+win(t,b,b+.9,.15)*Math.abs(Math.sin((t-b)*TAU*1.5))*8,head:(pl?Math.sin(t*4)*4*pl:0)+act(t,'mita',1).head+un*4,hdy:pl*3,ear:mix(.6,-.5,un),brow:-.95*un,blush:.18*(1-un)+.06,
   e:pl>.5&&t<a-1.2?{o:1,happy:1}:eyes(t,1,1,-.35*un,{wide:(1-un)*ss(t,a-.4,a)*.4+(t>d&&t<d+.6?.4:0)}),m:M('mita',t,mix(1,-.5,un),pl>.5?.2:0)});
  if(t>b&&t<c)pop('?',t,b+.1,40,-560,1,'#ffd05c',1.6,.15);
  if(cC){speech(80,-600,(t>side?bk((t-side)/.4)*(1-ss(t,sec-.35,sec-.1)):0)*1.05,1,'#b7bcd6',()=>{x.save();x.translate(0,-6);bobk(t);door(.98);x.restore()});speech(80,-600,(t>sec?bk((t-sec)/.4):0)*1.05,1,'#f0b04c',()=>{x.save();x.translate(0,-16);bobk(t,4);lock(1.05);x.restore()})}
  if(cD)thought(130,-430,96,bk((t-d-.25)/.4),()=>{x.save();x.translate(0,10);bobk(t);mark('?',1.05,'#8fd0f0');x.restore()},[-.8,.5]);
 })}
function s2(t){const st=T.cut2,a=S('s2a'),e=E('s2a'),br=a+dW('s2a',9),lv=T.leave;
 if(t<br-.12)setCam(mix(20,-60,ss(t,st,a)),mix(-350,-370,ss(t,st,a)),mix(1.2,1.46,ss(t,st+.3,a+.3)));else setCam(mix(60,-330,ss(t,lv,lv+1.5)),-350,mix(1.26,1.16,ss(t,lv-.3,lv+1.2)));
 room(t,'party',2,()=>{const run=t>lv,w=go(t,lv+.12,lv+1.75,-150,-540,2.9,0),bv=ss(t,br-.15,br+.15),wow=ss(t,br+.1,br+.4),think=1-ss(t,a-.35,a);
  if(t>br-.12)mom3(t,{flip:0,m:{o:0,s:1}});
  x.save();x.translate(125,36);shadow(74);x.restore();
  wf(t,{x:440,y:-10,look:1,worry:wow*.9,lean:wow*2.5,hop:win(t,br+.12,br+.5,.12)*16,head:act(t,'wolf',5).head+wow*2,m:{o:wow>.3?.5*(1-ss(t,br+1.2,br+1.7)):0,r:1,s:mix(1,.1,wow)},browup:.3});
  blocks(128,50);car({X:-420,Y:72,k:.62,t});
  kid(t,{...(run?w:{x:-150}),y:18,flip:run?1:0,turn:run?1:mix(mix(1,.25,ss(t,st+.3,st+.8)),1,bv),hop:(run?w.hop:0)+win(t,br-.05,br+.4,.12)*14,head:act(t,'mita',1).head*(1+think)+mix(5,-2,bv)*(1-0)+think*Math.sin(t*2.4)*2,ear:mix(-.55,.8,bv),brow:mix(-.95,.42,bv),blush:.1+bv*.1,lean:bv*-1+(run?4:0),
   e:eyes(t,1,mix(.9,1,bv),-.4*(1-bv),{wide:bv*.3}),m:M('mita',t,mix(-.5,.6,bv))});
  thought(-440,-600,150,(t>st+.7?bk((t-st-.7)/.45):0)*(1-ss(t,br-.45,br-.2)),()=>{const m=ss(t,st+1.95,st+2.15);if(m<.5){x.save();x.translate(0,-6);x.scale(1-m*2,1-m*2);bobk(t);lock(1.05);x.restore()}else{x.save();x.translate(6,72);const k=(m*2-1)*.86;x.scale(k,k);x.rotate(Math.sin(t*3)*.05);mamaHead({});x.restore()}},[.85,.5]);
  if(t>br)pop('!',t,br+.14,205,-650,1.3,'#ff8a7c',1.2,-.2);burst(t,br,-150,-600)})}
function s3(t){const st=T.cut3,a=S('s3a'),b=S('s3b'),c=S('s3c'),e=E('s3c'),end=T.cut4,MXX=-255,MM=-705;
 const wk=a+dW('s3a',2),sec=a+dW('s3a',14),odd=b+dW('s3b',7),lk=b+dW('s3b',18),al=b+dW('s3b',25),un=c+dW('s3c',0),nono=c+dW('s3c',8),go2=c+dW('s3c',13),hug=c+dW('s3c',17);
 if(t<b-.3)setCam(mix(-430,-440,ss(t,st,a)),mix(-355,-385,ss(t,st,a)),mix(1.1,1.24,ss(t,st+.4,a+.4))+.03*ss(t,a,b));else if(t<c-.2)setCam(-485,-400,mix(1.12,1.16,ss(t,b-.3,c)));else setCam(-485,-400,mix(1.16,1.2,ss(t,c,e))+.08*ss(t,e+.1,e+1));
 room(t,'party',2.5,()=>{const w=go(t,st,a-.5,300,MXX,2.7),rel=ss(t,b+.3,b+1.4),good=ss(t,hug,e),bye=ss(t,e+.05,e+.35),nod=win(t,nono+.9,nono+1.9,.2)+win(t,hug+.3,hug+1.6,.2);
  mom3(t,{x:MM,head:act(t,'mama',4).head*.7+(t>wk&&t<b?2.2:0)+win(t,b,b+1.3,.2)*Math.sin((t-b)*7)*2+win(t,nono,nono+1.2,.2)*Math.sin((t-nono)*9)*2.6,lean:win(t,a-.3,b-.1,.4)*1.6,m:M('mama',t,t>a+.8&&t<b-.1?.15:.9),e:momEyes(t,{happy:t>st+1&&t<a-.3||t>b+.15&&t<b+1.35||bye>.3?1:0})});
  kid(t,{...w,y:16,flip:1,turn:1,hop:w.hop+bye*Math.abs(Math.sin((t-e)*TAU*1.1))*10,head:act(t,'mita',1).head-3+Math.sin(nod*(t-nono)*9)*3*nod,ear:mix(mix(.1,-.7,ss(t,a-.4,a+.2)),.7,Math.max(rel*.7,good)),brow:mix(-.95,mix(-.35,.0,good),rel),blush:.12+good*.08,e:eyes(t,1,mix(.92,1,rel),-.45*(1-rel),{wide:rel*.2,happy:bye>.3?1:0}),m:M('mita',t,mix(-.45,mix(.3,1,good),rel),bye*.5)});
  // what happened, told in pictures
  const A=(t0,t1)=>t>t0?bk((t-t0)/.45)*(1-ss(t,t1-.3,t1)):0;
  thought(30,-560,165,A(wk,sec-.05),()=>{x.save();x.beginPath();x.arc(0,0,158,0,TAU);x.clip();x.save();x.translate(70,20);door(1.25);x.restore();x.save();x.translate(-32,66);x.scale(.62,.62);const N=RIG.wf.neck;x.translate(-N[0],-N[1]);wolfHead({e:{o:1},look:0,m:{o:0,s:1}});x.restore();x.restore()},[-.85,.45]);
  speech(20,-560,A(sec,b+.3)*1.3,-1,'#f0b04c',()=>{x.save();x.translate(0,-16);bobk(t,4);lock(1.05);x.restore()});
  speech(20,-590,A(odd,lk-.05)*1.25,-1,'#8fd0f0',()=>{x.save();bobk(t);mark('?',1.05,'#8fd0f0');x.restore()});
  speech(20,-590,A(lk,al-.05)*1.25,-1,'#f0b04c',()=>{x.save();x.translate(0,-16);bobk(t,4);lock(1.05);x.restore()});
  speech(20,-590,A(al,c-.05)*1.25,-1,'#f0685f',()=>{x.save();x.translate(-44,-16);lock(.85);x.restore();x.save();x.translate(54,-6);const k=1+.12*Math.sin(t*9);x.scale(k,k);mark('!',1.05,'#ff8a7c');x.restore()});
  speech(20,-590,A(un+.1,nono-.05)*1.25,-1,'#8fd0f0',()=>{x.save();bobk(t);mark('?',1.05,'#8fd0f0');x.restore()});
  speech(20,-590,A(nono,go2-.05)*1.25,-1,'#f0685f',()=>{x.save();x.translate(0,-8);cross(1.1,(t-nono-.15)/.5);x.restore()});
  speech(20,-590,A(go2,end+9)*1.25,-1,'#f7a3ad',()=>{x.save();x.translate(-34,44);x.scale(.56,.56);x.rotate(Math.sin(t*3)*.05);mamaHead({});x.restore();const s=(t>hug?bk((t-hug)/.4):0)*(1+.09*Math.sin(t*5));x.save();x.translate(72,-8);x.scale(s,s);heart(27,'#f58c9c');x.restore()});
  hearts(t,e,-470,-560,7)})}
function s4(t){const st=T.cut4,a=S('s4a'),b=S('s4b'),c=S('s4c'),d=S('s4d'),e=E('s4d');setCam(mix(20,0,ss(t,st,a)),mix(-345,-380,ss(t,st,a)),mix(1.14,1.34,ss(t,st,a))+.05*ss(t,a,e)-.10*ss(t,e,TL.total));
 room(t,'party',4,()=>{const A=(t0,t1)=>t>t0?bk((t-t0)/.45)*(1-ss(t,t1-.3,t1)):0,n1=a+dW('s4a',4),n2=a+dW('s4a',11),lv=b+dW('s4b',5),m1=c+dW('s4c',4),m2=c+dW('s4c',9),lo=d+dW('s4d',1),op=d+dW('s4d',9),bv=win(t,b-.15,E('s4b')+.35,.2),wor=win(t,n1,b-.2,.3),bye=ss(t,e+.05,e+.4);
  speech(-440,-530,A(n1,b+.05)*1.2,1,'#8fd0f0',()=>{x.save();bobk(t);mark('?',1.05,'#8fd0f0');x.restore()});
  speech(440,-530,A(n2,b+.05)*1.2,-1,'#f0b04c',()=>{x.save();x.translate(0,-16);bobk(t,4);lock(1.05);x.restore()});
  speech(-440,-530,A(b,c)*1.2,1,'#f0685f',()=>{x.save();x.translate(0,-8);cross(1.1,(t-b-.12)/.45);x.restore()});
  speech(440,-530,A(lv,c)*1.2,-1,'#64b877',()=>{x.save();x.translate(-8+Math.sin(t*7)*7,-8);x.lineCap='round';x.lineJoin='round';for(const[cc,w]of[[kc,28],['#7ccb8d',18]]){x.strokeStyle=cc;x.lineWidth=w;x.beginPath();x.moveTo(-52,0);x.lineTo(56,0);x.moveTo(22,-34);x.lineTo(57,0);x.lineTo(22,34);x.stroke()}x.restore()});
  speech(-440,-530,A(m1,d+.05)*1.25,1,'#f7a3ad',()=>{x.save();x.translate(4,46);x.scale(.58,.58);x.rotate(Math.sin(t*3)*.05);mamaHead({});x.restore()});
  speech(440,-530,A(m2,d+.05)*1.25,-1,'#f7a3ad',()=>{const s=1+.09*Math.sin(t*5);x.save();x.translate(0,-6);x.scale(s,s);heart(44,'#f58c9c');x.restore()});
  speech(-440,-530,A(lo,TL.total+9)*1.2,1,'#f0b04c',()=>{const o=ss(t,op,op+.35);x.save();x.translate(0,-14);bobk(t,3);lock(1.05,o,o>.5?['#ffc9cf','#f58c9c']:undefined);x.restore()});burst(t,op+.1,-440,-560,6);
  speech(440,-530,A(op+.35,TL.total+9)*1.2,-1,'#f7a3ad',()=>{const s=1+.09*Math.sin(t*5);x.save();x.translate(0,-6);x.scale(s,s);heart(44,'#f58c9c');x.restore()});
  kid(t,{x:0,y:16,turn:0,hop:bye*Math.abs(Math.sin((t-e)*TAU*.9))*13+win(t,b-.05,b+.4,.12)*10+win(t,lv,lv+.45,.12)*10,head:act(t,'mita',1).head+wor*3+win(t,b+.05,lv-.1,.12)*Math.sin((t-b)*13)*4.5+bye*Math.sin(t*4)*3,ear:mix(.6,-.25,wor),brow:-.6*wor+.35*bv,blush:.18,
   e:eyes(t,1,1,-.2*wor,{wide:.2,happy:(t>st+.2&&t<a-.35)||win(t,E('s4c')-.02,d-.02,.05)>.5||t>e+.12?1:0}),m:M('mita',t,mix(1,.2,wor),Math.max(bye*.7,t<a-.2?.35:0))});
  for(const q of[-1,1])hearts(t,e+.1+(q+1)*.1,q*250,-300,6)})}
const SH=[[0,s0],[T.s1,s1],[T.cut2,s2],[T.cut3,s3],[T.cut4,s4]];
const XF={1:.6,2:.5,3:.6,4:.9};let o1;
function render(t){t=Math.min(t,TL.total-.001);let i=SH.length-1;while(i&&t<SH[i][0])i--;x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.fillStyle='#fdf8ec';x.fillRect(0,0,W,H);
 SH[i][1](t);const f=XF[i];
 if(i&&t<SH[i][0]+f){const k=ss(t,SH[i][0],SH[i][0]+f);if(!o1)o1=mkc(W,H);x=o1.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);SH[i-1][1](t);x=cv.getContext('2d');x.save();x.globalAlpha=1-k;x.drawImage(o1,0,0);x.restore();const g=Math.sin(k*Math.PI)*(i==3?.2:.5);x.fillStyle=`rgba(255,249,234,${g})`;x.fillRect(0,0,W,H)}
 x.save();x.globalCompositeOperation='multiply';x.drawImage(GRAIN,0,0);x.restore();
 const fa=Math.max(1-ss(t,0,.6),ss(t,TL.total-1.1,TL.total-.1));if(fa>0){x.fillStyle=`rgba(255,250,238,${fa})`;x.fillRect(0,0,W,H)}}
