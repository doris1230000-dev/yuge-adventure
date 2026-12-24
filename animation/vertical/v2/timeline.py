import json,os,re,wave,numpy as np
from pypinyin import pinyin,Style
L=[ # id, who, gap before, text
('s1a','qq',2.9,'咪搭喵！你看！這是我的新遙控車！'),('s1b','mita',0.35,'哇！好漂亮喔！我也好想要！'),
('s2a','mita',1.9,'為什麼QQ兔有新玩具，我卻沒有？'),('s2b','mama',0.75,'你是不是很羨慕呢？'),('s2c','mita',0.25,'對啊！我也好想要！'),
('s3a','mama',1.0,'羨慕別人很正常喔！但是，每個人都是不一樣的。'),('s3b','mama',0.35,'有人有新的玩具，有人有自己喜歡的東西，我們不需要拿自己和別人比較。'),
('s3c','mita',0.3,'所以我沒有遙控車，也沒關係嗎？'),('s3d','mama',0.3,'當然！你也有很多屬於自己的幸福呀！'),('s3e','mama',0.4,'如果真的很想要，可以慢慢存零用錢，靠自己的努力買下來喔！'),
('s4a','mita',1.45,'我也有好多喜歡的玩具呢！'),
('s5a','mita',1.2,'每個人都有不一樣的生活和擁有的東西。'),('s5b','mita',0.3,'不需要和別人比較，也不要覺得自己比較不好。'),('s5c','mita',0.3,'珍惜自己擁有的，也可以努力實現自己的願望喔！')]
TAIL=1.8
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
