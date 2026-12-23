import json,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as N
src=open('rig.py').read().split('# ---------------- MITA')[0];exec(src);R={}
S=.405;OX,OY=150-455*S,600-1478*S
q=np.dstack([np.load('mama3.npy'),np.full((1509,855),255)]).astype(float);H,W=q.shape[:2]
def out(name,a,m=None):
    a=a.copy()
    if m is not None:a[...,3]=a[...,3]*m
    ys,xs=np.nonzero(a[...,3]>3);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    Image.fromarray(a[y0:y1,x0:x1].clip(0,255).astype('uint8')).save(f'rig/mm_{name}.png');R[name]=[round(float(v),2) for v in(x0*S+OX,y0*S+OY,(x1-x0)*S,(y1-y0)*S)]
key=np.clip((238-q[...,:3].min(2))/60,0,1)            # ink on white paper
def inkonly(a):                                       # un-mix white paper out of soft edges
    k=np.maximum(key,1e-3)[...,None];b=a.copy();b[...,:3]=np.where(key[...,None]<1,(a[...,:3]-255*(1-k))/k,a[...,:3]).clip(0,255);return b
eL=[(162,325),(187,307),(210,270),(225,237),(245,210),(280,185),(310,160),(325,145)]
eR=[(480,111),(500,122),(535,135),(560,147),(600,170),(625,190),(655,225),(667,238)]
right=[(695,265),(722,310),(725,340),(716,380),(696,420),(661,455),(631,481),(586,503),(540,524),(500,533)]
left=[(400,538),(340,536),(285,531),(245,520),(205,493),(175,470),(152,445),(147,420),(155,380),(157,345)]
skull=eL+[(350,131),(400,116),(430,109)]+eR+right+left
EY=[(354,379,66,50,-10),(590,329,54,56,-8)]
for n,e in zip(('eyeL','eyeR'),EY):
    a=q.copy();m=mask(q.shape,ell(e[0],e[1],e[2],e[3],e[4]));ext=mask(q.shape,ell(e[0],e[1],e[2]+20,e[3]+16,e[4]))
    dark=np.clip((110-N.gaussian_filter(q[...,:3].mean(2),.7))/50,0,1)*ext;core=mask(q.shape,ell(e[0]-(4 if n=='eyeL' else 0),e[1]+2,e[2]-(9 if n=='eyeL' else 7),e[3]-7,e[4]))
    k=np.maximum(core,dark);l,c=N.label(k>.1);k=k*(l==np.argmax(np.bincount(l[l>0])));out(n,a,k)
b=q.copy()
for e in EY:b=inpaint(b,ell(e[0]+(4 if e is EY[0] else -2),e[1],e[2]+(20 if e is EY[0] else 11),e[3]+10,e[4]),3)
b=inpaint(b,[(440,432),(500,440),(507,433),(516,433),(530,436),(560,414),(566,432),(550,450),(515,452),(490,466),(460,468),(444,456)],2.5)
# hand hides a bit of the chin line: redraw it
im=Image.fromarray(b.astype('uint8')).convert('RGB').resize((W*2,H*2),3);d=ImageDraw.Draw(im)
im=im.resize((W,H),Image.LANCZOS);b[...,:3]=np.array(im)
sk=mask(q.shape,skull,.7);reg=mask(q.shape,[(118,430),(135,300),(150,300),(150,330),(150,560),(330,560),(330,540),(150,440),(140,330)],0)+mask(q.shape,[(690,245),(800,300),(850,470),(740,470),(640,490),(700,420),(730,340)],0)
fur=np.clip(reg,0,1)*key;h=inkonly(b);h[...,:3]=b[...,:3]*sk[...,None]+h[...,:3]*(1-sk[...,None]);h[...,3]=255*np.maximum(sk,fur)
im=Image.fromarray(h.clip(0,255).astype('uint8'));L=Image.new('L',(W*3,H*3),0);ImageDraw.Draw(L).line([(x*3,y*3) for x,y in[(600,497),(575,508),(545,521),(510,530),(480,534)]],fill=255,width=21,joint='curve');l=np.array(L.resize((W,H),Image.BOX))[...,None]/255.
h[...,:3]=h[...,:3]*(1-l)+np.array([92,58,30])*l;h[...,3]=np.maximum(h[...,3],l[...,0]*255);out('head',h)
# ears: the right tip is under the sheet's lettering, so the left ear is mirrored for it
epoly=eL+[(300,126),(240,92),(190,70),(165,63),(148,70),(136,95),(130,140),(130,190),(136,250),(145,300)]
m=mask(q.shape,epoly);z=eL+[(x+24,y+24) for x,y in eL][::-1];ear=bleed(q,m,z);out('earL',ear)
# map: base (162,325)-(325,145) -> (667,238)-(480,111), mirrored
from numpy.linalg import solve
s0,s1=np.array([162,325.]),np.array([325,145.]);t0,t1=np.array([671,244.]),np.array([474,108.])
v=s1-s0;w=t1-t0;k=np.hypot(*w)/np.hypot(*v);M=np.array([v,[v[1],-v[0]]]).T;M2=np.array([w,[-w[1],w[0]]]).T;A=M2@np.linalg.inv(M);A[:]=A/np.sqrt(abs(np.linalg.det(A)))*k*1.02;t=t0-A@s0;Ai=np.linalg.inv(A);ti=-Ai@t
pad=60;P=Image.new('RGBA',(W,H+pad));P.paste(Image.fromarray(ear.clip(0,255).astype('uint8')),(0,pad))
r=P.convert('RGBa').transform((W,H+pad),Image.AFFINE,(Ai[0,0],Ai[0,1],ti[0]-Ai[0,1]*pad,Ai[1,0],Ai[1,1],ti[1]-Ai[1,1]*pad+pad),Image.BICUBIC).convert('RGBA');r=np.array(r).astype(float)
oy=OY;OY=OY-pad*S;out('earR',r);OY=oy
# ---- skirt, feet, tail
skirt=[(318,866),(300,890),(262,945),(222,1010),(190,1078),(160,1145),(128,1210),(92,1286),(110,1304),(150,1326),(195,1337),(203,1346),(250,1364),(327,1371),(320,1357),(345,1358),(372,1370),(430,1380),(490,1377),(535,1362),(600,1370),(660,1362),(718,1342),(722,1328),(760,1320),(800,1300),(822,1278),(800,1230),(760,1140),(715,1050),(665,950),(620,858)]
sm=mask(q.shape,skirt+[(600,850),(530,842),(470,868),(400,882),(340,880)]);sk=bleed(q,sm,[(316,872),(340,890),(400,892),(470,880),(530,860),(622,862),(610,832),(330,832)])
im=Image.fromarray(sk.clip(0,255).astype('uint8'));L=Image.new('RGBA',(W*3,H*3));d=ImageDraw.Draw(L);X=lambda p:[(x*3,y*3) for x,y in p]
d.polygon(X([(325,832),(400,840),(470,842),(540,840),(612,830),(620,862),(540,874),(470,877),(400,875),(318,866)]),fill=(238,150,140,255));d.line(X([(325,832),(400,840),(470,842),(540,840),(612,830),(620,862),(540,874),(470,877),(400,875),(318,866),(325,832)]),fill=(120,52,40,255),width=15,joint='curve')
d.line(X(skirt[:8]),fill=(128,48,40,255),width=15,joint='curve');d.line(X(skirt[-8:]),fill=(128,48,40,255),width=15,joint='curve')
im.alpha_composite(L.resize((W,H),Image.BOX));out('skirt',np.array(im).astype(float))
f=inkonly(q)
def foot(n,p,z):m=mask(q.shape,p);out(n,bleed(q,m,z))
foot('footB',[(493,1378),(500,1420),(520,1432),(560,1438),(598,1434),(606,1412),(602,1385),(575,1366)],[(498,1384),(575,1372),(590,1385),(585,1340),(505,1340)])
foot('footA',[(374,1372),(381,1405),(380,1445),(396,1470),(440,1482),(485,1475),(505,1450),(502,1420),(492,1378)],[(382,1384),(488,1384),(486,1340),(384,1340)])
tm=mask(q.shape,[(214,1078),(192,1068),(170,1040),(168,1010),(190,970),(222,935),(218,900),(200,870),(140,862),(70,880),(20,960),(5,1040),(20,1120),(70,1180),(145,1200),(160,1150)]);t=inkonly(q);t[...,3]=255*key*tm
inner=N.binary_fill_holes(N.binary_erosion(key*tm>.4,iterations=1));t[...,3]=np.maximum(t[...,3],255*N.gaussian_filter(inner.astype(float),.6));out('tail',bleed(t,tm*(t[...,3]/255),[(150,1190),(170,1100),(250,1100),(260,1200)]))
# ---- blouse without arms, painted in the sheet's cream and brown
Z=3;L=Image.new('RGBA',(W*Z,H*Z));d=ImageDraw.Draw(L)
body=[(345,556),(300,575),(272,600),(268,650),(292,720),(306,790),(322,850),(400,862),(470,866),(545,862),(616,850),(622,790),(630,720),(650,655),(652,605),(630,582),(560,556)]
d.polygon(X(body),fill=(254,241,220,255));base=np.array(L.resize((W,H),Image.BOX)).astype(float)
nz=N.gaussian_filter(rng.normal(0,1,(H,W)),1.2);nz/=nz.std();nz2=N.gaussian_filter(rng.normal(0,1,(H,W)),16);nz2/=nz2.std();yy,xx=np.mgrid[:H,:W]
base[...,:3]+=(nz*2.2+nz2*2.5)[...,None]-np.array([4,12,22])*(np.clip(np.abs(xx-460)/190,0,1)**3)[...,None]-np.array([5,14,24])*np.clip((yy-780)/90,0,1)[...,None]
im=Image.fromarray(base.clip(0,255).astype('uint8'));L=Image.new('RGBA',(W*Z,H*Z));d=ImageDraw.Draw(L);br=(134,88,48,255)
line=lambda p,w,c=br:(d.line(X(p),fill=c,width=int(w*Z),joint='curve'),[d.ellipse([x*Z-w*Z/2,y*Z-w*Z/2,x*Z+w*Z/2,y*Z+w*Z/2],fill=c) for x,y in p])
line([(345,556),(300,575),(272,600)],6);line([(630,582),(560,556)],6);line([(278,690),(292,720),(306,790),(322,852)],6);line([(640,690),(630,720),(622,790),(616,852)],6)
for p in([(480,622),(484,700),(482,780),(480,862)],[(506,625),(510,700),(508,780),(506,862)]):line(p,2.4,(200,160,115,255))
for y in(668,732,796):d.ellipse([493*Z-6*Z,y*Z-6*Z,493*Z+6*Z,y*Z+6*Z],fill=(252,232,200,255),outline=br,width=6)
for p in([(330,760),(352,800),(350,840)],[(600,750),(580,800),(585,842)],[(400,820),(404,858)],[(560,812),(556,856)]):line(p,2.6,(226,196,156,255))
d.polygon(X([(372,548),(545,548),(515,580),(486,622),(440,590)]),fill=(233,190,150,255));line([(372,548),(440,585),(486,622),(515,580),(545,548)],4)
for p in([(345,556),(372,543),(440,586),(484,622),(455,606),(414,642),(378,602)],[(566,556),(545,543),(512,584),(487,622),(510,606),(546,640),(566,602)]):d.polygon(X(p),fill=(255,247,232,255));line(p+p[:1],5)
im.alpha_composite(L.resize((W,H),Image.BOX));out('torso',np.array(im).astype(float))
# cream cloth swatch + the sheet-style paw
t=base[640:760,400:560,:3];Image.fromarray(np.vstack([np.hstack([t,t[:,::-1]]),np.hstack([t[::-1],t[::-1,::-1]])]).clip(0,255).astype('uint8')).save('rig/cream.png')
p=load('parts/paw-left');im=Image.fromarray(p.clip(0,255).astype('uint8'));im.resize((im.width*2,im.height*2),3).save('rig/mm_paw.png');R['paw']=[0,0,p.shape[1],p.shape[0]]
R['meta']=[[e[0]*S+OX,e[1]*S+OY,e[2]*S,e[3]*S] for e in EY];R['mouth']=[511*S+OX,436*S+OY]
r=json.load(open('rig/rig.json'));r['mm']=R;json.dump(r,open('rig/rig.json','w'));print(R)
