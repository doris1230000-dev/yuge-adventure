# 咪搭媽媽：直接使用客戶的站姿、坐姿圖。手與身體不拆，只分出頭、眼、尾巴、腳。接在 rig.py / rig_mita.py 後執行
import json,os,numpy as np
from PIL import Image
from scipy import ndimage as N
exec(open('rig.py').read().split('# ---------------- MITA')[0]);R={};S=.571;OX,OY=150-448*S,600-1093*S
D='' if os.path.exists('mama_stand.png') else C+'mita-mama/'
A={n:np.array(Image.open(f'{D}mama_{n}.png')).astype(float) for n in('stand','sit')}
def out(name,a,m=None):
    a=a.copy()
    if m is not None:a[...,3]*=m
    ys,xs=np.nonzero(a[...,3]>3);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    Image.fromarray(a[y0:y1,x0:x1].clip(0,255).astype('uint8')).save(f'rig/mm_{name}.png');R[name]=[round(float(v),2) for v in(x0*S+OX,y0*S+OY,(x1-x0)*S,(y1-y0)*S)]
chin=[(195,360),(195,395),(236,452),(292,454),(318,431),(340,436),(355,438),(377,437.5),(396,436.5),(406,433),(430,431.5),(462,430),(481,426.5),(499,421.5),(520,416.5),(541,409),(562,401),(600,385),(700,390)]
a=A['stand'];hm=mask(a.shape,chin+[(700,0),(0,0),(0,360)],.7)
EY=[(375,322,46,33),(540,287,37,36)]
patch=[ell(374,319,60,41,-6),ell(540,287,45,42,-6)]
b=a.copy()
for n,p in zip(('eyeL','eyeR'),patch):
    e=a.copy();e[...,3]=255*N.gaussian_filter(mask(a.shape,p,0),1.5);out(n,e);b=inpaint(b,p,2.2)
b=inpaint(b,[(435,361),(447,362),(460,369),(477,357),(478,351),(491,351),(492,357),(503,362),(507,351),(519,350),(519,363),(507,373),(492,371),(484,367),(463,383),(443,379)],2)
out('head',b,hm)
def body(a,ex):   # everything below the chin; the neck runs on up behind the head
    k=(1-hm)*(1-ex);n=mask(a.shape,[(381,438),(388,424),(430,405),(480,408),(494,422),(484,434),(440,440),(400,440)],1)
    o=a.copy();neck=np.array([222,164,130.]);v=np.clip((a[...,3]/255*k),0,1);o[...,:3]=a[...,:3]*v[...,None]+neck*(1-v[...,None]);o[...,:3]=np.where(n[...,None]>.01,o[...,:3],a[...,:3]);o[...,3]=255*np.maximum(v,n);return o
hem=[(378,1014),(396,1021),(416,1023.5),(430,1019),(456,1024.5),(480,1023),(505,1018),(508,1012),(535,1014),(562,1018)]
feet=mask(a.shape,hem+[(600,1152),(340,1152)])
tl=[(120,650),(277,650),(283,690),(264,735),(254,760),(255,790),(266,806),(252,830),(232,862),(211,896),(120,905)];tm=mask(a.shape,tl)
out('stand',body(a,np.clip(feet+tm,0,1)))
out('tail',bleed(a,tm,[(266,806),(211,896),(240,900),(295,815)]))
fa=mask(a.shape,[(370,1012),(471,1012),(470,1040),(481,1054),(484,1100),(370,1100)]);up=[(396,985),(462,985),(464,1026),(396,1026)]
out('footA',bleed(a,feet*fa,up));out('footB',bleed(a,feet*(1-fa),[(476,985),(528,985),(530,1020),(474,1030)]))
out('sit',body(A['sit'],np.zeros(a.shape[:2])))
R['meta']=[[e[0]*S+OX,e[1]*S+OY,e[2]*S,e[3]*S] for e in EY];R['mouth']=[484*S+OX,360*S+OY];R['neck']=[440*S+OX,428*S+OY];R['tailp']=[240*S+OX,860*S+OY]
r=json.load(open('rig/rig.json'));r['mm']=R;json.dump(r,open('rig/rig.json','w'));print(R)
