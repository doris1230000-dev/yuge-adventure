# script lines, word for word.  | = next caption, / = line break inside a caption
CAP={
2:dict(s1a='咪搭喵！你看！|這是我的新遙控車！',s1b='哇！好漂亮喔！|我也好想要！',s2a='為什麼QQ兔有新玩具，|我卻沒有？',s2b='你是不是很羨慕呢？',s2c='對啊！|我也好想要！',
 s3a='羨慕別人很正常喔！|但是，每個人/都是不一樣的。',s3b='有人有新的玩具，|有人有自己喜歡的東西，|我們不需要拿自己/和別人比較。',s3c='所以我沒有遙控車，|也沒關係嗎？',s3d='當然！你也有很多/屬於自己的幸福呀！',
 s3e='如果真的很想要，|可以慢慢存零用錢，|靠自己的努力買下來喔！',s4a='我也有好多/喜歡的玩具呢！',s5a='每個人都有不一樣的生活/和擁有的東西。',s5b='不需要和別人比較，|也不要覺得/自己比較不好。',s5c='珍惜自己擁有的，|也可以努力實現/自己的願望喔！'),
3:dict(s1h='哈哈哈哈！',s1a='你為什麼笑我？|你是不是在嘲笑我？',s1b='沒有啦！|我只是想到好笑的事情！',s2a='你是不是故意弄倒我的？',s2b='不是啦！我只是走過去，|不小心碰到的。',s3q='為什麼他們要這樣？',
 s3a='有時候，|別人的表情或動作，|可能讓我們誤會，|但不一定是故意的喔！',s3b='如果不確定，|可以先問清楚，|也可以說出自己的感受。',s3c='原來是這樣！',s4a='對不起，|我剛剛沒有問清楚/就生氣了。',s4b='沒關係，|我們一起把積木/蓋回來吧！',
 s5a='有時候，別人的舉動|可能讓我們產生誤會。',s5b='不要急著認定/別人是故意的，|先問清楚、說清楚。',s5c='好好溝通，|才能讓彼此更了解喔！'),
4:dict(s1a='咪搭喵，|來陪叔叔玩一個小遊戲！',s1b='玩什麼遊戲呀？',s1c='我們到旁邊/沒人的地方玩，|這是我們兩個人的秘密，|不可以告訴爸爸媽媽喔！',s1d='為什麼不能/告訴爸爸媽媽？',s1e='哎呀！|不要問那麼多啦！',s2a='我不知道這樣好不好，|我要先去問媽媽！',
 s3a='媽媽，狼叔叔叫我/去沒人的地方玩，|還說不能告訴你們。',s3b='謝謝你告訴媽媽！|如果有人叫你/做奇怪的事，|還要你保守秘密，|就要提高警覺喔！',s3c='不知道該怎麼辦時，|先不要答應，|離開去找/信任的大人幫忙。',
 s4a='有人叫你做奇怪的事，|還說不能告訴爸爸媽媽？',s4b='先不要答應，|勇敢離開！',s4c='記得告訴爸爸媽媽/或信任的大人！',s4d='你不需要保守/讓自己害怕的秘密喔！')}
import json,sys,os,subprocess
isz=lambda c:'\u4e00'<=c<='\u9fff' or c=='Q'
def plan(n,d):
    T=json.load(open(d+'/tl.json'));L=T['lines'];out=[]
    assert set(CAP[n])=={l['id'] for l in L}
    for q,l in enumerate(L):
        s=CAP[n][l['id']];assert s.replace('|','').replace('/','')==l['text'],(s,l['text'])
        assert len(l['v'])==sum(map(isz,l['text'])),(l['id'],len(l['v']))
        P=s.split('|');k=0;st=[]
        for p in P:st.append(l['start']+l['v'][k][0]);k+=sum(map(isz,p))
        st[0]=l['start']-.04;nx=L[q+1]['start']-.06 if q+1<len(L) else T['total']-1.0
        for i,p in enumerate(P):out.append(dict(t0=round(max(0,st[i]-.03),3),t1=round(st[i+1]-.03 if i+1<len(P) else min(l['start']+l['dur']+.3,nx),3),lines=p.split('/')))
    return out
if __name__=='__main__':
    n=int(sys.argv[1]);d=sys.argv[2];os.makedirs(d+'/cap',exist_ok=True);O=plan(n,d);json.dump(O,open(d+'/cap/plan.json','w'),ensure_ascii=False)
    print(n,len(O),'captions, shortest',min(o['t1']-o['t0'] for o in O),'longest line',max(len(x) for o in O for x in o['lines']))
