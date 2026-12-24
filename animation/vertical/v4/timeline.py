import json,os,re,wave,numpy as np
from pypinyin import pinyin,Style
L=[ # id, who, gap before, text
('s1a','wolf',4.0,'咪搭喵，來陪叔叔玩一個小遊戲！'),('s1b','mita',0.3,'玩什麼遊戲呀？'),('s1c','wolf',0.45,'我們到旁邊沒人的地方玩，這是我們兩個人的秘密，不可以告訴爸爸媽媽喔！'),('s1d','mita',0.4,'為什麼不能告訴爸爸媽媽？'),('s1e','wolf',0.35,'哎呀！不要問那麼多啦！'),
('s2a','mita',1.9,'我不知道這樣好不好，我要先去問媽媽！'),
('s3a','mita',2.2,'媽媽，狼叔叔叫我去沒人的地方玩，還說不能告訴你們。'),('s3b','mama',0.5,'謝謝你告訴媽媽！如果有人叫你做奇怪的事，還要你保守秘密，就要提高警覺喔！'),('s3c','mama',0.4,'不知道該怎麼辦時，先不要答應，離開去找信任的大人幫忙。'),
('s4a','mita',1.9,'有人叫你做奇怪的事，還說不能告訴爸爸媽媽？'),('s4b','mita',0.4,'先不要答應，勇敢離開！'),('s4c','mita',0.4,'記得告訴爸爸媽媽或信任的大人！'),('s4d','mita',0.4,'你不需要保守讓自己害怕的秘密喔！')]
TAIL=2.0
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
