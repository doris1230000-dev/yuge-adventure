# 狼叔叔：直接使用客戶的圖。手與身體不拆，只分出頭、眼珠、眉毛、尾巴、腳。接在 rig_mama.py 後執行
import json,os,sys,numpy as np
from PIL import Image
from scipy import ndimage as N
exec(open('rig.py').read().split('# ---------------- MITA')[0]);R={}
src='wolf.png' if os.path.exists('wolf.png') else C+'uncle-wolf/stand.webp'
def fill(a,poly,grow=2):  # smooth colour from the surroundings + real fur/paper texture
    m=N.binary_dilation(mask(a.shape,poly,0)>.02,iterations=grow);ok=(~m)&(a[...,3]>250);ok&=N.binary_dilation(m,iterations=26);a=a.copy();lo=np.zeros(a.shape[:2]+(3,));w=np.zeros(a.shape[:2])
    for sg in(4,9,18,36):
        g=N.gaussian_filter(ok.astype(float),sg);k=np.exp(-sg/5)
        for c in range(3):lo[...,c]+=k*N.gaussian_filter(a[...,c]*ok,sg)
        w+=k*g
    lo/=np.maximum(w,1e-9)[...,None];y0,y1,x0,x1=205,268,372,500;p=a[y0:y1,x0:x1,:3];h=p-np.stack([N.gaussian_filter(p[...,c],7) for c in range(3)],2)
    h=np.concatenate([h,h[::-1]],0);h=np.concatenate([h,h[:,::-1]],1);yy,xx=np.mgrid[:a.shape[0],:a.shape[1]];tx=h[yy%h.shape[0],xx%h.shape[1]]
    amp=np.where(lo.mean(2)>200,.45,1.)[...,None];v=np.clip(N.gaussian_filter(m.astype(float),1.2)*1.6,0,1)[...,None]*(N.binary_dilation(m,iterations=2))[...,None]
    a[...,:3]=a[...,:3]*(1-v)+(lo+tx*amp).clip(0,255)*v;return a
im=np.array(Image.open(src).convert('RGBA')).astype(float);rgb=im[...,:3]
if im[...,3].min()>250:   # paper background -> transparent
    paper=(rgb.min(2)>236);lab,n=N.label(paper);edge=set(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]])-{0}
    bg=np.isin(lab,list(edge));bg=N.binary_closing(np.pad(bg,4,mode='edge'),iterations=2)[4:-4,4:-4]
    fg=~bg;lab,n=N.label(fg);sz=N.sum(fg,lab,range(1,n+1));fg=N.binary_fill_holes(lab==1+int(np.argmax(sz)))
    core=N.binary_erosion(fg,iterations=2);iy,ix=N.distance_transform_edt(~core,return_distances=False,return_indices=True)
    al=np.clip(N.gaussian_filter(N.binary_erosion(fg,iterations=1).astype(float),.9)*1.0,0,1)
    o=rgb.copy();rim=al<.999;o[rim]=rgb[iy,ix][rim];im=np.dstack([o,al*255])
    Image.fromarray(im.clip(0,255).astype('uint8')).save('wolf_cut.png')
a=im;S=.36;OX,OY=150-500*S,600-1497*S
def T(X,Y):return[round(X*S+OX,2),round(Y*S+OY,2)]
def out(name,a,m=None):
    a=a.copy()
    if m is not None:a[...,3]*=m
    ys,xs=np.nonzero(a[...,3]>3);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    Image.fromarray(a[y0:y1,x0:x1].clip(0,255).astype('uint8')).save(f'rig/wf_{name}.png');R[name]=[round(float(v),2) for v in(x0*S+OX,y0*S+OY,(x1-x0)*S,(y1-y0)*S)]
sh=a.shape
chin=[(0,720),(215,690),(245,674),(300,681),(337,687),(380,694),(423,700),(440,703),(460,705),(490,706),(520,703.5),(560,694.5),(585,686),(602,677.5),(616,667),(628,658.5),(640,652),(652,647.5),(672,643.5),(700,638),(722,634),(745,634),(1024,665)]
hm=mask(sh,chin+[(1024,0),(0,0)],.7)
fist=[(280,790),(287,752),(297,727),(306,712),(318,699),(330,690),(338,682),(350,673),(364,666.5),(380,664),(396,667),(410,675),(420,688),(425,703),(422,716),(414,725),(424,735),(432,752),(434,768),(428,790)]
fm=mask(sh,fist,.7)
# head: cream under the fist, chin line continued, features lifted off
b=a.copy();zone=mask(sh,[(325,655),(440,655),(440,703),(423,700),(380,694),(325,686)],.6)
f=N.binary_dilation(fm>.02,iterations=3);ok=(hm>.98)&~f&(rgb.min(2)>190)
iy,ix=N.distance_transform_edt(~ok,return_distances=False,return_indices=True);hid=f&(hm>.01);sm=b[iy,ix][...,:3].copy()
for c in range(3):sm[...,c]=N.gaussian_filter(sm[...,c],6)
sm+=(N.gaussian_filter(rng.normal(0,1,sh[:2]),.8)*7)[...,None];b[hid,:3]=sm[hid];b[hid,3]=255
from PIL import ImageDraw
L=Image.new('L',(sh[1]*4,sh[0]*4),0);ImageDraw.Draw(L).line([(X*4,(Y-3.5)*4) for X,Y in chin[3:9]],fill=255,width=17);L=np.array(L.resize((sh[1],sh[0]),Image.BOX))/255*f
b[...,:3]=b[...,:3]*(1-L[...,None]*.8)+np.array([88,68,56])*L[...,None]*.8
eyes={'L':[(260,452),(300,451),(352,452),(362,470),(365,500),(358,525),(340,543),(316,551),(296,545),(276,520),(266,490)],
      'R':[(458,425),(500,398),(550,374),(590,354),(602,366),(610,400),(608,430),(594,458),(566,482),(530,492),(498,484),(474,462)]}
brows={'L':[(248,385),(258,362),(275,362),(300,378),(325,398),(338,395),(345,410),(338,430),(318,433),(290,420),(262,398)],
       'R':[(424,360),(436,370),(452,366),(480,326),(510,298),(540,280),(572,288),(566,304),(535,308),(505,340),(480,378),(455,396),(430,392)]}
lum=a[...,:3].mean(2)
for k,p in brows.items():
    m=mask(sh,p,.5);q=np.clip((92-lum)/38,0,1)*m;s=a.copy();dk=lum<55
    iy,ix=N.distance_transform_edt(~dk,return_distances=False,return_indices=True);s[...,:3]=a[iy,ix][...,:3];s[...,3]=q*255;out('brow'+k,s)
# pupils: whole iris, sliding along the lid line
pup={'L':[(300,455),(352,455),(360,470),(363,500),(357,524),(342,537),(328,532),(312,512),(303,485)],
     'R':[(515,398),(550,381),(590,357),(601,368),(608,400),(604,435),(590,460),(568,469),(545,462),(527,440),(517,415)]}
for k,p in pup.items():s=a.copy();out('pup'+k,s,mask(sh,p,.7))
for k in'LR':
    s=a.copy();out('eye'+k,s,mask(sh,eyes[k],1.2));b=fill(b,brows[k],3)
for k in'LR':b=fill(b,eyes[k])
b=fill(b,[(402,622),(424,616),(470,611),(520,585),(558,548),(566,520),(580,513),(598,520),(596,532),(588,545),(580,590),(560,635),(530,665),(490,679),(455,668),(432,645),(405,636)])
out('head',b,hm)
# tail / feet / body
tl=[(698,1150),(712,1128),(738,1110),(757,1086),(1024,1000),(1024,1340),(770,1340),(758,1306),(730,1215)];tm=mask(sh,tl)
out('tail',bleed(a,tm,[(690,1140),(760,1086),(790,1086),(770,1300),(745,1300)]))
fA=[(300,1360),(322,1370),(335,1381),(360,1388),(400,1391.5),(440,1390),(480,1384),(510,1376),(530,1376),(530,1536),(200,1536),(200,1360)]
fB=[(545,1370),(568,1396),(580,1401),(620,1400.5),(680,1391.5),(740,1375),(768,1361),(900,1361),(900,1536),(545,1536)]
ma,mb=mask(sh,fA),mask(sh,fB)
out('footA',bleed(a,ma,[(345,1350),(495,1350),(503,1400),(335,1400)]));out('footB',bleed(a,mb,[(592,1360),(745,1345),(752,1390),(590,1410)]))
keep=np.clip((1-hm)*(1-tm)*(1-np.maximum(ma,mb)),0,1);keep=np.maximum(keep,fm*(1-hm))
out('body',bleed(a,keep*(1-fm*0),[(440,650),(640,620),(655,652),(628,672),(560,700),(490,712),(440,708)]))
out('fist',a,fm)
R.update(neck=T(520,690),tailp=T(735,1200),E={k:[T(*c)+[round(v*S,2) for v in r] for c,r in[((312,502),(49,46)) if k=='L' else((535,428),(72,60))]][0] for k in'LR'},B={'L':T(296,398),'R':T(492,342)},shape={k:[T(*q) for q in v] for k,v in{'L':[(265,455),(300,456),(351,455),(360,472),(362,500),(356,524),(340,540),(316,547),(298,541),(280,518),(269,488)],'R':[(463,425),(505,401),(550,380),(590,358),(600,370),(607,400),(604,432),(590,458),(565,478),(530,488),(500,480),(478,458)]}.items()},S=S,O=[OX,OY])
r=json.load(open('rig/rig.json'));r['wf']=R;json.dump(r,open('rig/rig.json','w'));print(list(R))
