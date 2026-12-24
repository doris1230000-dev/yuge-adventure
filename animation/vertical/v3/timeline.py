import json,os,re,wave,numpy as np
from pypinyin import pinyin,Style
L=[ # id, who, gap before, text   (s1h = 霸霸羊的笑聲)
('s1h','sheep',4.3,'哈哈哈哈！'),('s1a','mita',0.35,'你為什麼笑我？你是不是在嘲笑我？'),('s1b','sheep',0.35,'沒有啦！我只是想到好笑的事情！'),
('s2a','mita',3.6,'你是不是故意弄倒我的？'),('s2b','qq',0.4,'不是啦！我只是走過去，不小心碰到的。'),
('s3q','mita',1.6,'為什麼他們要這樣？'),('s3a','mama',0.45,'有時候，別人的表情或動作，可能讓我們誤會，但不一定是故意的喔！'),('s3b','mama',0.4,'如果不確定，可以先問清楚，也可以說出自己的感受。'),('s3c','mita',0.35,'原來是這樣！'),
('s4a','mita',2.1,'對不起，我剛剛沒有問清楚就生氣了。'),('s4b','qq',0.4,'沒關係，我們一起把積木蓋回來吧！'),
('s5a','mita',3.2,'有時候，別人的舉動可能讓我們產生誤會。'),('s5b','mita',0.35,'不要急著認定別人是故意的，先問清楚、說清楚。'),('s5c','mita',0.35,'好好溝通，才能讓彼此更了解喔！')]
TAIL=1.9
SH={'a':(1,1,0),'o':(.62,.8,1),'e':(.62,1,.1),'i':(.34,1.12,0),'u':(.36,.7,1),'v':(.34,.62,1),'n':(.2,.9,0)}
def shape(ch):
    if ch=='Q':return SH['u']+(0,)
    p=pinyin(ch,style=Style.NORMAL)[0][0];f=pinyin(ch,style=Style.FINALS,strict=False)[0][0] or p
    k='a' if 'a' in f else 'o' if 'o' in f else 'v' if ('v' in f or 'ü' in f) else 'e' if 'e' in f else 'u' if 'u' in f else 'i' if 'i' in f else 'n'
    return SH[k]+((1,) if p[:1] in 'bpmf' else (0,))
isz=lambda c:'\u4e00'<=c<='\u9fff' or c=='Q'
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
