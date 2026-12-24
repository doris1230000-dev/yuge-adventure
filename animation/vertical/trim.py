# tighter voice for the short vertical cut: trim pauses inside a line, then speed up a little (pitch kept)
import json,sys,subprocess,wave,numpy as np,os
src,dst,tempo,keep=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]);SR=44100;H=441;tot0=tot1=0
os.makedirs(dst+'/voice',exist_ok=True)
def rd(f):
    w=wave.open(f);return np.frombuffer(w.readframes(-1),'<i2')/32768
def wr(f,z):
    w=wave.open(f,'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((z.clip(-1,1)*32767).astype('<i2').tobytes());w.close()
for l in json.load(open(src+'/tl.json'))['lines']:
    id=l['id'];x=rd(f'{src}/voice/{id}.wav');W=json.load(open(f'{src}/voice/{id}.json'))
    n=len(x)//H;r=np.sqrt((x[:n*H].reshape(n,H)**2).mean(1));q=r<10**(-36/20);cuts=[];i=0
    while i<n:
        if q[i]:
            j=i
            while j<n and q[j]:j+=1
            k=.04 if i==0 else .09 if j==n else keep
            if (j-i)*.01>k+.02:
                a=i*.01+(0 if i==0 else k*.6);b=j*.01-(.04 if i==0 else 0 if j==n else k*.4);b=len(x)/SR if j==n else b
                cuts.append((a,b))
            i=j
        else:i+=1
    out=[];p=0
    for a,b in cuts:out.append(x[int(p*SR):int(a*SR)]);p=b
    out.append(x[int(p*SR):]);y=None;F=int(.006*SR)
    for s in out:
        if not len(s):continue
        s=s.copy();m=min(F,len(s)//2)
        if m:s[:m]*=np.linspace(0,1,m);s[-m:]*=np.linspace(1,0,m)
        y=s if y is None else np.r_[y,s]
    mp=lambda t:(t-sum(max(0,min(t,b)-a) for a,b in cuts))/tempo
    wr('_t.wav',y)
    z=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','_t.wav','-af',f'atempo={tempo}','-f','s16le','-'],capture_output=True,check=True).stdout,'<i2')/32768
    wr(f'{dst}/voice/{id}.wav',z);json.dump([[c,round(mp(a),3),round(max(mp(b),mp(a)+.04),3)] for c,a,b in W],open(f'{dst}/voice/{id}.json','w'),ensure_ascii=False)
    tot0+=len(x)/SR;tot1+=len(z)/SR;print(id,round(len(x)/SR,2),'->',round(len(z)/SR,2),end=' | ')
print('\nspeech',round(tot0,1),'->',round(tot1,1))
