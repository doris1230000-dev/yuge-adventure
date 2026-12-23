import json,wave,os,numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
SR=44100;TL=json.load(open('tl.json'));LN={l['id']:l for l in TL['lines']};S=lambda i:LN[i]['start'];E=lambda i:LN[i]['start']+LN[i]['dur']
tot=TL['total'];N=int(tot*SR)+SR;rng=np.random.default_rng(5);mus=np.zeros((N,2));sfx=np.zeros((N,2))
def add(b,t,s,g=1,pan=0):
    i=int(t*SR)
    if i<0 or i>=N:return
    s=s[:N-i];b[i:i+len(s),0]+=s*g*np.sqrt((1-pan)/2)*1.2;b[i:i+len(s),1]+=s*g*np.sqrt((1+pan)/2)*1.2
f=lambda m:440*2**((m-69)/12);tt=lambda d:np.arange(int(d*SR))/SR
def box(m,d=1.8):t=tt(d);w=f(m);return (np.sin(2*np.pi*w*t)*np.exp(-3.2*t)+.35*np.sin(2*np.pi*3.99*w*t)*np.exp(-9*t)+.14*np.sin(2*np.pi*9.1*w*t)*np.exp(-22*t))*np.minimum(1,t*400)
def piano(m,d=2.4):
    t=tt(d);w=f(m);o=sum(a*np.sin(2*np.pi*w*k*(1+.0004*k*k)*t)*np.exp(-(1.5+.75*k)*t) for k,a in((1,1),(2,.5),(3,.24),(4,.12),(5,.07)));return o*np.minimum(1,t*180)*.8
_c={}
def pluck(m,d=1.1):
    if (m,d) in _c:return _c[m,d]
    n=int(SR/f(m));b=rng.uniform(-1,1,n);b=np.convolve(b,np.ones(5)/5,'same');o=np.zeros(int(d*SR));L=len(o);o[:n]=b
    k=n
    while k<L:
        e=min(k+n,L);p=o[k-n:k];q=np.roll(p,1);
        if k>n:q[0]=o[k-n-1]
        o[k:e]=(.996*(.5*p+.5*q))[:e-k];k=e
    o*=np.minimum(1,(d-tt(d)[:L])*12);_c[m,d]=o*1.1;return _c[m,d]
def pad(ms,d):
    t=tt(d+.8);o=0
    for m in ms:
        for dt in(-.05,.04):
            w=f(m+dt);o=o+sum(np.sin(2*np.pi*w*k*t+k*dt*30)/k**1.9 for k in(1,2,3,4))
    return o/len(ms)*np.minimum(1,t/.7)*np.minimum(1,np.maximum(0,(d+.8-t))/.8)*.32
CH={'C':(48,[60,64,67]),'G':(43,[59,62,67]),'Am':(45,[60,64,69]),'F':(41,[60,65,69]),'Dm':(50,[62,65,69]),'E':(40,[59,64,68]),'Em':(52,[59,64,67])}
k1=5.75;cut2=E('s1b')+1.3;k2=cut2+3.75;cut3=E('s2b')+1.3;cut4=E('s3c')+1.35;cut4b=E('s4b')+.75;cut5=S('s5a')-1.9
SEC=[(0,k1,112,['C','F','G','C'],'joy'),(k1+.9,cut2,76,['Am','F','C','G'],'tender'),(cut2,k2,108,['C','F','G','C'],'joy'),(E('s2a')-.05,cut3,72,['Am','F','C','G'],'tender'),(cut3,S('s3c')-.3,76,['F','C','Dm','G','F','G','C','C'],'warm'),
(S('s3c')-.3,cut4,92,['C','G','Am','F'],'happy'),(cut4,S('s4b')-.3,72,['F','C','Dm','G'],'tender'),(S('s4b')-.3,cut5,116,['C','F','G','C','Am','F','G','C'],'joy'),(cut5,tot,84,['C','G','Am','F','C','F','G','C'],'end')]
MEL={'happy':[[76,0,79,76],[74,0,71,74],[72,76,81,0],[79,77,76,74]],'joy':[[84,79,76,79],[81,0,84,81],[83,79,86,0],[84,0,79,76]],'warm':[[69,0,72,0],[76,0,74,72],[74,0,77,0],[79,0,74,0]],'brave':[[67,72,76,0],[74,0,79,0],[76,0,81,79],[77,0,81,0]],'end':[[76,0,79,0],[74,0,71,0],[72,0,76,0],[77,76,74,0]],'tender':[[72,0,0,69],[67,0,72,0],[74,0,0,77],[74,0,71,0]],'sad':[[76,0,0,72],[69,0,0,0],[67,0,72,0],[71,0,0,0]]}
for a,b,bpm,ch,md in SEC:
    bt=60/bpm;n=max(1,int(round((b-a)/(4*bt))));bt=(b-a)/(4*n)
    for i in range(n):
        t0=a+i*4*bt;last=md=='end' and i==n-1;c='C' if last else ch[i%len(ch)];bs,tr=CH[c];pan=lambda:rng.uniform(-.4,.4)
        g=.8+.2*(i%2)
        if last:
            add(mus,t0,pad(tr+[72],4*bt),.5);[add(mus,t0+k*.13,box(m,3),.26,pan()) for k,m in enumerate([60,67,72,76,79,84])];add(mus,t0,piano(48,3),.25);continue
        if md in('happy','joy','end','brave'):
            add(mus,t0,pad(tr,4*bt),.34);pat=[0,1,2,1,0,1,2,1]
            for k in range(8):
                if md in('end',) and k%2:continue
                add(mus,t0+k*bt/2+rng.uniform(0,.008),pluck(tr[pat[k]]+(12 if md=='joy' and k%4==3 else 0)),.20*g,pan())
            for k in(0,2):add(mus,t0+k*bt,pluck(bs+(7 if k and c!='E' else 0),1.4),.34)
            for k,m in enumerate(MEL[md][i%4]):
                if m:add(mus,t0+k*bt,box(m) if md!='brave' else piano(m,1.8),.20 if md!='brave' else .22,.15)
            if md=='joy':
                for k in range(8):
                    q=tt(.05);add(mus,t0+k*bt/2,rng.normal(0,1,len(q))*np.exp(-q*110),.035 if k%2 else .06,.3)
        elif md=='tense':
            for k,m in enumerate([bs,None,tr[0],bs,None,tr[1],bs+1 if i%2 else bs,None]):
                if m:add(mus,t0+k*bt/2,pluck(m,.35),.36,pan())
            add(mus,t0,pad([bs+12,tr[0]],4*bt),.22);
            if i%2:add(mus,t0+3*bt,box(tr[2]+12,.6),.10,.3)
        else:
            add(mus,t0,pad([bs+12]+tr,4*bt),.46)
            for k,m in enumerate([bs+12,tr[0],tr[1],tr[2]]):add(mus,t0+k*bt*(1 if md=='sad' else .5),piano(m),.17,pan())
            for k,m in enumerate(MEL[md][i%4]):
                if m:add(mus,t0+k*bt,piano(m) if md!='warm' else box(m,2.2),.24 if md!='warm' else .2,.1)
def band(x,lo,hi):return sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),x)
def step(t,g=.3):q=tt(.12);add(sfx,t,band(rng.normal(0,1,len(q))*np.exp(-q*45),200,1500)+.7*np.sin(2*np.pi*95*q)*np.exp(-q*40),g,rng.uniform(-.2,.2))
def bird(t,g=.05,p=.5):
    for k in range(rng.integers(2,5)):
        q=tt(.09);w=rng.uniform(2700,3600);add(sfx,t+k*.13,np.sin(2*np.pi*(w*q+2600*q*q*rng.choice([-1,1])))*np.sin(np.pi*q/.09),g,p)
def whoosh(t,d=.9,g=.10):q=tt(d);add(sfx,t,band(rng.normal(0,1,len(q)),400,2600)*np.sin(np.pi*q/d)**2,g)
def spark(t,g=.10):[add(sfx,t+k*.07,box(m,1),g,.3*(-1)**k) for k,m in enumerate([84,88,91,96])]
def motor(a,b,g=.05):
    q=tt(b-a);fr=150+30*np.sin(2*np.pi*.8*q)+8*np.sin(2*np.pi*11*q);ph=2*np.pi*np.cumsum(fr)/SR;v=np.sin(ph)+.5*np.sin(2*ph)+.3*np.sin(3*ph);add(sfx,a,band(v,120,1800)*np.minimum(1,q/.25)*np.minimum(1,(b-a-q)/.4),g)
def tock(t,m=79,g=.3):q=tt(.16);add(sfx,t,np.sin(2*np.pi*f(m)*q)*np.exp(-q*42)+.5*np.sin(2*np.pi*f(m)*2.7*q)*np.exp(-q*70),g,rng.uniform(-.2,.2))
def clink(t,g=.16):
    for k,(m,d) in enumerate([(100,0),(107,.05),(103,.13)]):q=tt(.7);add(sfx,t+d,(np.sin(2*np.pi*f(m)*q)+.4*np.sin(2*np.pi*f(m)*2.76*q))*np.exp(-q*9),g*(1-.25*k),.15)
def honk(t):
    for d in(0,.17):q=tt(.12);add(sfx,t+d,(np.sin(2*np.pi*520*q)+np.sin(2*np.pi*655*q)+.3*np.sin(2*np.pi*1040*q))*np.sin(np.pi*q/.12)**.5,.045)
def crash(t):
    for k in range(11):
        d=[0,.09,.2,.3,.37,.46,.55,.66,.76,.9,1.02][k];tock(t+d,[74,69,77,71,66,79,72,68,75,70,73][k],.34*(1-k*.06))
        q=tt(.05);add(sfx,t+d,rng.normal(0,1,len(q))*np.exp(-q*90),.05*(1-k*.06),rng.uniform(-.3,.3))
def boing(t):q=tt(.32);fr=300+260*np.exp(-q*9)*np.cos(q*50);add(sfx,t,np.sin(2*np.pi*np.cumsum(fr)/SR)*np.exp(-q*9),.10)
def plop(t,p=0):w=tt(.14);add(sfx,t,np.sin(2*np.pi*(500*w+2600*w*w))*np.sin(np.pi*w/.14),.10,p)
for k,d in enumerate((.55,.7,.85,1.0,1.15,1.35,1.6)):tock(d+.36,72+[0,2,4,5,7,9,12][k],.22)
spark(1.95,.10)
for k in range(4):step(3.75+k*.476,.12)
crash(k1+.05);boing(k1+.12)
plop(S('s1b')+LN['s1b']['v'][6][0]);spark(E('s1b')-.4,.05)
for k,d in enumerate((-.9,-.7,-.5,.35,.8,1.3,1.95)):
    if cut2+d+.36>cut2:tock(cut2+d+.36,72+[0,2,4,5,7,9,12][k],.26)
spark(cut2+2.4,.10)
for k in range(9):step(cut2+1.7+k*.22,.12)
crash(k2+.05);boing(k2+.12)
A=lambda i,n:S(i)+LN[i]['v'][n][0]
for i,n,p in(('s3a',3,-.3),('s3a',11,.3),('s3b',5,-.3),('s3b',12,.3),('s5a',8,-.3),('s5b',12,-.3),('s5b',16,.3)):plop(A(i,n),p)
spark(S('s3c')+.02,.12);plop(S('s5c')+.35)
for k in range(11):step(cut4+.3+k*.2,.11)
spark(S('s4b')+.4,.07)
for k,d in enumerate((.55,1.0,1.45,2.0,2.5,3.1,3.8)):tock(cut4b+d+.36,72+[0,2,4,5,7,9,12][k],.3)
spark(cut4b+4.1,.12);spark(E('s5c')+.15,.11)
for a_ in(3.4,cut2,cut3,cut4,cut4b,cut5):whoosh(a_-.1,g=.07)
air=band(rng.normal(0,1,N),250,900)*.010;sfx[:,0]+=air;sfx[:,1]+=np.roll(air,900)
q=tt(1.7);ir=np.stack([band(rng.normal(0,1,len(q)),250,5000)*np.exp(-q*3.6) for _ in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
wet=np.stack([fftconvolve(mus[:,c],ir[:,c])[:N] for c in(0,1)],1);mus=mus*.85+wet*.34
sw=np.stack([fftconvolve(sfx[:,c],ir[:,c])[:N] for c in(0,1)],1);sfx=sfx+sw*.12
vo=np.zeros(N);du=np.zeros(N)
for l in TL['lines']:
    p=f"voice/{l['id']}.wav";i=int(l['start']*SR)
    if os.path.exists(p):
        w=wave.open(p);v=np.frombuffer(w.readframes(-1),'<i2')/32768;v=v[:N-i];vo[i:i+len(v)]+=v;du[max(0,i-int(.15*SR)):i+len(v)]=1
k=int(.5*SR);du=np.convolve(du[::50],np.ones(k//50)/(k//50),'same').repeat(50)[:N];du=np.pad(du,(0,N-len(du)))
mus*=.17/np.sqrt((mus**2).mean())*.52;m=mus*(1-.77*du)[:,None]+sfx*(1-.65*du)[:,None]*.9+vo[:,None]*.95
fd=np.ones(N);e=int(tot*SR);fd[e-int(1.6*SR):e]=np.linspace(1,0,int(1.6*SR));fd[e:]=0;m*=fd[:,None];m=np.tanh(m*1.02);m*=.93/max(.93,abs(m).max())
w=wave.open('mix.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((m[:e]*32767).astype('<i2').tobytes());w.close()
for a,b,_,_,md in SEC:print(md,round(a,1),round(b,1),'rms %.3f'%np.sqrt((m[int(a*SR):int(b*SR)]**2).mean()))
