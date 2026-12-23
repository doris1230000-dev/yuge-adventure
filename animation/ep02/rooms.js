// interiors, painted once in the same watercolour wash. world (0,0) = image (1400,1050), floor line of the wall at y=-190
const RW=2800,RH=1500;
function dense(p,st=26){const q=[];p.forEach((a,i)=>{const b=p[(i+1)%p.length],d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(d/st));for(let k=0;k<n;k++)q.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])});return q}
function rrp(X,Y,w,h,r){const p=[];for(const[cx,cy,a]of[[X+w-r,Y+r,-TAU/4],[X+w-r,Y+h-r,0],[X+r,Y+h-r,TAU/4],[X+r,Y+r,TAU/2]])for(let i=0;i<=5;i++){const q=a+i/5*TAU/4;p.push([cx+Math.cos(q)*r,cy+Math.sin(q)*r])}return dense(p)}
const wb=(g,p,c,o={})=>wash(g,p,c,{n:5,a:.16,j:.10,edge:.55,ec:o.ec||'#8a6245',ew:3.4,base:.95,...o});
function boards(g,y0,c){wb(g,dense([[-20,y0],[RW+20,y0],[RW+20,RH+20],[-20,RH+20]],60),c[0],{cols:c,edge:0});g.save();g.strokeStyle=c[3];g.lineWidth=2.6;g.globalAlpha=.45;for(let r=0,y=y0;y<RH;r++){const h=34+r*13;g.beginPath();g.moveTo(0,y+h);for(let X=0;X<=RW;X+=80)g.lineTo(X,y+h+(R()-.5)*3);g.stroke();for(let X=(r%2)*190+R()*60;X<RW;X+=330+R()*80){g.beginPath();g.moveTo(X,y);g.lineTo(X-8,y+h);g.stroke()}y+=h}g.restore();mottle(g,RW,RH,[c[1],c[2],'#fff3d6'],220,40,150,.22,y0+20)}
function win_(g,X,Y,w,h,cur){ // window with sky and curtains
 wb(g,rrp(X-14,Y-14,w+28,h+28,16),'#fffaf0',{ec:'#a98360'});g.save();g.beginPath();g.rect(X,Y,w,h);g.clip();const l=g.createLinearGradient(0,Y,0,Y+h);l.addColorStop(0,'#b7def2');l.addColorStop(1,'#f2f4df');g.fillStyle=l;g.fillRect(X,Y,w,h);for(const q of[[.3,.3,60],[.42,.26,46],[.75,.45,56],[.66,.5,40]])wash(g,blob(X+w*q[0],Y+h*q[1],q[2],q[2]*.5),'#ffffff',{base:.7,edge:0});wash(g,blob(X+w*.2,Y+h*1.02,w*.4,h*.28),'#a4cf92',{cols:['#b9dc9c','#92c284'],edge:0});wash(g,blob(X+w*.85,Y+h*1.05,w*.42,h*.36),'#94c689',{cols:['#a9d497','#82b87c'],edge:0});g.restore();
 g.save();g.strokeStyle='#fffaf0';g.lineWidth=12;g.beginPath();g.moveTo(X+w/2,Y);g.lineTo(X+w/2,Y+h);g.moveTo(X,Y+h*.45);g.lineTo(X+w,Y+h*.45);g.stroke();g.strokeStyle='#b8946f';g.lineWidth=2;g.globalAlpha=.6;for(const d of[-6,6]){g.beginPath();g.moveTo(X+w/2+d,Y);g.lineTo(X+w/2+d,Y+h);g.moveTo(X,Y+h*.45+d);g.lineTo(X+w,Y+h*.45+d);g.stroke()}g.restore();
 wb(g,rrp(X-34,Y+h+8,w+68,22,8),'#fff6e6',{ec:'#a98360'});
 for(const s of[-1,1]){const x0=s<0?X-56:X+w+56,p=[[x0,Y-46],[x0-s*w*.36,Y-46],[x0-s*w*.30,Y+h*.35],[x0-s*w*.10,Y+h*.62],[x0-s*w*.16,Y+h+58],[x0+s*8,Y+h+58]];wb(g,dense(p),cur[0],{cols:cur,ec:cur[3],n:6});g.save();g.strokeStyle=cur[3];g.globalAlpha=.4;g.lineWidth=2.6;for(const f of[.3,.55,.8]){g.beginPath();g.moveTo(x0-s*w*.36*f,Y-40);g.quadraticCurveTo(x0-s*w*.28*f,Y+h*.4,x0-s*w*.10*f,Y+h*.62);g.lineTo(x0-s*w*.14*f,Y+h+50);g.stroke()}g.restore();wb(g,rrp(x0-s*w*.05-26,Y+h*.6,52,16,8),'#ffe3a1',{ec:cur[3]})}
 wb(g,rrp(X-86,Y-62,w+172,14,7),'#c99a6c',{ec:'#7f5838'});for(const q of[X-92,X+w+92])wb(g,blob(q,Y-55,13,13),'#e2b98a')}
function frame(g,X,Y,w,h,c,f){wb(g,rrp(X,Y,w,h,10),c,{ec:'#7f5838'});wb(g,rrp(X+12,Y+12,w-24,h-24,6),'#fffaf0',{ec:'#b8946f',edge:.4});g.save();g.translate(X+w/2,Y+h/2);f(g);g.restore()}
const pawp=(g,s,c)=>{for(const[a,b,r,q]of[[0,8,20,16],[-22,-10,8,10],[-8,-22,8,10],[8,-22,8,10],[22,-10,8,10]])wash(g,blob(a*s,b*s,r*s,q*s),c,{base:.9,edge:.2,n:3})};
function plant(g,X,Y,s,pot){g.save();g.translate(X,Y);g.scale(s,s);for(let i=0;i<13;i++){const a=(i-6)*.21,l=170+R()*70;g.save();g.rotate(a);const p=[[0,-60],[-20,-l*.55],[-13,-l*.88],[0,-l-26],[13,-l*.88],[20,-l*.55]];wb(g,dense(p,18),['#7fb56f','#94c67f','#6aa564'][i%3],{ec:'#4d7a48',n:4});g.restore()}wb(g,dense([[-56,-92],[56,-92],[42,0],[-42,0]]),pot,{ec:'#8a5a42'});wb(g,rrp(-62,-108,124,24,8),pot,{ec:'#8a5a42'});g.restore()}
const oval=(X,Y,w,h)=>Array.from({length:90},(_,i)=>{const a=i/90*TAU,q=1+Math.sin(a*7+1)*.004+(R()-.5)*.006;return[X+Math.cos(a)*w*q,Y+Math.sin(a)*h*q]});
function rug(g,X,Y,w,h,c){wash(g,oval(X,Y,w,h),c[0],{cols:c.slice(0,3),n:6,a:.16,j:.06,edge:.5,ec:c[3],ew:4});wash(g,oval(X,Y,w*.82,h*.8),c[1],{base:.75,n:4,a:.12,j:.05,edge:.35,ec:c[3]});g.save();g.strokeStyle='#fffaf0';g.globalAlpha=.8;g.lineWidth=5;g.setLineDash([22,16]);g.beginPath();g.ellipse(X,Y,w*.91,h*.9,0,0,TAU);g.stroke();g.restore()}
function wall(g,y1,c,dot){wb(g,dense([[-20,-20],[RW+20,-20],[RW+20,y1],[-20,y1]],60),c[0],{cols:c,edge:0});mottle(g,RW,y1,[c[1],c[2],'#ffffff'],160,80,240,.20);g.save();for(let r=0,Y=40;Y<y1-150;Y+=92,r++)for(let X=(r%2)*62+20;X<RW;X+=124){g.save();g.translate(X+(R()-.5)*5,Y);g.globalAlpha=.34;dot(g);g.restore()}g.restore()}
function skirting(g,y1){wb(g,dense([[-20,y1-34],[RW+20,y1-34],[RW+20,y1+4],[-20,y1+4]],50),'#fff7ea',{ec:'#a98360'})}
function buildRooms(){seedv=777;let k,g;const fl=1050-190;
 // ---- living room
 k=mkc(RW,RH);g=k.getContext('2d');wall(g,fl,['#fbe9cf','#f8dfc0','#fdf1dd','#e8c79c'],g=>{g.fillStyle='#f0bf95';for(let i=0;i<4;i++){g.rotate(TAU/4);g.beginPath();g.ellipse(0,-7,4,7,0,0,TAU);g.fill()}});skirting(g,fl);boards(g,fl,['#dcb58a','#e6c49b','#cfa377','#9a6d45']);
 win_(g,560,230,330,320,['#f6b8ad','#f9cbbf','#f2a79c','#b9655c']);
 frame(g,1220,190,170,150,'#c99a6c',g=>pawp(g,1.6,'#f2a5a0'));frame(g,1430,150,140,180,'#e2b98a',g=>{wash(g,blob(0,24,40,20),'#94c67f',{edge:.2});g.strokeStyle='#6f9b52';g.lineWidth=5;g.beginPath();g.moveTo(0,30);g.lineTo(0,-10);g.stroke();for(let i=0;i<6;i++){g.save();g.translate(0,-22);g.rotate(i*TAU/6);wash(g,blob(0,-18,9,14),'#f7b34c',{edge:.3,n:3});g.restore()}wash(g,blob(0,-22,9,9),'#b8703a',{n:3})});frame(g,1610,210,150,130,'#c99a6c',g=>{const p=[];for(let i=0;i<40;i++){const a=i/40*TAU;p.push([Math.pow(Math.sin(a),3)*36,-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*2.2])}wash(g,p,'#ee8f97',{edge:.4,j:.06})});
 rug(g,1400,1150,860,150,['#cfe3dc','#e4f0ea','#bcd6cd','#7fa79b']);
 // lamp
 wb(g,rrp(2090,420,12,560,6),'#a9805c');wb(g,blob(2096,985,70,16),'#b98d66');wb(g,dense([[2020,440],[2172,440],[2140,300],[2052,300]]),'#ffe6a8',{cols:['#fff0c4','#ffdf95'],ec:'#b98a4a'});const lg_=g.createRadialGradient(2096,420,20,2096,420,330);lg_.addColorStop(0,'rgba(255,238,180,.65)');lg_.addColorStop(1,'rgba(255,238,180,0)');g.fillStyle=lg_;g.fillRect(1700,60,800,720);
 plant(g,470,985,1.15,'#e79a7c');
 // small side shelf, far right
 wb(g,rrp(2300,600,330,390,14),'#e2b98a',{ec:'#7f5838'});for(const Y of[620,745,870])wb(g,rrp(2318,Y,294,106,6),'#c79a6b',{ec:'#7f5838',edge:.35});
 for(const[Y,x0]of[[726,2330],[851,2420]]){let X=x0;for(const c of['#8fc3e3','#f4a99f','#ffd98a','#a7d3a0','#cdb4e6','#f2b57f']){const w=20+R()*14,h=66+R()*22;wb(g,rrp(X,Y-h,w,h,3),c,{ec:'#6d4a30'});X+=w+3}}wb(g,blob(2560,700,30,27),'#ffd98a');
 // sofa: seat top y=-175 -> 875 px
 const sf=['#a9cfc0','#b9dacc','#98c2b2','#5c8577'],o={cols:sf,ec:'#5c8577',n:6,edge:.7,ew:4};g.save();g.globalAlpha=.25;g.fillStyle='#7a5a3a';g.beginPath();g.ellipse(1400,1032,760,34,0,0,TAU);g.fill();g.restore();
 for(const X of[790,1960])wb(g,rrp(X,985,46,52,8),'#a9805c');
 wb(g,rrp(720,470,1360,440,90),sf[0],o);wb(g,rrp(850,520,545,360,60),sf[1],{...o,edge:.45});wb(g,rrp(1405,520,545,360,60),sf[1],{...o,edge:.45});for(const X of[1120,1680])wb(g,blob(X,690,11,11),sf[2],o);
 wb(g,rrp(800,840,1200,165,34),sf[0],o);wb(g,rrp(812,838,585,92,36),sf[1],o);wb(g,rrp(1403,838,585,92,36),sf[1],o);
 for(const X of[652,1990])wb(g,rrp(X,660,158,350,70),sf[1],o);
 {g.save();g.translate(900,770);g.rotate(-.16);wb(g,rrp(-88,-80,176,160,34),'#ffd98f',{cols:['#ffe6ae','#fbcf7c'],ec:'#b98a3a'});pawp(g,1.5,'#fff6dd');g.restore();g.save();g.translate(1905,775);g.rotate(.14);wb(g,rrp(-82,-76,164,152,34),'#f6b8ad',{cols:['#f9cbbf','#f2a79c'],ec:'#b9655c'});g.restore()}
 LAY.living=k;
 // ---- Mita's bedroom
 k=mkc(RW,RH);g=k.getContext('2d');wall(g,fl,['#d9ecf3','#cbe3ee','#e8f4f6','#9cc4d8'],g=>{g.fillStyle='#ffffff';g.beginPath();for(let i=0;i<10;i++){const a=i*TAU/10,q=i%2?5:11;g[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q)}g.fill()});skirting(g,fl);boards(g,fl,['#e8c79f','#f0d5b0','#dbb488','#a97b50']);
 win_(g,1250,190,320,310,['#ffe2a3','#ffedc4','#fbd388','#c9974a']);
 // toy shelf, left
 {const X=470,Y=440,w=470,h=560;wb(g,rrp(X,Y,w,h,18),'#fff3df',{ec:'#a98360'});for(let r=0;r<3;r++)wb(g,rrp(X+20,Y+24+r*176,w-40,156,8),'#f3dcbb',{ec:'#a98360',edge:.4});LAY.shelf=[X,Y]}
 // bed, right
 {const X=1850;g.save();g.globalAlpha=.22;g.fillStyle='#7a5a3a';g.beginPath();g.ellipse(X+420,1010,500,30,0,0,TAU);g.fill();g.restore();wb(g,rrp(X+700,480,70,520,30),'#e2b98a',{ec:'#7f5838'});wb(g,rrp(X-10,690,60,320,26),'#e2b98a',{ec:'#7f5838'});wb(g,rrp(X+20,800,720,170,20),'#fff7ea',{ec:'#a98360'});wb(g,rrp(X+470,690,230,140,54),'#fffaf0',{ec:'#a98360'});
  wb(g,dense([[X+24,830],[X+60,770],[X+300,752],[X+500,770],[X+530,840],[X+528,960],[X+24,964]]),'#8fbfe6',{cols:['#a4cdee','#7fb2de','#b5d8f2'],ec:'#4d79a6',n:7});for(let i=0;i<9;i++){g.save();g.translate(X+80+(i%5)*98,820+Math.floor(i/5)*72+(i%2)*14);pawp(g,.62,'#fffaf0');g.restore()}wb(g,rrp(X+470,762,70,204,26),'#fffaf0',{ec:'#8aa9c4'})}
 frame(g,2120,240,190,150,'#e2b98a',g=>{wash(g,blob(0,30,70,14),'#a4cf92',{edge:0});for(const[a,c]of[[-30,'#f4a99f'],[0,'#ffd98a'],[30,'#cdb4e6']]){g.strokeStyle='#6f9b52';g.lineWidth=4;g.beginPath();g.moveTo(a,30);g.lineTo(a,0);g.stroke();for(let i=0;i<5;i++){g.save();g.translate(a,-8);g.rotate(i*TAU/5);wash(g,blob(0,-10,6,9),c,{n:3,edge:.2});g.restore()}}});
 rug(g,1400,1160,800,150,['#f9d5d3','#fdeae6','#f4c2c0','#cf8e8c']);LAY.bed=k;
}
