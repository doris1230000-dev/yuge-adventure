// watercolour park, painted once per layer
let LAY={},GRAIN,seedv=1;const R=()=>{seedv=(seedv*16807)%2147483647;return seedv/2147483647};
function soft(k,b){const q=mkc(k.width,k.height),h=q.getContext('2d');h.filter=`blur(${b}px)`;h.drawImage(k,0,0);return q}
function mkc(w,h){const k=document.createElement('canvas');k.width=w;k.height=h;return k}
function jag(p,a,n){ // recursive edge jitter -> watercolour outline
 for(let k=0;k<n;k++){const q=[];for(let i=0;i<p.length;i++){const u=p[i],v=p[(i+1)%p.length],d=Math.hypot(v[0]-u[0],v[1]-u[1]);q.push(u,[(u[0]+v[0])/2+(R()-.5)*d*a,(u[1]+v[1])/2+(R()-.5)*d*a])}p=q}return p}
function pathp(g,p){g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath()}
function wash(g,p,col,o={}){const n=o.n||7,a=o.a||.17;g.save();if(o.base!==0){g.globalAlpha=o.base??.85;pathp(g,jag(p,.10,2));g.fillStyle=col;g.fill()}
 for(let i=0;i<n;i++){g.globalAlpha=a;pathp(g,jag(p,o.j||.34,3));g.fillStyle=o.cols?o.cols[Math.floor(R()*o.cols.length)]:col;g.fill()}
 if(o.edge!==0){g.globalAlpha=o.edge??.22;g.strokeStyle=o.ec||col;g.lineWidth=o.ew||3;g.globalCompositeOperation='multiply';pathp(g,jag(p,.10,2));g.stroke()}g.restore()}
const blob=(cx,cy,rx,ry,n=30)=>Array.from({length:n},(_,i)=>{const a=i/n*TAU,q=1+(R()-.5)*.09;return[cx+Math.cos(a)*rx*q,cy+Math.sin(a)*ry*q]});
function mottle(g,w,h,cols,n,r0,r1,a,y0=0,y1=h){g.save();g.globalCompositeOperation='source-atop';for(let i=0;i<n;i++){const r=mix(r0,r1,R()),X=R()*w,Y=mix(y0,y1,R()),c=cols[Math.floor(R()*cols.length)];const q=g.createRadialGradient(X,Y,0,X,Y,r);q.addColorStop(0,c);q.addColorStop(.7,c);q.addColorStop(1,'rgba(255,255,255,0)');g.globalAlpha=a*R();g.fillStyle=q;g.save();g.translate(X,Y);g.scale(1,.45+R()*.5);g.translate(-X,-Y);g.beginPath();g.arc(X,Y,r,0,TAU);g.fill();g.restore()}g.restore()}
function tree(g,X,Y,s,cols,tr='#a9805c'){wash(g,[[X-13*s,Y],[X-8*s,Y-90*s],[X-26*s,Y-135*s],[X-3*s,Y-112*s],[X+20*s,Y-140*s],[X+8*s,Y-90*s],[X+15*s,Y]],tr,{n:4,ec:'#6d4a30',edge:.5});
 const C=[[0,-190,86,70],[-62,-150,58,48],[62,-152,60,50],[-30,-228,54,46],[36,-226,52,44],[0,-150,70,42]];for(const c of C)wash(g,blob(X+c[0]*s,Y+c[1]*s,c[2]*s,c[3]*s),cols[1],{cols,n:8,a:.22,j:.4,ec:'#57824a',edge:.10});
 g.save();for(let i=0;i<46*s+14;i++){const a=R()*TAU,r=Math.sqrt(R());g.globalAlpha=.35;g.fillStyle=R()<.5?cols[2]:cols[0];g.beginPath();g.ellipse(X+Math.cos(a)*r*104*s,Y-185*s+Math.sin(a)*r*78*s,7*s,4*s,R()*3,0,TAU);g.fill()}g.restore()}
function tuft(g,X,Y,s,c){g.save();g.strokeStyle=c;g.lineCap='round';for(let i=0;i<6;i++){g.lineWidth=(2.6-i*.2)*s;g.globalAlpha=.7;const a=(i-2.5)*.2+(R()-.5)*.15,l=(20+R()*16)*s;g.beginPath();g.moveTo(X+(i-2.5)*3*s,Y);g.quadraticCurveTo(X+(i-2.5)*3*s,Y-l*.6,X+Math.sin(a)*l*1.3+(i-2.5)*3*s,Y-l);g.stroke()}g.restore()}
function flower(g,X,Y,s,c,cc='#f6c445'){g.save();g.translate(X,Y);g.strokeStyle='#6f9b52';g.lineWidth=2.4*s;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(3*s,14*s,0,26*s);g.stroke();for(let i=0;i<5;i++){g.save();g.rotate(i*TAU/5+R());g.globalAlpha=.9;g.fillStyle=c;g.beginPath();g.ellipse(0,-7*s,4.6*s,7*s,0,0,TAU);g.fill();g.globalAlpha=.35;g.strokeStyle='#8d5b5b';g.lineWidth=1*s;g.stroke();g.restore()}g.fillStyle=cc;g.beginPath();g.arc(0,0,3.8*s,0,TAU);g.fill();g.restore()}
const LW=4200; // layer width; x=LW/2 is world 0
function buildBG(){seedv=4242;let k,g;const hx=LW/2;
 // sky
 k=mkc(2400,1100);g=k.getContext('2d');let l=g.createLinearGradient(0,0,0,900);l.addColorStop(0,'#a9d6ee');l.addColorStop(.55,'#d8eef2');l.addColorStop(1,'#fdf1d6');g.fillStyle=l;g.fillRect(0,0,2400,1100);mottle(g,2400,1100,['#ffffff','#9fd0ec','#fff0d2','#c4e4f3'],150,60,240,.20);
 for(const[a,b,s]of[[420,210,1.1],[1120,140,.8],[1700,260,1.25],[2220,130,.8]])for(const q of[[0,0,90,38],[-70,14,56,26],[72,12,64,28],[-22,-28,54,34],[34,-24,50,32]])wash(g,blob(a+q[0]*s,b+q[1]*s,q[2]*s,q[3]*s),'#ffffff',{base:.5,n:6,a:.22,j:.4,edge:.10,ec:'#9cc4d8'});
 let sg=g.createRadialGradient(1960,90,10,1960,90,420);sg.addColorStop(0,'rgba(255,240,180,.95)');sg.addColorStop(.18,'rgba(255,236,170,.6)');sg.addColorStop(1,'rgba(255,240,190,0)');g.fillStyle=sg;g.fillRect(1400,0,1000,700);LAY.sky=k;
 // hills
 k=mkc(LW,700);g=k.getContext('2d');const hill=(y,amp,f,ph,c,cs)=>{const p=[[-40,740]];for(let i=0;i<=30;i++)p.push([i/30*(LW+80)-40,y+Math.sin(i/30*f+ph)*amp+Math.sin(i/30*f*2.3+ph)*amp*.35]);p.push([LW+40,740]);wash(g,p,c,{cols:cs,n:6,a:.16,j:.08,ec:c})};
 hill(250,46,9,1,'#c3dcd2',['#b7d5cf','#d2e6d4','#c0dbe0']);hill(340,40,12,3,'#b5d6a8',['#a6cd9c','#c8e2ac','#b2d6b0']);
 for(let i=0;i<34;i++)wash(g,blob(R()*LW,380+R()*26,34+R()*46,30+R()*30),'#93c08b',{cols:['#86b780','#a4cc92','#7fb08a'],n:5,a:.2,ec:'#5d8f61'});LAY.hill=k;
 // mid: trees, slide and swing
 k=mkc(LW,900);g=k.getContext('2d');const G1=['#7db36a','#94c477','#b6d98a','#6aa565'],G2=['#8fc07a','#a9d183','#c9e39a','#7ab274'],PK=['#f4b9c4','#f8ced3','#fbe0df','#eea3b4'];
 [[260,1.25,G1],[560,.95,G2],[1010,1.35,G1],[1330,.9,PK],[1660,1.0,G2],[2700,1.05,G1],[2990,.85,PK],[3290,1.4,G2],[3640,1.0,G1],[3980,1.3,G2]].forEach(q=>tree(g,q[0],610+R()*24,q[1]*1.25,q[2]));
 { // playground, far
  const X=2230,Y=628;const bar=(p,c,w)=>{g.save();g.lineCap='round';g.lineJoin='round';g.strokeStyle='#6d5040';g.lineWidth=w+4;g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke();g.strokeStyle=c;g.lineWidth=w;g.stroke();g.restore()};
  bar([[X-60,Y],[X-60,Y-170]],'#f0b35c',9);bar([[X,Y],[X,Y-170]],'#f0b35c',9);for(let i=1;i<5;i++)bar([[X-58,Y-i*30],[X-2,Y-i*30]],'#f7d08a',6);
  wash(g,[[X-82,Y-168],[X-30,Y-226],[X+22,Y-168]],'#ef8d86',{n:4,ec:'#7a4038',edge:.6});g.save();g.lineCap='round';for(const[w,c]of[[30,'#6d5040'],[25,'#8ec9e6'],[12,'#bfe4f4']]){g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(X+4,Y-128);g.bezierCurveTo(X+80,Y-110,X+90,Y-20,X+180,Y-10);g.stroke()}g.restore();
  const S=X-330;bar([[S-90,Y],[S-60,Y-180],[S-30,Y]],'#f0b35c',9);bar([[S+110,Y],[S+140,Y-180],[S+170,Y]],'#f0b35c',9);bar([[S-60,Y-180],[S+140,Y-180]],'#ef8d86',9);for(const q of[-10,80]){bar([[S+q-16,Y-178],[S+q-16,Y-50]],'#cdb79b',2);bar([[S+q+16,Y-178],[S+q+16,Y-50]],'#cdb79b',2);bar([[S+q-22,Y-48],[S+q+22,Y-48]],'#8ec9e6',7)}}
 for(let i=0;i<46;i++)wash(g,blob(R()*LW,632+R()*24,40+R()*60,24+R()*22),'#8cbd72',{cols:['#7fb268','#a1cc80','#93c47c'],n:5,a:.2,ec:'#5c8a4d'});LAY.mid=k;
 // ground
 k=mkc(LW,900);g=k.getContext('2d');const p=[[-40,940]];for(let i=0;i<=40;i++)p.push([i/40*(LW+80)-40,64+Math.sin(i*.55)*12+Math.sin(i*1.3)*6]);p.push([LW+40,940]);
 wash(g,p,'#a8d17d',{cols:['#b9dc8a','#9cc974','#c7e39a'],n:5,a:.18,j:.05,ec:'#6f9c55'});mottle(g,LW,900,['#c6e497','#93c36c','#dcefac','#86b965','#f0f3bd'],520,40,190,.42,60);
 { // path
  const q=[];for(let i=0;i<=20;i++)q.push([hx-1500+i*150,150+Math.sin(i*.5)*18]);for(let i=20;i>=0;i--)q.push([hx-1500+i*150,206+Math.sin(i*.5+.3)*20]);g.save();g.globalAlpha=.75;wash(g,q,'#eed9ae',{cols:['#f4e4c0','#e4cb9b'],n:5,a:.2,j:.10,ec:'#b99a68'});g.restore()}
 for(let i=0;i<760;i++){const Y=90+Math.pow(R(),.8)*790;tuft(g,R()*LW,Y,.5+Y/900,['#7fae58','#94c069','#6d9e52','#b1d47e'][Math.floor(R()*4)])}
 for(let i=0;i<210;i++){const Y=110+R()*760;flower(g,R()*LW,Y,.45+Y/1000,['#ffffff','#f9c6d0','#fff0a8','#d5c4f0'][Math.floor(R()*4)])}LAY.gnd=k;
 // foreground leaves & grass, soft
 k=mkc(LW,420);g=k.getContext('2d');for(let i=0;i<330;i++)tuft(g,R()*LW,420+R()*20,2.6+R()*1.6,['#6f9f50','#88b862','#5f9148'][Math.floor(R()*3)]);for(let i=0;i<34;i++)flower(g,R()*LW,330+R()*60,2.1+R(),['#ffffff','#f7b9c6','#ffe98f'][Math.floor(R()*3)]);LAY.fg=soft(k,3);
 k=mkc(1100,520);g=k.getContext('2d');for(let i=0;i<120;i++){const a=R(),X=a*1000,Y=Math.pow(R(),1.5)*(300-a*230);g.save();g.translate(X,Y);g.rotate(R()*2);g.globalAlpha=.9;g.fillStyle=['#7db36a','#94c477','#6aa565','#b6d98a'][Math.floor(R()*4)];g.beginPath();g.ellipse(0,0,34,15,0,0,TAU);g.fill();g.restore()}LAY.leaf=soft(k,2.5);
 // paper grain
 k=mkc(W,H);g=k.getContext('2d');const id=g.createImageData(W,H),n=new Float32Array(W*H);for(let i=0;i<n.length;i++)n[i]=R();for(let y=0;y<H;y++)for(let X=0;X<W;X++){const i=y*W+X,v=(n[i]+n[(i+1)%n.length]+n[(i+W)%n.length]+n[(i+W+1)%n.length])/4,z=Math.round(255-11*Math.max(0,.5-v)*4);id.data[i*4]=z;id.data[i*4+1]=z;id.data[i*4+2]=z-2;id.data[i*4+3]=255}g.putImageData(id,0,0);GRAIN=k;
}
function initRun(){for(const k of['sky','hill','mid','gnd','fg','leaf'])LAY[k]=IM['bg_'+k];GRAIN=IM.bg_grain;
 const pt=IM.purple,pc=mkc(pt.width,pt.height);pc.getContext('2d').drawImage(pt,0,0);purp=x.createPattern(pc,'repeat');purp.setTransform(new DOMMatrix().scale(.5));creamP=x.createPattern(IM.cream,'repeat');creamP.setTransform(new DOMMatrix().scale(.45));LAY.living=IM.bg_living;LAY.class=IM.bg_class}
// camera: X,Y world centre, z zoom. Ground line (feet) y=0 -> screen
const GY=0;
function drawBG(c,t,blur){const lay=(im,par,top,sc=1)=>{const z=1+(c.z-1)*(.35+.65*par);x.save();x.translate(W/2,H/2);x.scale(z*sc,z*sc);x.drawImage(im,-im.width/2-c.X*par/sc,(top-c.Y*mix(.4,1,par))/sc);x.restore()};
 x.save();if(blur)x.filter=`blur(${blur}px)`;const dr=((t*5)%400)-200;
 x.save();x.translate(W/2,H/2);const z=1+(c.z-1)*.2;x.scale(z,z);x.drawImage(LAY.sky,-1200-c.X*.06+dr*.3,-700-c.Y*.25);x.restore();
 lay(LAY.hill,.25,-430);lay(LAY.mid,.62,-800);lay(LAY.gnd,1,-250);x.restore()}
function toWorld(c){x.translate(W/2,H/2);x.scale(c.z,c.z);x.translate(-c.X,-c.Y)}
function drawFG(c,t){x.save();x.translate(W/2,H/2);const z=c.z;x.scale(z,z);const w=Math.sin(t*1.1)*5;x.drawImage(LAY.fg,-LW/2-c.X*1.25+w,H/2/z-190/z+ (z-1)*40);x.restore();
 x.save();x.globalAlpha=.95*(1-ss(c.z,1.18,1.34));x.translate(-60,-40);x.rotate(Math.sin(t*.8)*.012);x.drawImage(LAY.leaf,0,0);x.restore()}
function petals(t,n=16,a=.9){for(let i=0;i<n;i++){const T=9+rnd(i)*6,u=((t+rnd(i+30)*T)%T)/T,X=W*(1.1-u*1.3+rnd(i+7)*.5)-100,Y=-40+u*(H+80)*(.6+rnd(i+3)*.5);x.save();x.translate(X+Math.sin(t*1.4+i)*30,Y);x.rotate(t*(.8+rnd(i))+i);x.scale(1,.55+.4*Math.sin(t*2+i));x.globalAlpha=a*win(u,0,1,.1);x.fillStyle=['#f8c3cf','#fbdfe2','#fff4c2'][i%3];x.beginPath();x.ellipse(0,0,10,6,0,0,TAU);x.fill();x.restore()}}
function butterfly(X,Y,t,c,s=1){x.save();x.translate(X,Y);x.scale(s,s);x.rotate(Math.sin(t*2)*.2);const f=Math.abs(Math.sin(t*11))*.85+.15;for(const d of[-1,1]){x.save();x.scale(d*f,1);x.fillStyle=c;x.strokeStyle='#7a5a4a';x.lineWidth=1.6;x.beginPath();x.ellipse(11,-7,12,9,-.6,0,TAU);x.fill();x.stroke();x.beginPath();x.ellipse(9,7,8,7,.5,0,TAU);x.fill();x.stroke();x.restore()}x.fillStyle='#5b4232';x.beginPath();x.ellipse(0,0,2.4,10,0,0,TAU);x.fill();x.restore()}
