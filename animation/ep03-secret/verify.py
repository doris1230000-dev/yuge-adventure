import json,subprocess,sys,numpy as np
ld=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout,'<i2')/32768
x=ld(sys.argv[1]);print('peak',abs(x).max())
for l in json.load(open('tl.json'))['lines']:
    v=ld(f"voice/{l['id']}.wav");a=int(l['start']*16000)-3200;s=x[a:a+len(v)+6400];n=1<<20
    c=np.fft.irfft(np.fft.rfft(s,n)*np.conj(np.fft.rfft(v,n)),n)[:6400];k=int(c.argmax());g=c[k]/(v@v);r=s[k:k+len(v)]-g*v
    print(l['id'],round((k-3200)/16,1),round(float(20*np.log10(g*v.std()/r.std())),1),end=' | ')
