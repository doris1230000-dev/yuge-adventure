# Mita rig from the client's three-quarter drawing (body + turned head) and turnaround front (front head).
import json,numpy as np
from PIL import Image
from scipy import ndimage as N
import types,re
src=open('rig.py').read().split('# ---------------- MITA')[0];exec(src)
S=.415;OX,OY=147-398*S,494-1228*S
def out(name,a,m=None,box0=(0,0),s=1):
    a=a.copy()
    if m is not None:a[...,3]*=m
    ys,xs=np.nonzero(a[...,3]>3);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    Image.fromarray(a[y0:y1,x0:x1].clip(0,255).astype('uint8')).save(f'rig/mq_{name}.png')
    R[name]=[round(float(v),3) for v in((x0*s+box0[0])*S+OX,(y0*s+box0[1])*S+OY,(x1-x0)*s*S,(y1-y0)*s*S)]
def piece(name,a,poly,zone=None):
    m=mask(a.shape,poly);out(name,bleed(a,m,zone) if zone else a,None if zone else m)
q=np.array(Image.open(C+'mita/turn-three-quarter.webp').convert('RGBA')).astype(float)
f0=np.array(Image.open(C+'mita/turn-front.webp').convert('RGBA')).astype(float)
# ---- heads, both in the three-quarter drawing's pixel space
fs,fx,fy=1.325,58,9;H,W=q.shape[:2]
pm=Image.fromarray(f0.clip(0,255).astype('uint8')).convert('RGBa').transform((W,H),Image.AFFINE,(1/fs,0,-fx/fs,0,1/fs,-fy/fs),3).convert('RGBA');f=np.array(pm).astype(float)
F=lambda P:[(x*fs+fx,y*fs+fy) for x,y in P]
V={'Q':dict(a=q,eyes=[(323.5,333,66.5,60),(556,328,50,57)],
 mouth=[(386,399),(402,401),(425,415),(450,413),(467,410),(484,413),(500,413),(510,399),(522,401),(518,430),(502,440),(484,492),(450,503),(422,497),(402,455),(393,428)],
 eL=[(132,300),(158,264),(195,213),(243,175),(272,150),(295,130),(314,113)],eR=[(477,109),(532,137),(560,165),(590,190),(620,235),(637,262)],
 loL=[(60,380),(114,360),(119,310)],loR=[(660,310),(666,358),(760,350),(760,500),(700,512),(600,512),(560,523),(500,535),(440,541),(340,541),(290,533),(240,520),(210,509),(130,528),(60,520)],top=[(340,92),(400,88),(460,95)]),
 'F':dict(a=f,eyes=[(158.5*fs+fx,242*fs+fy,46.5*fs,45.5*fs),(347*fs+fx,240.5*fs+fy,46.2*fs,45.5*fs)],
 mouth=F([(202,297),(210,298),(225,306),(240,306),(252,302),(264,306),(279,306),(294,298),(302,297),(300,312),(290,320),(280,350),(265,368),(252,371),(238,368),(224,350),(214,322),(205,314)]),
 eL=F([(63,203),(72,188),(95,158),(115,132),(135,113),(155,97),(172,88),(189,79)]),eR=F([(315,79),(332,88),(352,98),(370,108),(386,125),(408,155),(432,184),(447,201)]),
 loL=F([(-5,270),(36,262),(40,235),(50,212)]),loR=F([(460,225),(465,262),(500,262),(500,368),(455,366),(420,352),(395,376),(350,391),(305,398),(250,401),(200,398),(150,389),(110,374),(85,357),(30,368),(-5,330)]),top=F([(205,64),(252,60),(300,64)]))}
hp={k:mask(q.shape,v['loL']+v['eL']+v['top']+v['eR']+v['loR']) for k,v in V.items()}
# front drawing is a touch greyer: match its colours to the three-quarter one
sf=(hp['F']>.5)&(f[...,3]>250);sq=(hp['Q']>.5)&(q[...,3]>250);p=np.linspace(0,100,65)
for c in range(3):f[...,c]=np.interp(f[...,c],np.maximum.accumulate(np.percentile(f[...,c][sf],p)+np.arange(65)*1e-4),np.percentile(q[...,c][sq],p))
CX,CY,HA,HB=390,316,268,224
def disp(px,py,t):
    a=HA*np.clip(1-np.abs((py-CY)/HB)**2.4,1e-4,1)**(1/2.4);u=(px-CX)/a
    return t*(.25*a*np.clip(1-u*u,0,1)+12*np.exp(-((px-CX)/70)**2-((py-385)/50)**2))
def warp(a,t):
    a=a.copy();al=a[...,3:]/255;a[...,:3]*=al;Y,X=np.mgrid[:H,:W].astype(float);sx=X.copy()
    for _ in range(14):sx=X-disp(sx,Y,t)
    o=np.dstack([N.map_coordinates(a[...,i],[Y,sx],order=1) for i in range(4)]);o[...,:3]/=np.maximum(o[...,3:]/255,1e-3);return o
for k,v in V.items():
    a=v['a'];eL,eR=v['eyes']
    for n,e in(('eyeL',eL),('eyeR',eR)):out(k+n,a,mask(a.shape,ell(e[0],e[1],e[2]+1.5,e[3]+1.5)))
    b=a
    for e in(eL,eR):b=inpaint(b,ell(e[0],e[1],e[2]+7,e[3]+7),4)
    b=inpaint(b,v['mouth'],3)
    A,B=v['eL'],v['eR'];g=lambda P,dx,dy:[(x+dx,y+dy) for x,y in P]
    piece(k+'earL',a,A+[(324,96),(250,20),(170,-8),(100,20),(95,200),(110,300)],A+g(A,26,24)[::-1])
    piece(k+'earR',a,B+[(680,262),(680,10),(600,-8),(530,30),(466,96)],B+g(B,-26,24)[::-1])
    h=b.copy();h[...,3]*=hp[k];out(k+'head_0',h)
    for i in range(1,9 if k=='F' else 8):out(f'{k}head_{i}',warp(h,(i if k=='F' else -i)/16))
# ---- body
tL=[(285,545),(280.5,600),(280,645),(272,702),(262,712),(225,760),(195,795),(160,845),(110,915),(93,940)]
tR=[(693,904),(660,859),(620,804),(590,764),(536,705),(529,700),(520,660),(517,600),(512,550)]
tor=tL+[(104,956),(161,978),(164,993),(190,1007),(255,1021),(320,1025),(385,1026),(450,1021),(510,1011),(565,996),(601,981),(603,971),(650,956),(681,931)]+tR+[(500,539),(457,537),(430,541),(340,541),(332,538),(300,540)]
piece('torso',q,tor,[(296,548),(500,548),(490,500),(310,500)])
def arm(name,poly,zone):
    # drop skirt pixels next to the arm and close the fur outline where the skirt used to touch it
    a=q.copy();Y=np.mgrid[:H,:W][0];k=mask(q.shape,poly,0)>.5
    bl=N.binary_dilation((q[...,2]-q[...,0]>12)&(Y>712),iterations=2);k&=~(bl&(Y>706))&(q[...,3]>200)
    l,n=N.label(k);sz=N.sum(k,l,range(n+1));sz[0]=0;k=l==sz.argmax();k=N.binary_opening(k,iterations=3)|(k&(Y<706))
    d=N.distance_transform_edt(k);w=np.clip((6.5-d)/2,0,1)*(Y>712)*np.clip((q[...,:3].min(2)-120)/60,0,1)*.9
    a[...,:3]=a[...,:3]*(1-w[...,None])+np.array([112,84,62])*w[...,None]
    m=N.gaussian_filter(k.astype(float),.8);o=bleed(a,m,zone);pts=[(283,560),(280.5,600),(280,645),(272,703)] if name=='armL' else [(514,560),(517,600),(520,660),(529,701)]
    im=Image.fromarray(o.clip(0,255).astype('uint8'));L=Image.new('L',(W*3,H*3),0);ImageDraw.Draw(L).line([(x*3,y*3) for x,y in pts],fill=255,width=15,joint='curve');l=np.array(L.resize((W,H),Image.BOX))[...,None]/255.
    n=np.array([[[20,45,125]]]);o[...,:3]=o[...,:3]*(1-l)+n*l;o[...,3]=np.maximum(o[...,3],l[...,0]*255);out(name,o)
arm('armL',[(285,543),(248,556),(205,588),(160,635),(60,740),(60,840),(170,836),(200,792),(225,760),(262,712),(272,702),(280,645),(280.5,600)],ell(302,592,14,26))
arm('armR',[(512,541),(543,553),(585,586),(632,632),(730,740),(730,840),(650,836),(625,811),(590,764),(536,705),(529,700),(520,660),(517,600)],ell(496,592,14,26))
piece('legL',q,[(248,1019),(320,1025),(397,1027),(404,1140),(416,1180),(405,1245),(210,1245),(210,1100)],[(262,1035),(390,1035),(385,950),(270,950)])
piece('legR',q,[(410,1027),(450,1022),(510,1012),(551,1001),(553.5,1030),(551,1062),(560,1100),(615,1170),(615,1245),(420,1245),(418,1150)],[(420,1035),(546,1035),(540,950),(425,950)])
piece('tail',q,[(552,1001),(601,982),(604,972),(650,957),(681,932),(700,905),(700,825),(832,822),(832,1080),(560,1070),(552,1040)],[(500,985),(605,985),(570,1050),(505,1040)])
# ---- seated skirt (from the crying drawing), dyed to this dress
w=load('mita/cry');m=mask(w.shape,[(110,297),(60,334),(24,382),(40,402),(72,407),(80,420),(105,428),(128,424),(139,410),(190,412),(204,426),(228,428),(251,410),(290,406),(305,391),(290,360),(262,322),(235,298),(204,309),(170,313),(136,309)])
bl=lambda a:(a[...,2]-a[...,0]>45)&(a[...,3]>250)
s1=bl(w)&(m>.5);s2=bl(q)&(mask(q.shape,tor)>.5)
for c in range(3):
    n=np.interp(w[...,c],np.maximum.accumulate(np.percentile(w[...,c][s1],p)+np.arange(65)*1e-4),np.percentile(q[...,c][s2],p));z=N.gaussian_filter((w[...,2]-w[...,0]>45).astype(float),.7);w[...,c]=w[...,c]*(1-z)+n*z
w[...,3]*=m;ys,xs=np.nonzero(w[...,3]>3);b=(xs.min(),ys.min(),xs.max()+1,ys.max()+1);i=Image.fromarray(w[b[1]:b[3],b[0]:b[2]].clip(0,255).astype('uint8')).convert('RGBa');i.resize((i.width*2,i.height*2),3).convert('RGBA').save('rig/mq_seat.png')
R['seat']=[int(b[0]),int(b[1]),int(b[2]-b[0]),int(b[3]-b[1])]
u=lambda e:[e[0]*S+OX,e[1]*S+OY,e[2]*S,e[3]*S]
R['meta']={k:[u(e) for e in v['eyes']] for k,v in V.items()}
r=json.load(open('rig/rig.json'));r['mq']=R;json.dump(r,open('rig/rig.json','w'))
