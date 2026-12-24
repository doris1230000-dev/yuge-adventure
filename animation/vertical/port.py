import re,shutil,sys,os
from PIL import Image
class P:
    def __init__(s,src,dst):s.t=open(src).read();s.d=dst
    def __call__(s,a,b,n=1):
        c=s.t.count(a);assert c==n,(c,a[:90]);s.t=s.t.replace(a,b);return s
    def cut(s,a,b,new):
        i=s.t.index(a);j=s.t.index(b,i);s.t=s.t[:i]+new+s.t[j:];return s
    def save(s):open(s.d,'w').write(s.t)
def common(n):
    e,v=f'ep{n}/',f'v{n}/'
    P(e+'engine.js',v+'engine.js')('const W=1920,H=1080,','const W=1080,H=1920,').save()
    P(e+'bg.js',v+'bg.js')('x.drawImage(LAY.sky,-1200-c.X*.06+dr*.3,-700-c.Y*.25)','x.drawImage(LAY.sky,-1700-c.X*.06+dr*.3,-1080-c.Y*.25,3600,1650)').save()
    P(e+'build.py',v+'build.py')('width=1920 height=1080','width=1080 height=1920').save()
    P(e+'verify.py',v+'verify.py').save() if os.path.exists(e+'verify.py') else shutil.copy('ep4/verify.py',v+'verify.py')
    for f in ('frames.sh','fin.sh','make.sh','shot.js','cap.js'):shutil.copy('ep4/'+f,v+f)
    P('ep4/frames.sh',v+'frames.sh')('scale=600:-1','scale=330:-1').save()
    P('ep4/fin.sh',v+'fin.sh')('fps=1/1.95,scale=480:-1,tile=6x7','fps=1/1.5,scale=250:-1,tile=10x4').save()
    for k in('living','bed','class','party'):
        if os.path.exists(f'{e}bg/bg_{k}.webp'):shutil.copy(f'vp/bg/bg_{k}.webp',f'{v}bg/bg_{k}.webp')
    shutil.copy(f'vp/bg/title{n}.png',v+'bg/bg_title.png');g=Image.open(e+'bg/bg_grain.jpeg').transpose(Image.ROTATE_90);g.save(v+'bg/bg_grain.jpeg',quality=95)
def gaps(n,g,tail):
    p=P(f'ep{n}/timeline.py',f'v{n}/timeline.py');it=iter(g);h,r=p.t.split('TAIL=',1);k=[0]
    h=re.sub(r"(\('s\w+','\w+',)([\d.]+),",lambda m:(k.__setitem__(0,k[0]+1),m[1]+str(next(it))+',')[1],h);assert k[0]==len(g),k
    p.t=h+'TAIL='+str(tail)+r[r.index('\n'):];p.save()
