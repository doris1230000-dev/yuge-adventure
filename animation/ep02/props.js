// ---- toys and props, all in one ink-and-wash look
const INK='#5b3b26';
function sh(f,col,lw=3,hi){x.beginPath();f();x.fillStyle=col;x.fill();if(hi){x.save();x.clip();x.fillStyle=hi;x.globalAlpha=.55;x.beginPath();x.ellipse(-20,-60,90,46,-.3,0,TAU);x.fill();x.restore()}x.beginPath();f();x.strokeStyle=INK;x.lineWidth=lw;x.lineJoin='round';x.lineCap='round';x.stroke()}
const lg=(a,b,y0,y1)=>{const g=x.createLinearGradient(0,y0,0,y1);g.addColorStop(0,a);g.addColorStop(1,b);return g};
function shadow(w,a=.26,h=.16){x.save();x.scale(1,h);const g=x.createRadialGradient(0,0,w*.4,0,0,w);g.addColorStop(0,`rgba(70,60,40,${a})`);g.addColorStop(1,'rgba(70,60,40,0)');x.fillStyle=g;x.fillRect(-w,-w,2*w,2*w);x.restore()}
// red remote-control car, facing right, wheels on y=0
function car(o){const{X,Y=0,k=1,flip=0,roll=0,bob=0,lean=0,t=0,ghost=0}=o;x.save();x.translate(X,Y);if(!ghost)shadow(130*k);x.scale(k*(flip?-1:1),k);x.translate(0,-bob);x.rotate(lean);
 // antenna
 x.save();x.translate(-66,-72);x.rotate(Math.sin(t*13)*.10*(Math.abs(roll)>0?1:.3)-.12);x.strokeStyle=INK;x.lineWidth=4;x.lineCap='round';x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(-4,-34,-10,-62);x.stroke();x.beginPath();x.arc(-10,-66,7,0,TAU);x.fillStyle='#ffd05c';x.fill();x.lineWidth=2.6;x.stroke();x.restore();
 sh(()=>{x.moveTo(-58,-68);x.bezierCurveTo(-52,-112,-30,-116,4,-116);x.bezierCurveTo(34,-116,44,-92,56,-68);x.closePath()},lg('#ff9d8d','#e9564f',-116,-60),3.4);
 sh(()=>{x.moveTo(-44,-70);x.bezierCurveTo(-40,-98,-28,-104,-8,-104);x.lineTo(-8,-70);x.closePath()},lg('#dff3fc','#9fd3ee',-104,-70),2.6);
 sh(()=>{x.moveTo(2,-70);x.lineTo(2,-104);x.bezierCurveTo(24,-104,32,-88,42,-70);x.closePath()},lg('#dff3fc','#9fd3ee',-104,-70),2.6);
 sh(()=>{x.moveTo(-100,-26);x.bezierCurveTo(-108,-62,-96,-74,-62,-74);x.lineTo(52,-74);x.bezierCurveTo(88,-72,108,-62,108,-30);x.quadraticCurveTo(108,-20,98,-20);x.lineTo(-90,-20);x.quadraticCurveTo(-100,-20,-100,-26);x.closePath()},lg('#ff8a7c','#df463f',-76,-20),3.6);
 x.save();x.globalAlpha=.5;x.strokeStyle='#fff';x.lineWidth=5;x.lineCap='round';x.beginPath();x.moveTo(-82,-63);x.lineTo(40,-63);x.stroke();x.restore();
 x.strokeStyle='#ffe39a';x.lineWidth=7;x.beginPath();x.moveTo(-98,-41);x.lineTo(84,-41);x.stroke();
 sh(()=>x.ellipse(98,-48,9,11,0,0,TAU),'#fff3b8',2.6);
 // star on the door
 x.save();x.translate(-4,-42);star(15,'#ffd866');x.restore();
 for(const w of[-60,60]){x.save();x.translate(w,-22);x.rotate(roll);sh(()=>x.arc(0,0,25,0,TAU),'#5c5560',3.4);sh(()=>x.arc(0,0,13,0,TAU),'#f7e7c4',2.4);for(let i=0;i<5;i++){x.rotate(TAU/5);x.beginPath();x.moveTo(0,4);x.lineTo(0,12);x.lineWidth=2.4;x.stroke()}x.restore()}
 x.restore()}
function star(r,c){x.beginPath();for(let i=0;i<10;i++){const a=-TAU/4+i*TAU/10,q=i%2?r*.5:r;x[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q)}x.closePath();x.lineJoin='round';x.fillStyle=c;x.fill();x.strokeStyle=INK;x.lineWidth=2.2;x.stroke()}
function heart(r,c,ln=1){x.beginPath();x.moveTo(0,r*.9);x.bezierCurveTo(-r*1.5,-r*.1,-r*.8,-r*1.1,0,-r*.35);x.bezierCurveTo(r*.8,-r*1.1,r*1.5,-r*.1,0,r*.9);x.closePath();x.fillStyle=c;x.fill();if(ln){x.strokeStyle='#c8606d';x.lineWidth=2.4;x.stroke()}}
function remote(t){x.save();x.rotate(-.12);x.strokeStyle=INK;x.lineWidth=3;x.lineCap='round';x.beginPath();x.moveTo(12,-14);x.lineTo(20,-50);x.stroke();x.beginPath();x.arc(20,-53,4.4,0,TAU);x.fillStyle='#ffd05c';x.fill();x.lineWidth=2;x.stroke();
 sh(()=>x.roundRect(-28,-19,56,36,12),lg('#8fd0f0','#5aa9dc',-19,17),2.8);sh(()=>x.arc(-12,-2,7,0,TAU),'#ff8a7c',2);sh(()=>x.arc(12,-2,7,0,TAU),'#ffd866',2);x.restore()}
// piggy bank facing left/front, feet on y=0
function piggy(o){const{X,Y=0,k=1,sq=0}=o;x.save();x.translate(X,Y);shadow(96*k);x.scale(k*(1+sq*.6),k*(1-sq));
 for(const f of[-42,-12,24,48])sh(()=>x.roundRect(f-10,-24,20,26,7),'#f3a0ae',3);
 x.strokeStyle=INK;x.lineWidth=4;x.beginPath();x.moveTo(76,-66);x.bezierCurveTo(98,-74,92,-96,80,-86);x.bezierCurveTo(74,-78,90,-70,98,-80);x.stroke();
 sh(()=>x.ellipse(4,-66,78,56,0,0,TAU),lg('#ffd0d6','#f29caa',-122,-10),3.6);
 x.save();x.globalAlpha=.5;x.fillStyle='#fff';x.beginPath();x.ellipse(-6,-100,34,10,-.1,0,TAU);x.fill();x.restore();
 sh(()=>{x.moveTo(-54,-104);x.quadraticCurveTo(-64,-136,-40,-132);x.quadraticCurveTo(-24,-124,-24,-112);x.closePath()},'#f7b0bb',3);
 sh(()=>x.ellipse(-62,-58,20,17,0,0,TAU),'#f9bcc5',3);x.fillStyle=INK;for(const d of[-69,-56]){x.beginPath();x.ellipse(d,-58,3,5,0,0,TAU);x.fill()}
 x.beginPath();x.arc(-38,-80,5,0,TAU);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(-39.5,-82,1.8,0,TAU);x.fill();blush(-26,-56,18,.45);
 x.strokeStyle=INK;x.lineWidth=2.6;x.beginPath();x.arc(-40,-46,12,.3,1.7);x.stroke();
 x.save();x.translate(26,-64);heart(17,'#fff1f2');x.restore();
 x.fillStyle='#7a3f45';x.beginPath();x.roundRect(-12,-124,34,7,3.5);x.fill();x.restore()}
function coin(X,Y,r,a=0){x.save();x.translate(X,Y);x.scale(Math.max(.18,Math.abs(Math.cos(a))),1);sh(()=>x.arc(0,0,r,0,TAU),lg('#ffe58a','#f3b83e',-r,r),2.8);x.beginPath();x.arc(0,0,r*.68,0,TAU);x.strokeStyle='#c98a25';x.lineWidth=2;x.stroke();x.save();x.scale(r/22,r/22);star(9,'#fff2b8');x.restore();x.restore()}
function block(X,Y,s,c,kind=0,r=0){x.save();x.translate(X,Y-s/2);x.rotate(r);const C=[['#ff9d8d','#ea625a'],['#ffe08a','#f4bd45'],['#9fdca6','#64b877'],['#97d2f3','#58a6dc'],['#cfb0ee','#9f78d0'],['#ffc48f','#f0934c']][c];const g=lg(C[0],C[1],-s/2,s/2);
 if(kind==1)sh(()=>{x.moveTo(-s/2,s/2);x.lineTo(0,-s/2);x.lineTo(s/2,s/2);x.closePath()},g,3.4);
 else if(kind==2)sh(()=>{x.moveTo(-s,s/2);x.lineTo(-s,-s/2);x.lineTo(s,-s/2);x.lineTo(s,s/2);x.lineTo(s*.45,s/2);x.arc(0,s/2,s*.45,0,Math.PI,true);x.closePath()},g,3.4);
 else{sh(()=>x.roundRect(-s/2,-s/2,s,s,s*.14),g,3.4);x.save();x.scale(s/60,s/60);x.globalAlpha=.9;c%2?star(14,'#fff6d8'):heart(14,'#fff1ee',0);x.restore()}
 x.save();x.globalAlpha=.45;x.strokeStyle='#fff';x.lineWidth=4;x.lineCap='round';if(!kind){x.beginPath();x.moveTo(-s*.34,-s*.38);x.lineTo(s*.1,-s*.38);x.stroke()}x.restore();x.restore()}
function ball(X,Y,r,a=0){x.save();x.translate(X,Y-r);x.rotate(a);sh(()=>x.arc(0,0,r,0,TAU),'#fffaf0',3.4);x.save();x.beginPath();x.arc(0,0,r-1.6,0,TAU);x.clip();['#ff9d8d','#ffd866','#8fd0f0'].forEach((c,i)=>{x.fillStyle=c;x.beginPath();x.moveTo(0,0);x.arc(0,0,r,i*TAU/3,i*TAU/3+TAU/6);x.closePath();x.fill()});x.restore();sh(()=>x.arc(0,0,r*.2,0,TAU),'#fff',2.4);x.restore()}
// soft round thought picture
function thought(X,Y,r,k,f,tail){if(k<=.01)return;x.save();x.translate(X,Y);x.scale(k,k);x.globalAlpha=Math.min(1,k*1.4);x.shadowColor='rgba(150,110,80,.25)';x.shadowBlur=26;x.fillStyle='rgba(255,252,243,.96)';x.beginPath();for(let i=0;i<11;i++){const a=i/11*TAU;x.moveTo(Math.cos(a)*r*.82+r*.32,Math.sin(a)*r*.74);x.arc(Math.cos(a)*r*.82,Math.sin(a)*r*.74,r*.32,0,TAU)}x.fill();x.beginPath();x.ellipse(0,0,r*.95,r*.86,0,0,TAU);x.fill();x.shadowBlur=0;if(tail)for(const[q,z]of[[1.22,.12],[1.46,.07]]){x.beginPath();x.arc(tail[0]*r*q,tail[1]*r*q,r*z,0,TAU);x.fill()}f();x.restore()}
