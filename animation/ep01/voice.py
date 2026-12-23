# raw take(s) -> one wav per line + per-character times. Kid voices: pitch+formant up, same length.
import json,subprocess,wave,sys,numpy as np
SEMI={'mita':2.6,'inner':2.6,'qq':1.6,'sheep':4.2,'nar':0}
takes=json.load(open('voice/takes.json'));tl={l['id']:l for l in json.load(open('tl.json'))['lines']}
isz=lambda c:'\u4e00'<=c<='\u9fff'
for k in takes: # {file, ids, words:[[text,start,end]]}
    W=[]
    for w,a,b in k['words']:
        z=[c for c in w if isz(c)]
        for i,c in enumerate(z):W.append([c,a+(b-a)*i/len(z),a+(b-a)*(i+1)/len(z)])
    p=0
    for id in k['ids']:
        want=[c for c in tl[id]['text'] if isz(c)];got=W[p:p+len(want)];assert [g[0] for g in got]==want,(id,''.join(g[0] for g in got));p+=len(want)
        a=max(0,got[0][1]-.12);b=got[-1][2]+.22
        if p<len(W):b=min(b,W[p][1]-.02)
        r=2**(SEMI[tl[id]['who']]/12);fx='highpass=f=90,loudnorm=I=-17:TP=-2:LRA=9'
        if r!=1:fx=f'aresample=44100,asetrate={int(44100*r)},atempo={1/r:.5f},aresample=44100,'+fx
        if tl[id]['who']=='inner':fx+=',aecho=0.8:0.55:55|95:0.22|0.13'
        subprocess.run(['ffmpeg','-v','error','-y','-ss',f'{a:.3f}','-t',f'{b-a:.3f}','-i',k['file'],'-af',fx,'-ar','44100','-ac','1',f'voice/{id}.wav'],check=True)
        json.dump([[c,round(s-a,3),round(e-a,3)] for c,s,e in got],open(f'voice/{id}.json','w'),ensure_ascii=False);print(id,round(b-a,2))
