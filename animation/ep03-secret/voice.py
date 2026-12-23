# raw takes -> one wav per line + per-character times. Kid voices: pitch+formant up, same length.
import json,subprocess,wave,re,numpy as np
SEMI={'mita':2.6,'inner':2.6,'qq':2.5,'sheep':5,'nar':0,'mama':0,'wolf':0}
takes=json.load(open('voice/takes.json'));tl={l['id']:l for l in json.load(open('tl.json'))['lines']}
isz=lambda c:'\u4e00'<=c<='\u9fff' or c=='Q';SR=44100;H=441
def load(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True,check=True).stdout,'<i2')/32768
def segs(x,gap):  # speech regions (s) split at silences longer than gap
    n=len(x)//H;r=np.sqrt((x[:n*H].reshape(n,H)**2).mean(1));on=np.flatnonzero(r>10**(-40/20));out=[[on[0],on[0]]]
    for i in on:
        if i-out[-1][1]>gap*100:out.append([i,i])
        out[-1][1]=i
    return [(a/100,(b+1)/100) for a,b in out if b-a>5]
for k in takes:
    x=load(k['file']);S=k.get('segs') or segs(x,.75);assert len(S)==len(k['ids']),(k['file'],S)
    W=[]
    for w,a,b in k['words']:
        z=[c for c in w if isz(c)];W+=[[c,a+(b-a)*i/len(z),a+(b-a)*(i+1)/len(z)] for i,c in enumerate(z)]
    p=0
    for id,(s,e) in zip(k['ids'],S):
        ph=[q for q in re.split('[^\u4e00-\u9fffQ]+',tl[id]['text']) if q];n=sum(map(len,ph));g=W[p:p+n];p+=n
        assert [q[0] for q in g]==list(''.join(ph)),(id,g)
        y=x[int(s*SR):int(e*SR)];sub=None
        for gp in(.12,.16,.2,.25,.3):
            q=segs(y,gp)
            if len(q)==len(ph):sub=[(s+a,s+b) for a,b in q];break
        parts=[(ph,)] and (list(zip(ph,sub)) if sub else [(''.join(ph),(s,e))]);o=0;T=[]
        for q,(a,b) in parts:
            h=g[o:o+len(q)];o+=len(q);w=[max(.09,min(.42,v[2]-v[1])) for v in h];c=np.r_[0,np.cumsum(w)]/sum(w)*(b-a)+a
            T+=[[v[0],c[i],c[i+1]] for i,v in enumerate(h)]
        if k.get('exact') or not sub:T=[[c,a,b] for c,a,b in g]
        a0=max(0,s-.08);b0=min(len(x)/SR,e+.18);r=2**(SEMI[tl[id]['who']]/12)
        fx=[f'atrim={a0:.3f}:{b0:.3f}','asetpts=N/SR/TB']
        if r!=1:fx+=[f'asetrate={int(SR*r)}',f'atempo={1/r:.5f}',f'aresample={SR}']
        fx+=['highpass=f=85']
        z=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',k['file'],'-af','aresample=44100,'+','.join(fx),'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True,check=True).stdout,'<i2')/32768
        v=np.abs(z)>.01;z=z*(10**(-17/20)/np.sqrt((z[v]**2).mean()));z=np.where(np.abs(z)>.7,np.sign(z)*(.7+.25*np.tanh((np.abs(z)-.7)/.25)),z)
        f=int(.02*SR);z[:f]*=np.linspace(0,1,f);z[-f:]*=np.linspace(1,0,f)
        if tl[id]['who']=='inner':
            z=np.r_[z,np.zeros(int(.35*SR))];d=z.copy()
            for ms,am in((60,.3),(130,.2),(230,.12)):q=int(ms*SR/1000);d[q:]+=z[:-q]*am
            z=d*.85
        w=wave.open(f'voice/{id}.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((z.clip(-1,1)*32767).astype('<i2').tobytes());w.close()
        json.dump([[c,round(float(a-a0),3),round(float(b-a0),3)] for c,a,b in T],open(f'voice/{id}.json','w'),ensure_ascii=False)
        print(id,round(len(z)/SR,2),'phrases',len(ph),'ok' if sub else 'whole')
