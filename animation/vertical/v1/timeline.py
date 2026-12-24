import json,os,re,wave,numpy as np
from pypinyin import pinyin,Style
L=[ # id, who, gap before, text
('s1n','nar',0.3,'今天，咪搭喵帶著自己最喜歡的新玩具，來到公園玩。'),
('s1b','sheep',0.7,'哇！這個玩具好漂亮！借我玩一下！'),('s1c','mita',0.2,'可是我還想玩耶！'),
('s2a','sheep',0.45,'小氣！借我一下又不會怎麼樣！'),('s2b','mita',0.2,'我還沒玩夠，可以等一下嗎？'),
('s2c','sheep',0.33,'你不給我，我就不跟你玩了！'),('s2d','sheep',0.3,'哼！那我以後都不要跟你當朋友了！'),
('s2e','inner',0.68,'如果我不借他，他真的就不跟我玩了嗎？'),
('s3a','qq',0.75,'咪搭喵，你怎麼了？'),('s3b','mita',0.2,'霸霸羊說，如果我不借他玩具，就不要跟我當朋友。'),
('s3c','qq',0.25,'可是，朋友不應該這樣逼你呀！'),('s3d','qq',0.2,'你有權利決定要不要借玩具喔！'),
('s4a','mita',0.82,'霸霸羊，我喜歡跟大家一起玩。'),('s4b','mita',0.2,'可是，我不想借的時候，你也要尊重我。'),('s4c','mita',0.2,'不能因為我說不，就威脅我喔！'),
('s5a','sheep',0.65,'對不起……我只是很想玩你的玩具。'),('s5b','mita',0.2,'沒關係！你可以先問我，但不能逼我答應。'),
('s5c','qq',0.2,'我們也可以一起玩其他遊戲呀！'),('s5d','sheep',0.22,'好！那我們一起玩！'),
('s6a','mita',1.05,'小朋友，你要記得喔！'),('s6b','mita',0.2,'不想借玩具，可以勇敢說不！'),('s6c','mita',0.25,'真正的朋友，不會因為你拒絕他，就不跟你當朋友喔！')]
TAIL=1.1
SH={'a':(1,1,0),'o':(.62,.8,1),'e':(.62,1,.1),'i':(.34,1.12,0),'u':(.36,.7,1),'v':(.34,.62,1),'n':(.2,.9,0)}
def shape(ch):
    p=pinyin(ch,style=Style.NORMAL)[0][0];f=pinyin(ch,style=Style.FINALS,strict=False)[0][0] or p
    k='a' if 'a' in f else 'o' if 'o' in f else 'v' if ('v' in f or 'ü' in f) else 'e' if 'e' in f else 'u' if 'u' in f else 'i' if 'i' in f else 'n'
    return SH[k]+((1,) if p[:1] in 'bpmf' else (0,))
isz=lambda c:'\u4e00'<=c<='\u9fff'
t=0;out=[]
for id,who,gap,tx in L:
    t+=gap;f=f'voice/{id}.wav';j=f'voice/{id}.json';v=[]
    if os.path.exists(f):
        w=wave.open(f);dur=w.getnframes()/w.getframerate();x=np.frombuffer(w.readframes(-1),'<i2').astype(float)/32768;sr=w.getframerate()
        words=json.load(open(j))   # [[char,start,end],...]
        for c,a,b in words:
            s=x[int(a*sr):max(int(b*sr),int(a*sr)+1)];v.append([a,b,*shape(c),float(np.sqrt((s**2).mean()))])
        m=np.percentile([q[-1] for q in v],80) or 1
        for q in v:q[-1]=round(min(1.15,max(.45,q[-1]/m)),2)
        real=True
    else:
        p=.08
        for c in tx:
            if isz(c):v.append([round(p,3),round(p+.205,3),*shape(c),1.0]);p+=.215
            else:p+=.30 if c in '！？。，' else .22
        dur=p-.1;real=False
    out.append(dict(id=id,who=who,text=tx,start=round(t,3),dur=round(dur,3),v=v,real=real));t+=dur
total=t+TAIL
json.dump(dict(total=round(total,3),lines=out),open('tl.json','w'),ensure_ascii=False)
open('tl.js','w').write('const TL='+open('tl.json').read()+';\n')
print('total',round(total,1),'real',sum(o['real'] for o in out),'/',len(out))
for o in out:print(o['id'],o['start'],o['dur'])
