#!/usr/bin/env python3
"""第四階段整合：對原始 index.html（React 打包檔）做最小、可追蹤的字串修補。
用法：python3 patch_bundle.py <原始index.html> <輸出index.html> [--preview]
每個修補的 old 字串必須在原檔中「剛好出現一次」，否則中止（避免誤改）。
"""
import os, sys

def esc(s):
    # 原打包檔中的中文都是 \\uXXXX 形式
    out = []
    for c in s:
        o = ord(c)
        if o < 128:
            out.append(c)
        elif o > 0xFFFF:  # emoji 等需拆成 surrogate pair
            o -= 0x10000
            out.append('\\u%04X\\u%04X' % (0xD800 + (o >> 10), 0xDC00 + (o & 0x3FF)))
        else:
            out.append('\\u%04X' % o)
    return ''.join(out)

PATCHES = [
    # 商店：紅色藥水（購買交給 window.BravePotion，金幣扣款、道具另存）
    ('potion',
     '},v.key)),r.crown?',
     '},v.key)),(0,d.jsxs)("button",{className:"shop-cell",type:"button",onClick:()=>{window.BravePotion&&window.BravePotion.buy()},children:[(0,d.jsx)("img",{className:"pack-ico",src:"stage4/img/potion_red.webp",alt:""}),(0,d.jsx)("span",{className:"pack-name",children:"紅色藥水 +100HP"}),(0,d.jsx)("b",{className:"shop-price",children:"100 金幣"})]},"potion"),r.crown?'),
    # 1) 冰霜山谷最東邊新增「前往第四階段」的門；新增第四區（氣球尋物挑戰）
    ('zone',
     # 冰霜山谷＝第四階段：移除原本的野生怪獸與長老，改放 8 個氣球關卡（保留回城堡的門與寶箱）
     '{id:"w1",kind:"wild",x:.16,y:.58,label:""},{id:"w2",kind:"wild",x:.27,y:.58,label:""},{id:"w3",kind:"wild",x:.38,y:.58,label:""},{id:"chest",kind:"chest",x:.49,y:.58,label:"寶箱"},{id:"w4",kind:"wild",x:.6,y:.58,label:""},{id:"w5",kind:"wild",x:.71,y:.58,label:""},{id:"w6",kind:"wild",x:.82,y:.58,label:""},{id:"sign",kind:"sign",x:.94,y:.58,label:"更多地區還在雲的後面。先把這四座地方的朋友找齊吧！"}]}]',
     '{id:"f1",kind:"findit",x:.15,y:.58,label:"初級1"},'
     '{id:"f2",kind:"findit",x:.25,y:.58,label:"初級2"},'
     '{id:"f3",kind:"findit",x:.35,y:.58,label:"初級3"},'
     '{id:"f4",kind:"findit",x:.45,y:.58,label:"中級1"},'
     '{id:"chest",kind:"chest",x:.53,y:.58,label:"寶箱"},'
     '{id:"f5",kind:"findit",x:.61,y:.58,label:"中級2"},'
     '{id:"f6",kind:"findit",x:.71,y:.58,label:"中級3"},'
     '{id:"f7",kind:"findit",x:.8,y:.58,label:"進階"},'
     '{id:"f8",kind:"findit",x:.86,y:.58,label:"高級"},'
     '{id:"f9",kind:"findit",x:.92,y:.58,label:"森林龍"},'
     '{id:"sky",kind:"skyisle",x:.98,y:.58,label:"天空之島"}]},'
     '{id:"balloon",name:"冰霜山谷・氣球廣場",line:"彩色氣球從天空飄下來",bg:s2("/game/zone-title.jpg"),spots:['
     '{id:"west",kind:"gate",x:.05,y:.58,to:"frost",label:"回冰霜山谷"}]}]'),
    # 1b) 冰霜山谷就是第四階段：在地圖上加上氣球裝飾
    # 2) 地區門的魔王檢查：冰霜山谷沒有魔王，前往第四階段不被擋（沿用「到得了冰霜山谷」的原有進度）
    ('gate',
     '&&!v.bossDefeated?.[v.zone]){J(',
     '&&!v.bossDefeated?.[v.zone]&&k.to!=="balloon"){J('),
    # 3) 點地圖上的氣球關卡 → 開啟第四階段
    ('spot',
     'j(k.label);return}if(k.kind==="chest"){',
     'j(k.label);return}if(k.kind==="findit"){at("tap"),window.BraveStage4&&window.BraveStage4.open(k.label);return}if(k.kind==="skyisle"){at("tap"),window.BraveSky&&window.BraveSky.open();return}if(k.kind==="chest"){'),
    # 4) 地圖圖示 / 名牌 / 按鈕文字
    ('icon',
     '(0,d.jsx)("i",{className:"signboard",children:k.kind==="sign"?"長老":',
     '(0,d.jsx)("i",{className:"signboard"+(k.kind==="findit"?" s4-sign":""),children:k.kind==="skyisle"?"☁️":k.kind==="findit"?(window.BraveStage4&&window.BraveStage4.isLocked(k.label)?"🔒":k.label==="森林龍"?"🐉":"🎈"):k.kind==="sign"?"長老":'),
    ('nametag',
     'a.kind==="sign"?"長老":a.kind==="boss"?"魔法龍王":Aa(a.to??"dawn").name}',
     'a.kind==="skyisle"?"天空之島":a.kind==="findit"?(window.BraveStage4?window.BraveStage4.tag(a.label):"氣球・"+a.label):a.kind==="sign"?"長老":a.kind==="boss"?"魔法龍王":Aa(a.to??"dawn").name}'),
    ('action',
     'a.kind==="sign"?"聽故事":"前往":"往前走"}',
     'a.kind==="skyisle"?"前往":a.kind==="findit"?"挑戰":a.kind==="sign"?"聽故事":"前往":"往前走"}'),
    # 5) 第四區地圖背景加上氣球裝飾層
    ('sky',
     '(0,d.jsx)("img",{className:"world-bg",src:pi.bg,alt:"",style:{objectPosition:`${28+r.x*44}% 62%`}}),',
     '(0,d.jsx)("img",{className:"world-bg",src:pi.bg,alt:"",style:{objectPosition:`${28+r.x*44}% 62%`}}),(pi.id==="frost"||pi.id==="balloon")&&(0,d.jsx)("div",{className:"s4-sky","aria-hidden":!0}),'),
    # 6) 對外介面：第四階段模組沿用正式存檔、怪獸資料、公式、獎勵彈窗、音效
    ('api',
     'function Rg(k){let v=ht.current;',
     'window.__braveApi={get:()=>ht.current,set:k=>Bt(k),toast:k=>{window.__braveToast&&window.__braveToast(k)||J(k)},reward:(k,v)=>ui(k,v),sfx:k=>at(k),attack:()=>Ag(),unlock:()=>di(),muted:()=>!!wn,toMap:()=>gt("map"),screen:()=>Nr.current,goZone:k=>Rg(k),'
     'kt,Kt,k2,gg,Vc,pg,Pa,hg,img:wt,banks:{stage1:rg.map(t=>({id:t.id,en:t.en,zh:t.zh,img:eg(t.img)})),stage2:vn,stage3:c2}};'
     'function Rg(k){let v=ht.current;'),
    # 7) 英文第 1–3 階段每次作答 → 同步寫入個人化錯題紀錄（不改變原本流程）
    ('wordlog',
     'if(lg(v.q,k),k!==v.q.answer){',
     'if(lg(v.q,k),window.__braveWordLog&&window.__braveWordLog(v.q,k,f2),k!==v.q.answer){'),
    # 10) 怪獸可以重複捕捉（魔法龍王仍不可捕捉）：捕捉按鈕條件與 rd() 不再排除「已擁有」
    ('catchbtn',
     'C=r.balls>0&&r.mons[w.foe]==null&&',
     'C=r.balls>0&&w.foe!=="magicdragon"&&'),
    ('catchrule',
     'v.balls<=0||v.mons[k.foe]!=null||k.foe==="magicdragon"',
     'v.balls<=0||k.foe==="magicdragon"'),
    # 11) 每次捕捉成功 → 累積同種怪獸數量（滿 5 隻取得進化資格）
    ('catchcount',
     'at("catch"),na({...S,phase:"caught"',
     'window.__braveCatch&&window.__braveCatch(S.foe),at("catch"),na({...S,phase:"caught"'),
]

INJECT_HEAD = '<link rel="stylesheet" href="stage4/stage4.css?v=2">'
INJECT_HEAD5 = '<link rel="stylesheet" href="stage5/stage5.css?v=2"><link rel="stylesheet" href="stage6/stage6.css?v=2"><link rel="stylesheet" href="stage7/stage7.css"><link rel="stylesheet" href="stage8/stage8.css?v=2"><link rel="stylesheet" href="worldmap/worldmap.css?v=2"><link rel="stylesheet" href="wordcard/wordcard.css?v=4"><link rel="stylesheet" href="skychest/skychest.css">'
INJECT_BODY = '<script src="stage4/stage4.js?v=7"></script>'
INJECT_BODY5 = '<script src="words/newwords.js?v=3"></script><script src="skychest/skychest.js?v=3"></script><script src="stage5/stage5.js?v=4"></script><script src="stage6/stage6.js?v=6"></script><script src="stage7/stage7.js?v=6"></script><script src="stage8/stage8.js?v=4"></script><script src="worldmap/worldmap.js?v=5"></script><script src="wordcard/wordcard.js?v=7"></script>'
PREVIEW_HEAD = '<script src="stage4/preview.js"></script>'

# 家長測試專區（網址 /parent/）：地圖關卡全開放。
# 跟正式遊戲同一個網域，所以存檔一律加上前綴 brave-parent:，絕不會讀寫到孩子的正式存檔。
PARENT_TOP = ('<script>(function(){var P="brave-parent:",S=Storage.prototype,g=S.getItem,s=S.setItem,r=S.removeItem,k=S.key,c=S.clear;'
    'function L(t){try{return t===window.localStorage}catch(e){return false}}'
    'S.getItem=function(x){return g.call(this,L(this)?P+x:x)};'
    'S.setItem=function(x,v){return s.call(this,L(this)?P+x:x,v)};'
    'S.removeItem=function(x){return r.call(this,L(this)?P+x:x)};'
    'S.clear=function(){if(!L(this))return c.call(this);for(var i=this.length-1;i>=0;i--){var n=k.call(this,i);if(n&&n.indexOf(P)===0)r.call(this,n)}};'
    'window.BRAVE_PARENT_ZONE=1})()</script>'
    '<base href="../">')
PARENT_HEAD = ('<script>window.BRAVE_PREVIEW_DEFAULT="stage4-map";window.BRAVE_UNLOCK_ALL=1</script>'
    '<style>#brave-parent-tag{position:fixed;left:50%;top:0;transform:translateX(-50%);z-index:9999;pointer-events:none;'
    'background:#7a3cc8e6;color:#fff;font:700 12px/1 sans-serif;padding:4px 10px;border-radius:0 0 10px 10px;letter-spacing:1px}</style>')
PARENT_BODY = '<div id="brave-parent-tag">家長測試專區｜全關卡開放｜存檔與正式遊戲分開</div>'


# 發亮的注音寶箱（--bpmf）：森林四區各 2 個，放在原有地點中間；不動原有地點
SPECIAL = lambda z, a, b: '{id:"sp1",kind:"special",x:%s,y:.58,label:"%s-a"},{id:"sp2",kind:"special",x:%s,y:.58,label:"%s-b"},{id:"sp3",kind:"special",x:%s,y:.58,label:"%s-c"},' % (a, z, b, z, {"dawn": ".575", "frost": ".66"}.get(z, ".545"), z)
BPMF_PATCHES = [
    ('sp-dawn', '{id:"w2",kind:"wild",x:.3,y:.58,label:""},', '{id:"w2",kind:"wild",x:.3,y:.58,label:""},' + SPECIAL('dawn', '.355', '.685')),
    ('sp-creek', 'to:"dawn",label:"回晨光森林"},', 'to:"dawn",label:"回晨光森林"},' + SPECIAL('creek', '.325', '.655')),
    ('sp-castle', 'to:"creek",label:"回溪谷木橋"},', 'to:"creek",label:"回溪谷木橋"},' + SPECIAL('castle', '.325', '.655')),
    ('sp-frost', 'to:"castle",label:"回城堡山丘"},', 'to:"castle",label:"回城堡山丘"},' + SPECIAL('frost', '.3', '.76')),
    ('sp-click', 'if(k.kind==="skyisle"){at("tap"),', 'if(k.kind==="special"){window.BraveBpmf&&window.BraveBpmf.open(k.label);return}if(k.kind==="skyisle"){at("tap"),'),
    ('sp-cls', '{className:"spot"+(C?" near":""),', '{className:"spot"+(C?" near":"")+(k.kind==="special"?" bp-raise"+(window.BraveBpmf&&window.BraveBpmf.opened(k.label)?" bp-none":"")+(k.id==="sp3"?" bp-crowned":""):""),'),
    ('sp-icon', ':k.kind==="chest"?(0,d.jsx)("img",{className:"chest-art"', ':k.kind==="special"?(0,d.jsx)("span",{className:"bp-spot"+(window.BraveBpmf&&window.BraveBpmf.opened(k.label)?" bp-empty":"")+(k.id==="sp3"?" bp-crown":""),children:(0,d.jsx)("img",{src:"bpmf/chest.webp",alt:"發亮的注音寶箱"})}):k.kind==="chest"?(0,d.jsx)("img",{className:"chest-art"'),
    ('sp-name', 'a.kind==="skyisle"?"天空之島":', 'a.kind==="special"?(window.BraveBpmf&&window.BraveBpmf.opened(a.label)?"空寶箱":a.id==="sp3"?"皇冠寶箱":"注音寶箱"):a.kind==="skyisle"?"天空之島":'),
    ('sp-action', 'a.kind==="skyisle"?"前往":', 'a.kind==="special"?(window.BraveBpmf&&window.BraveBpmf.opened(a.label)?"看過了":"打開"):a.kind==="skyisle"?"前往":'),
]


# 進度保護（--keep）：清除前備份＋大人解鎖、設定／首頁的「找回進度」
KEEP_PATCHES = [
    ('keep-ed', 'function ed(){Lg()', 'function ed(){window.BraveKeep&&window.BraveKeep.before("reset"),Lg()'),
    ('keep-gate', 'onClick:()=>{k?(ed(),u("boy"),x(null),gt("pick")):ed()}', 'onClick:()=>{let W=()=>{k?(ed(),u("boy"),x(null),gt("pick")):ed()};window.BraveKeep?window.BraveKeep.gate(W,"清除之後，夥伴和金幣要重新開始。"):W()}'),
    ('keep-set', 'gt("confirm")},children:"重新開始"})]})]})', 'gt("confirm")},children:"重新開始"}),window.BraveKeep&&(0,d.jsx)("button",{className:"btn btn-cream",type:"button",onClick:()=>window.BraveKeep.open(),children:"找回進度"})]})]})'),
    ('keep-title', 'onClick:()=>ir("settings"),children:"設定"})]})]})]})]})}if(i==="confirm")', 'onClick:()=>ir("settings"),children:"設定"}),!r&&window.BraveKeep&&window.BraveKeep.has()&&(0,d.jsx)("button",{className:"btn btn-leaf",type:"button",onClick:()=>window.BraveKeep.open(),children:"找回進度"})]})]})]})]})}if(i==="confirm")'),
]


# 勇者皇冠・勇者寶劍（商店、背包、主角圖）
FX = {'火':'fx-fire','水':'fx-water','草':'fx-leaf','電':'fx-bolt','岩石':'fx-rock','風':'fx-wind'}
# 用寶劍收服後的魔王（屬性、數值、招式暫定；魔法龍王原本就有）
BOSS_MONS = [
 ('forest_dragon','森林龍','草',165,30,'森林吐息','大樹守護','守護冰霜山谷的森林龍，用勇者寶劍才能和牠成為朋友。'),
 ('sky_dragon','天空龍','風',170,31,'雲海旋風','天空咆哮','最愛吃爆米花的天空龍，揮動翅膀就能吹開雲海。'),
 ('space_dragon','宇宙龍','電',175,32,'星光射線','銀河風暴','在星星之間飛行的宇宙龍，身上閃著銀河的光。'),
 ('mars_boss','赤焰龍王','火',178,33,'赤焰龍息','火星隕石雨','火星世界的王者，最愛吃巧克力餅乾和草莓蛋糕。'),
 ('dino_boss','紫金龍帝','岩石',180,33,'紫金巨爪','龍帝之怒','恐龍世界的王者，紫金色的鎧甲比岩石還要硬。'),
 ('sea_boss','深海龍王','水',185,34,'深海巨浪','龍王海嘯','海底世界的王者，最愛吃甜甜圈和海鮮大餐。'),
]
GEAR_PATCHES = [
    # 圖鑑、夥伴畫面：已收服的怪獸顯示出現地點（worldmap/worldmap.js 的 BraveWhere）
    ('where-dex', '(0,d.jsxs)("p",{children:[C.t,"屬性"]}),k(s)?', '(0,d.jsxs)("p",{children:[C.t,"屬性"]}),window.BraveWhere&&window.BraveWhere.dex(s,d.jsx),k(s)?'),
    ('where-hint', '在森林裡遇見牠，圖鑑就會亮起來。', '還沒遇見過牠，遇見了圖鑑就會亮起來。'),
    ('gear-crown-owned', '(0,d.jsx)("p",{className:"shop-note",children:"勇者皇冠已經戴上了"})', '(0,d.jsxs)("button",{className:"shop-cell gear-own",type:"button",onClick:()=>J("勇者皇冠已經戴上了"),children:[(0,d.jsx)("img",{className:"pack-ico",src:"gear/crown.webp",alt:""}),(0,d.jsx)("span",{className:"pack-name",children:"勇者皇冠"}),(0,d.jsx)("small",{className:"gear-tip",children:"地圖多一個寶箱"}),(0,d.jsx)("b",{className:"shop-price",children:"✔ 已經有了"})]})'),
    ('gear-crown-img', '(0,d.jsx)("span",{className:"pack-ico pack-emoji","aria-hidden":!0,children:"👑"})', '(0,d.jsx)("img",{className:"pack-ico",src:"gear/crown.webp",alt:""})'),
    # 皇冠：第 3 個注音寶箱（sp3）；寶劍：打過的魔法龍王還在地圖上、打贏後可以收服；再打一次只給一般獎勵
    ('crown-spot', 'filter(e=>!(e.kind==="boss"&&t.bossDefeated?.[a.id]))', 'filter(e=>!(e.kind==="boss"&&t.bossDefeated?.[a.id]&&!t.items?.sword)&&(e.id!=="sp3"||t.crown))'),
    ('boss-again', 'v.bossDefeated?.[v.zone]||ad("boss","magicdragon")', '(v.bossDefeated?.[v.zone]&&!v.items?.sword)||ad("boss","magicdragon")'),
    ('boss-reward', 'if(k==="boss"){zc("bank"),', 'if(k==="boss"&&v.bossDefeated?.[v.zone]){let C=(v.wins+1)%2===0;zc("bank"),Bt({...v,wins:v.wins+1,gold:v.gold+30,food:v.food+1,balls:v.balls+(C?1:0),mons:{...v.mons,[v.lead]:(v.mons[v.lead]??0)+15}}),ui([{kind:"coin",n:30},...C?[{kind:"ball",n:1}]:[],{kind:"food",n:1},{kind:"xp",n:15}],"又打敗魔法龍王了！");return}if(k==="boss"){zc("bank"),'),
    ('boss-ball', 'k.foe==="magicdragon"||k.phase!=="won"', 'k.foe==="magicdragon"&&!(v.items?.sword&&k.phase==="won")||k.phase!=="won"'),
    ('boss-ballbtn', 'w.foe!=="magicdragon"&&(w.phase', '(w.foe!=="magicdragon"||!!r.items?.sword&&w.phase==="won")&&(w.phase'),
    ('boss-dex', 'mn.filter(S=>S!=="magicdragon")', 'mn.filter(S=>!/^(magicdragon|forest_dragon|sky_dragon|space_dragon|mars_boss|dino_boss|sea_boss)$/.test(S)||r.mons[S]!=null)'),
    ('boss-list', '"horndino","magicdragon"', ''.join('"%s",' % m[0] for m in BOSS_MONS) + '"horndino","magicdragon"'),
    ('boss-data', 'magicdragon:{id:"magicdragon"', ''.join('%s:{id:"%s",n:"%s",t:"%s",fx:"%s",hp:%d,atk:%d,s:["%s","%s"],d:"%s"},' % (m[0], m[0], m[1], m[2], FX[m[2]], m[3], m[4], m[5], m[6], m[7]) for m in BOSS_MONS) + 'magicdragon:{id:"magicdragon"'),
    # 魔法卷：攻擊時放魔法（各世界都呼叫 attack）、夥伴畫面的「學魔法」
    ('magic-attack', 'attack:()=>Ag()', 'attack:()=>{Ag();window.BraveMagic&&window.BraveMagic.cast()}'),
    ('magic-wild', 'de(()=>Ag(),140)', 'de(()=>{Ag();window.BraveMagic&&window.BraveMagic.cast()},140)'),
    ('hunger-wild', 'function ad(k,v){let C=ht.current;if(!C)return;', 'function ad(k,v){let C=ht.current;if(!C)return;if(window.BraveHunger&&window.BraveHunger.block(()=>ad(k,v)))return;'),
    ('hunger-lead', 'kt[k].n]}),(0,d.jsx)("button",{className:"btn btn-gold btn-small",type:"button",onClick:()=>{let v=ht.current;v&&(Bt({...v,lead:k}),at("tap"))},children:"出戰"})', 'kt[k].n]}),window.BraveHunger&&window.BraveHunger.cell(k,d.jsx),(0,d.jsx)("button",{className:"btn btn-gold btn-small",type:"button",onClick:()=>{if(window.BraveHunger&&window.BraveHunger.block(null,k))return;let v=ht.current;v&&(Bt({...v,lead:k}),at("tap"))},children:"出戰"})'),
    ('hunger-feed', 'let C=(v.mons[k]??0)+20;Bt(', 'let C=(v.mons[k]??0)+20;window.BraveHunger&&window.BraveHunger.fed(k);Bt('),
    ('hunger-bag', 'return}Bt({...S,food:S.food-1,', 'return}window.BraveHunger&&window.BraveHunger.fed(S.lead);Bt({...S,food:S.food-1,'),
    ('where-team', 'window.BraveHunger&&window.BraveHunger.cell(k,d.jsx),', 'window.BraveHunger&&window.BraveHunger.cell(k,d.jsx),window.BraveWhere&&window.BraveWhere.cell(k,d.jsx),'),
    ('gear-win', 'qg(cr.spotId),at("win")', 'gi.current||setTimeout(W=>window.BraveGear&&window.BraveGear.win(W),0,cr.foe),qg(cr.spotId),at("win")'),
    ('gear-sword', '(0,d.jsx)("b",{className:"shop-price",children:"5000 金幣"})]})]})]})})})}', '(0,d.jsx)("small",{className:"gear-tip",children:"地圖多一個寶箱"}),(0,d.jsx)("b",{className:"shop-price",children:"5000 金幣"})]}),window.BraveGear&&window.BraveGear.cell(r,d.jsx,d.jsxs),window.BraveMagic&&window.BraveMagic.cell(d.jsx,d.jsxs)]})]})})})}'),
    ('gear-bag', 'src:qc(),alt:""})}],W=C.find(', 'src:qc(),alt:""})}].concat(window.BraveGear?window.BraveGear.bag(r,d.jsx):[]),W=C.find('),
    ('gear-hero-card', 'src:wt(`/game/${r.hero==="girl"?"girl":"boy"}.png`)', 'src:wt(window.BraveGear?window.BraveGear.hero(r):`/game/${r.hero==="girl"?"girl":"boy"}.png`)'),
    ('gear-hero-text', 'r.crown?"勇者皇冠":"尚無裝備"', 'window.BraveGear?window.BraveGear.text(r):r.crown?"勇者皇冠":"尚無裝備"'),
    ('gear-map-crown', 'r.crown&&(0,d.jsx)("svg",{className:"crown"', '!window.BraveGear&&r.crown&&(0,d.jsx)("svg",{className:"crown"'),
    ('gear-map-hero', 'src:wt(`/game/${r.hero}.png`)', 'src:wt(window.BraveGear?window.BraveGear.hero(r):`/game/${r.hero}.png`)'),
]


def main():
    global INJECT_HEAD5, INJECT_BODY5
    src, dst = sys.argv[1], sys.argv[2]
    preview = '--preview' in sys.argv
    s = open(src, encoding='utf-8').read()
    for name, old, new in PATCHES:
        o, n = esc(old), esc(new)
        c = s.count(o)
        if c != 1:
            sys.exit('patch %s: expected 1 match, found %d' % (name, c))
        s = s.replace(o, n)
        print('ok', name)
    for name, old, new in GEAR_PATCHES:
        o, n = esc(old), esc(new)
        if '👑' in old: o = o.replace(esc('👑'), '\\u{1F451}')
        if s.count(o) != 1:
            sys.exit('patch %s: expected 1 match, found %d' % (name, s.count(o)))
        s = s.replace(o, n)
        print('ok', name)
    INJECT_HEAD5 += '<link rel="stylesheet" href="gear/gear.css?v=2"><link rel="stylesheet" href="magic/magic.css?v=1">'
    if preview: INJECT_HEAD5 += '<link rel="stylesheet" href="hunger/hunger.css?v=1">' # 飢餓制度保留中：只有測試版載入
    INJECT_BODY5 = ('<script src="hunger/hunger.js?v=1"></script>' if preview else '') + '<script src="gear/gear.js?v=6"></script><script src="magic/magic.js?v=1"></script>' + INJECT_BODY5
    sky = '--sky' in sys.argv  # 第五階段天空之島（測試版才加入）
    if sky:
        for name, old, new in MONS_PATCHES:
            o, n = esc(old), esc(new)
            if s.count(o) != 1:
                sys.exit('patch %s: expected 1 match, found %d' % (name, s.count(o)))
            s = s.replace(o, n)
            print('ok', name)
    if '--space' in sys.argv:  # 宇宙世界 9 隻新怪獸
        for name, old, new in SPACE_PATCHES:
            o, n = esc(old), esc(new)
            if s.count(o) != 1:
                sys.exit('patch %s: expected 1 match, found %d' % (name, s.count(o)))
            s = s.replace(o, n)
            print('ok', name)
        k5 = '<link rel="stylesheet" href="stage8/stage8.css?v=2">'; b5 = '<script src="stage8/stage8.js?v=4"></script>'
        assert k5 in INJECT_HEAD5 and b5 in INJECT_BODY5
        INJECT_HEAD5 = INJECT_HEAD5.replace(k5, k5 + '<link rel="stylesheet" href="stage9/stage9.css?v=3">')
        INJECT_BODY5 = INJECT_BODY5.replace(b5, b5 + '<script src="stage9/stage9.js?v=8"></script>')
    if '--dino' in sys.argv:  # 恐龍世界
        for name, old, new in DINO_PATCHES:
            o, n = esc(old), esc(new)
            if s.count(o) != 1:
                sys.exit('patch %s: expected 1 match, found %d' % (name, s.count(o)))
            s = s.replace(o, n)
            print('ok', name)
        k6 = '<link rel="stylesheet" href="stage9/stage9.css?v=3">'; b6 = '<script src="stage9/stage9.js?v=8"></script>'
        assert k6 in INJECT_HEAD5 and b6 in INJECT_BODY5
        INJECT_HEAD5 = INJECT_HEAD5.replace(k6, k6 + '<link rel="stylesheet" href="stage10/stage10.css?v=7">')
        INJECT_BODY5 = INJECT_BODY5.replace(b6, b6 + '<script src="stage10/stage10.js?v=13"></script>')
    if '--bpmf' in sys.argv:
        for name, old, new in BPMF_PATCHES:
            o, n = esc(old), esc(new)
            if s.count(o) != 1:
                sys.exit('patch %s: expected 1 match, found %d' % (name, s.count(o)))
            s = s.replace(o, n)
            print('ok', name)
        INJECT_HEAD5 += '<link rel="stylesheet" href="bpmf/bpmf.css?v=2"><link rel="stylesheet" href="evobig/evobig.css?v=3">'  # evobig 要排最後
        INJECT_BODY5 += '<script src="bpmf/bpmf.js?v=8"></script>'
    if '--keep' in sys.argv:
        for name, old, new in KEEP_PATCHES:
            o, n = esc(old), esc(new)
            if s.count(o) != 1:
                sys.exit('patch %s: expected 1 match, found %d' % (name, s.count(o)))
            s = s.replace(o, n)
            print('ok', name)
        m = '<head><meta charset="utf-8">'
        assert s.count(m) == 1
        s = s.replace(m, m + '<link rel="stylesheet" href="savekeep/savekeep.css"><script src="savekeep/savekeep.js"></script>')  # 一定要在主程式之前
    if '--cloud' in sys.argv:  # 雲端備份：設定裡多一個按鈕（claude.ai 測試網址連不到外部資料庫，所以只有正式版加）
        o = esc('children:"重新開始"}),window.BraveKeep&&'); n = esc('children:"重新開始"}),window.BraveCloud&&(0,d.jsx)("button",{className:"btn btn-cream",type:"button",onClick:()=>window.BraveCloud.open(),children:"雲端備份"}),window.BraveKeep&&')
        assert s.count(o) == 1
        s = s.replace(o, n)
        m = '<script src="savekeep/savekeep.js"></script>'
        assert s.count(m) == 1
        s = s.replace(m, '<link rel="stylesheet" href="cloud/cloud.css">' + m + '<script src="cloud/qrcode.js"></script><script src="cloud/db.js"></script><script src="cloud/cloud.js"></script>')
        print('ok cloud')
    if '--greet' in sys.argv:  # 生活用語：森林一般戰鬥先說 Let's go!，設定裡多「說再見」（目前只有測試版帶這個開關）
        for name, old, new in [
            ('greet-go', '})():hi(mt.speak)}function qg(k){', '})():window.BraveGreet?window.BraveGreet.go(()=>{Dr.current&&Dr.current.q===mt&&hi(mt.speak)}):hi(mt.speak)}function qg(k){'),
            ('greet-bye', 'gt("confirm")},children:"重新開始"})', 'gt("confirm")},children:"重新開始"}),window.BraveGreet&&(0,d.jsx)("button",{className:"btn btn-gold",type:"button",onClick:()=>window.BraveGreet.bye(),children:"👋 說再見"})'),
        ]:
            o, n = esc(old), esc(new)
            if s.count(o) != 1:
                sys.exit('patch %s: expected 1 match, found %d' % (name, s.count(o)))
            s = s.replace(o, n)
            print('ok', name)
        INJECT_HEAD5 += '<link rel="stylesheet" href="greet/greet.css?v=4">'
        INJECT_BODY5 += '<script src="greet/greet.js?v=6"></script>'
        INJECT_HEAD5 += '<link rel="stylesheet" href="newyear/newyear.css?v=1">'  # 新年禮物（1/1 主畫面）
        INJECT_BODY5 += '<script src="newyear/newyear.js?v=1"></script>'
    parent = '--parent' in sys.argv  # 家長測試專區：輸出到 parent/index.html
    if parent:
        preview = True
        assert s.count('<head><meta charset="utf-8">') == 1 and s.count('<title>勇者學習大冒險</title>') == 1
        s = s.replace('<head><meta charset="utf-8">', '<head><meta charset="utf-8">' + PARENT_TOP).replace('<title>勇者學習大冒險</title>', '<title>勇者學習大冒險｜家長測試專區</title>')
    head = INJECT_HEAD + (INJECT_HEAD5 if sky else '') + (PARENT_HEAD if parent else '') + (PREVIEW_HEAD if preview else '')
    assert s.count('</head>') == 1 and s.count('</body>') == 1
    s = s.replace('</head>', head + '</head>').replace('</body>', INJECT_BODY + (INJECT_BODY5 if sky else '') + (PARENT_BODY if parent else '') + '</body>')
    if '--no-webp' not in sys.argv:  # 原遊戲內嵌圖片轉 WebP（檔案小很多，畫面一樣）
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import webp_assets
        s = webp_assets.bundle(s)
    open(dst, 'w', encoding='utf-8').write(s)
    print('written', dst, 'preview' if preview else 'release')


# 第五階段：15 隻新怪獸（只在 --sky 測試版加入；數值照原規格）
NEW_MONS = [
 ('amber_beetle','琥珀甲蟲','岩石',120,22,'琥珀撞擊','晶石護盾','生活在古老礦脈中的晶體甲蟲，背上的琥珀甲殼能吸收岩石能量。'),
 ('crescent_otter','月牙水獺','水',125,21,'月牙水刃','水流旋舞','擅長操縱水流的活潑水系怪獸，能將尾巴化為彎月形水刃。'),
 ('windbell_lizard','風鈴蜥','風',110,24,'風鈴氣刃','旋風飛舞','能感應風向並操縱氣流的森林飛行怪獸，行動輕巧敏捷。'),
 ('lava_pangolin','熔岩犰狳','火',155,24,'熔岩重擊','火山爆裂','棲息於火山地底的重裝怪獸，體內流動著高溫熔岩。'),
 ('stardust_crab','星砂螃蟹','水',130,22,'珍珠鉗擊','星砂水彈','喜歡收集海底珍珠與星砂的海洋怪獸，能將寶石能量轉化為水流。'),
 ('moss_sloth','苔蘚樹懶','草',150,19,'藤蔓纏繞','森林復甦','森林中最慵懶的守護者，身上的苔蘚能吸收植物能量並修復傷勢。'),
 ('thunder_drum','雷鳴鼓獸','電',115,27,'雷鳴重擊','閃電鼓震','以雷電為能量來源的特殊怪獸，敲擊身體便能釋放強大電流。'),
 ('crystal_snail','晶簇蝸牛','岩石',145,20,'晶簇飛射','水晶結界','背負天然晶體礦脈的慢速怪獸，能利用水晶吸收並反射能量。'),
 ('dune_fennec','沙丘狐獴','風',105,25,'沙塵突襲','疾風閃避','居住在沙漠地區的敏捷怪獸，擁有敏銳聽覺與高速移動能力。'),
 ('coral_deer','珊瑚鹿','水',135,23,'珊瑚尖刺','海潮治癒','棲息於深海珊瑚森林的優雅守護者，能操縱海水與珊瑚能量。'),
 ('magnetic_mole','磁力鼴鼠','電',140,24,'磁力牽引','電磁重擊','擅長操縱磁力的地底怪獸，能吸引金屬並將磁力轉化為電能。'),
 ('frost_ram','霜角山羊','風',145,23,'冰角衝撞','寒風護體','生活在高山寒風中的強壯怪獸，能將寒冷氣流凝結成冰晶。'),
 ('mist_bat','毒霧蝙蝠','風',100,28,'毒霧氣流','暗夜突襲','出沒於幽暗洞穴的神秘飛行怪獸，能利用特殊氣流與霧氣干擾對手。'),
 ('molten_salamander','熔金蠑螈','火',120,29,'熔金尾擊','烈焰爆發','體內蘊含熔融金屬能量的火系怪獸，能將熱能集中於尾巴釋放。'),
 ('vine_spider','藤蔓蜘蛛','草',135,25,'藤蔓突刺','綠葉陷阱','擅長利用藤蔓與葉片設置陷阱的森林怪獸，能快速包圍敵人。'),
]
_ids = [m[0] for m in NEW_MONS]

# 進化型態：同一種怪獸收集滿 5 隻 → 在「夥伴」畫面按進化（HP ×1.6、攻擊 ×1.35）
ORIG = {'fox':('火',55,18),'turtle':('水',70,14),'rabbit':('草',52,18),'mouse':('電',50,20),'rock':('岩石',75,19),'bird':('風',58,17),
        'dino':('草',60,16),'cyclops':('電',52,18),'jelly':('水',68,14),'fireimp':('火',55,20),'rockgiant':('岩石',80,14),
        'frostghost':('風',50,19),'bee':('電',48,19),'octopus':('水',65,15),'icepenguin':('水',70,16),'horndino':('岩石',72,19)}
EVOS = [
 ('fox','烈焰九尾狐','九尾烈焰','鳳凰天焰','九條尾巴燃起金色火焰，守護夥伴的火焰王者。'),
 ('turtle','水晶鎧龜','水晶泡沫','海嘯守護','背上長出藍水晶的鎧甲龜，能掀起大浪。'),
 ('rabbit','花冠兔王','花瓣風暴','生命花園','戴上花冠的森林守護者，能讓花朵瞬間盛開。'),
 ('mouse','雷星鼠','雷星衝刺','星雷風暴','拖著閃亮雷星的閃電鼠，速度快得像流星。'),
 ('rock','水晶岩獸','水晶滾石','大地崩裂','背上長滿水晶和青苔的岩石巨獸。'),
 ('bird','天雲聖鳥','雲海羽刃','蒼穹旋風','乘著雲海飛翔的聖鳥，羽毛像藍水晶一樣閃亮。'),
 ('dino','翡翠恐龍','翡翠藤鞭','森林之怒','背上長出翡翠水晶的恐龍，吼聲讓森林都在搖動。'),
 ('cyclops','雷霆獨眼王','雷霆光線','天雷審判','穿上金色盔甲的獨眼王，眼睛能射出雷霆。'),
 ('jelly','水晶果凍王','水晶彈跳','泡泡結界','戴著水晶王冠的果凍王，身邊飄滿泡泡。'),
 ('fireimp','熔岩火焰王','熔岩烈拳','火山爆炎','拳頭燃燒著熔岩的火焰戰士。'),
 ('rockgiant','苔岩巨神','巨神重拳','大地堡壘','長滿青苔和水晶的巨神，力氣大得能移山。'),
 ('frostghost','冰魂幽靈王','極寒氣旋','冰魂風暴','被藍白色冰焰包圍的幽靈王，生氣的樣子很可愛。'),
 ('bee','雷翼蜂王','雷翼突刺','閃電蜂群','閃電翅膀的蜂王，能召喚一整群閃電蜂。'),
 ('octopus','皇冠章魚王','皇冠觸擊','深海漩渦','戴著皇冠的章魚王，八隻觸手能捲起漩渦。'),
 ('icepenguin','冰晶企鵝王','冰晶風暴','極地護盾','披著冰晶翅膀的企鵝王，守護著極地。'),
 ('horndino','紫晶龍獸','紫晶雙角','晶岩大震擊','背上長滿紫水晶的龍獸，雙角能震裂大地。'),
]
EVOS += [
 ('amber_beetle','黃金晶甲王','晶甲衝撞','琥珀大地盾','全身長滿金色晶體的甲蟲王，堅硬的晶甲連岩石都能撞碎。'),
 ('crescent_otter','滄海月影獺','月華水刃','潮汐之舞','駕馭巨大月牙水浪的水獺，笑嘻嘻地在浪花裡衝浪。'),
 ('windbell_lizard','翠風龍姬','翠風龍息','暴風飛舞','身披翠綠水晶與緞帶的小龍，輕輕一揮就能捲起旋風。'),
 ('lava_pangolin','熔岩鎧獸王','熔岩崩擊','火山之怒','背上長出黑曜石尖刺的熔岩巨獸，怒氣一來火山就爆發。'),
 ('stardust_crab','皇冠星砂蟹','星砂鉗爆','珍珠潮湧','頭戴星砂寶冠的螃蟹王，巨大的鉗子能夾碎珍珠。'),
 ('moss_sloth','森林古樹懶','古樹重爪','森林甦醒','長滿蘑菇和樹葉的古老樹懶，長長的爪子能喚醒整片森林。'),
 ('thunder_drum','雷光鼓戰士','雷光震擊','閃電戰鼓','穿上雷電戰甲的鼓戰士，敲一下戰鼓就會雷聲大作。'),
 ('crystal_snail','紫晶殼蝸王','晶柱爆裂','晶光結界','背著巨大紫水晶的蝸牛王，晶光閃爍時誰都碰不到牠。'),
 ('dune_fennec','金輝狐王','金輝突襲','沙漠疾風','額頭有金色寶石的沙漠狐王，跑起來比風還快。'),
 ('coral_deer','晶珊瑚神鹿','珊瑚極光','深海祝福','頭上長出粉紅珊瑚角的神鹿，能帶來海洋的祝福。'),
 ('magnetic_mole','磁力重甲獸','磁暴重擊','磁場風暴','披著金屬重甲的磁力巨獸，紅藍磁鐵鼻子能吸起一切。'),
 ('frost_ram','冰晶雪山羊王','冰晶衝角','極寒領域','全身覆蓋冰晶的山羊王，站過的地方都會結冰。'),
 ('mist_bat','暗夜霧翼龍蝠','霧翼突襲','暗夜風暴','翅膀像彩色玻璃的龍蝠，在夜裡悄悄靠近對手。'),
 ('molten_salamander','熔金烈焰蠑螈王','烈焰尾鞭','熔金爆發','全身燃燒著熔金火焰的蠑螈王，尾巴一甩火花四散。'),
 ('vine_spider','翡翠晶蛛王','翡翠突刺','綠晶蛛網','背著巨大翠綠水晶的蜘蛛王，蛛網像藤蔓一樣把敵人包起來。'),
]
for _m in NEW_MONS:
    ORIG[_m[0]] = (_m[2], _m[3], _m[4])

# 第二次進化：擁有 2 隻「第一次進化」的怪獸 → 在「夥伴」畫面按進化（第一次進化的 HP ×1.3、攻擊 ×1.2）
EVOS2 = [
 ('fox','天焰九尾神狐','天焰狐火','九尾神炎','全身穿上火焰晶甲的神狐，九條尾巴像太陽一樣燃燒。'),
 ('turtle','深海晶甲龜皇','深海晶盾','怒濤巨浪','背著巨大藍水晶的龜皇，一吼就掀起滔天巨浪。'),
 ('rabbit','花神兔皇','萬花風暴','森林祝福','戴著翡翠花冠的兔皇，走過的地方會開滿花朵。'),
 ('mouse','雷霆星鼠王','雷霆星刃','萬雷齊發','穿著雷電戰甲的鼠王，尾巴一甩就落下閃電。'),
 ('rock','晶岩戰神','晶岩重拳','地裂山崩','戴著金色護腕的岩石戰神，一拳就能打碎大石頭。'),
 ('bird','天空聖鷹王','聖光羽刃','天空風暴','乘著白雲飛翔的聖鷹王，翅膀閃著藍水晶的光。'),
 ('dino','翡翠晶龍皇','翡翠晶牙','大地咆哮','背上長滿翡翠水晶的龍皇，吼聲讓大地震動。'),
 ('cyclops','雷眼魔神','雷眼光束','雷神審判','披著黃金雷甲的獨眼魔神，眼睛能射出雷光。'),
 ('jelly','海洋晶果凍皇','海洋泡泡','晶光大浪','戴著藍水晶王冠的果凍皇，能召喚整片海浪。'),
 ('fireimp','熔岩炎魔王','熔岩爆拳','炎魔烈焰','全身燃燒熔岩火焰的炎魔王，雙拳像火山一樣滾燙。'),
 ('rockgiant','翠岩巨神王','翠岩巨拳','大地守護','長滿青苔和藍寶石的巨神王，是森林最強的守護者。'),
 ('frostghost','冰焰幽靈皇','冰焰旋風','絕對零度','被藍紫色冰焰包圍的幽靈皇，生氣時四周都會結冰。'),
 ('bee','雷光蜂后','雷光蜂針','天雷蜂陣','翅膀像水晶一樣閃亮的蜂后，能召喚雷光蜂群。'),
 ('octopus','深海章魚皇','八爪漩渦','深淵海嘯','戴著黃金王冠的章魚皇，八隻觸手能捲起大漩渦。'),
 ('icepenguin','冰晶企鵝皇','冰晶羽刃','冰河護盾','披著冰晶羽翼的企鵝皇，守護著整片冰河。'),
 ('horndino','紫晶龍王','紫晶龍爪','紫晶龍息','展開紫色龍翼的龍王，紫水晶盔甲閃閃發光。'),
 ('amber_beetle','黃金晶甲皇','黃金晶刺','琥珀聖盾','全身長滿黃金晶刺的晶甲皇，連火山都撞不倒牠。'),
 ('crescent_otter','滄海月神獺','月神水刃','滄海大潮','駕著藍色巨浪的月神獺，笑一笑就掀起大潮。'),
 ('windbell_lizard','翠風天龍','翠風龍捲','天風之舞','長出翠綠水晶鬃毛的天龍，飛起來會帶著龍捲風。'),
 ('lava_pangolin','熔岩火山獸皇','火山晶刺','熔岩大爆發','背上長滿火紅晶刺的獸皇，全身像火山一樣發燙。'),
 ('stardust_crab','星砂蟹皇','星砂巨鉗','星光潮湧','穿著黃金晶甲的蟹皇，巨鉗一夾閃出星光。'),
 ('moss_sloth','森林古神樹懶','古神巨爪','森林之心','背上長出蘑菇和大樹葉的古神，能讓整座森林甦醒。'),
 ('thunder_drum','雷鳴戰神','雷鳴拳擊','天雷戰鼓','穿著藍金雷甲的戰神，每一拳都帶著雷聲。'),
 ('crystal_snail','水晶蝸皇','水晶光束','晶光堡壘','背著巨大水晶殼的蝸皇，殼裡藏著閃亮的晶光。'),
 ('dune_fennec','金沙狐皇','金沙突襲','沙漠風暴','穿著黃金戰甲的狐皇，跑過沙漠會颳起金色風暴。'),
 ('coral_deer','冰晶神鹿','冰晶鹿角','極光祝福','頭上長出冰晶大鹿角的神鹿，能帶來極光的祝福。'),
 ('magnetic_mole','鑽地磁力獸皇','磁力鑽頭','大地貫穿','鼻子變成巨大鑽頭的獸皇，什麼岩石都鑽得過。'),
 ('frost_ram','冰晶羊角神','冰晶巨角','暴風雪','長著冰晶大彎角的羊角神，一跺腳就下起暴風雪。'),
 ('mist_bat','幻彩龍蝠王','幻彩翼刃','夜空風暴','翅膀像彩色玻璃的龍蝠王，在夜空中閃閃發亮。'),
 ('molten_salamander','烈焰熔金龍','熔金龍尾','烈焰龍息','全身包著熔金火焰的小火龍，尾巴一甩火花四射。'),
 ('vine_spider','翡翠晶蛛皇','晶刺突擊','翡翠巨網','全身長滿綠水晶尖刺的蛛皇，蛛網像翡翠一樣閃亮。'),
]
EVO2_IDS = [e[0] + '_evo2' for e in EVOS2]
EVO_IDS = [e[0] + '_evo' for e in EVOS]
def _evo_entry(e):
    t, hp, atk = ORIG[e[0]]
    hp = int(round(hp * 1.6 / 5.0)) * 5; atk = int(round(atk * 1.35))
    return '%s_evo:{id:"%s_evo",n:"%s",t:"%s",fx:"%s",hp:%d,atk:%d,s:["%s","%s"],d:"%s"},' % (e[0], e[0], e[1], t, FX[t], hp, atk, e[2], e[3], e[4])
EVO_DATA = ''.join(_evo_entry(e) for e in EVOS)
def _evo2_entry(e):
    t, hp, atk = ORIG[e[0]]
    hp = int(round(hp * 1.6 / 5.0)) * 5; atk = int(round(atk * 1.35))
    hp = int(round(hp * 1.3 / 5.0)) * 5; atk = int(round(atk * 1.2))
    return '%s_evo2:{id:"%s_evo2",n:"%s",t:"%s",fx:"%s",hp:%d,atk:%d,s:["%s","%s"],d:"%s"},' % (e[0], e[0], e[1], t, FX[t], hp, atk, e[2], e[3], e[4])
EVO_DATA += ''.join(_evo2_entry(e) for e in EVOS2)
MONS_PATCHES = [
    ('evolve-btn', 'children:"餵食"})]},k))',
     'children:"餵食"}),window.BraveEvolve&&window.BraveEvolve.btn(k,d.jsx),window.BraveMagic&&window.BraveMagic.btn(k,d.jsx)]},k))'),
    ('mons-list', '"horndino","magicdragon"],hg=',
     '"horndino","magicdragon",' + ','.join('"%s"' % i for i in _ids + EVO_IDS + EVO2_IDS) + '],hg='),
    ('mons-data', 'kt={fox:{',
     'kt={' + EVO_DATA + ''.join('%s:{id:"%s",n:"%s",t:"%s",fx:"%s",hp:%d,atk:%d,s:["%s","%s"],d:"%s"},' % (m[0], m[0], m[1], m[2], FX[m[2]], m[3], m[4], m[5], m[6], m[7]) for m in NEW_MONS) + 'fox:{'),
    ('mons-img', '__img(p){return __I[p]||p}',
     '__img(p){return __I[p]||(/^\\/game\\/(' + '|'.join(_ids + EVO_IDS + EVO2_IDS) + ')\\.png$/.test(p)?"stage5/mon/"+p.slice(6,-4)+".webp":p)}'),
]


# 宇宙世界 9 隻新怪獸（--space；屬性、數值、招式暫定，等使用者確認）
SPACE_MONS = [
 ('star_baby','星耀寶寶','電',115,25,'星星發射','金色星光','圓滾滾的星星寶寶，全身散發柔和的金色星光，會發射小星星。'),
 ('nebula_owl','星雲貓頭鷹','風',130,24,'星雲羽刃','星座守護','羽毛像彩色星雲的貓頭鷹，眼睛會變換星光的顏色。'),
 ('bubble_fish','星泡泡魚','水',125,21,'泡泡彈','泡泡軌跡','漂浮在宇宙裡的泡泡魚，游過的地方會留下一串泡泡。'),
 ('clock_beast','時空鬧鐘獸','電',135,24,'鈴鐺震擊','時間泡泡','頭頂有兩個鈴鐺的小鬧鐘，能製造時間泡泡。'),
 ('origami_bird','星摺紙鳥','草',105,27,'摺紙飛翼','星空滑翔','用星空色紙摺成的小鳥，尾巴是閃亮的摺紙星星。'),
 ('lantern_beast','星光提燈獸','火',140,22,'星燈閃光','治癒光芒','玻璃提燈裡漂浮著小星星，會放出溫暖的治癒光芒。'),
 ('dice_beast','幻彩骰子獸','岩石',150,22,'骰子翻滾','幸運星星','圓角的星星骰子，每次翻滾都會變換表情。'),
 ('umbrella_beast','星環雨傘獸','水',130,23,'星環旋轉','彩傘護盾','頭頂彩色透明小傘，身邊圍繞著旋轉的光環。'),
 ('peacock_beast','星羽孔雀獸','風',145,26,'星羽開屏','星河之舞','展開星河尾羽的小孔雀，每片尾羽都有不同顏色的星球。'),
]
for _m in SPACE_MONS:
    ORIG[_m[0]] = (_m[2], _m[3], _m[4])
# 宇宙怪獸進化第一次（收服 5 隻）
SPACE_EVOS = [
 ('star_baby','星環耀星王','星環飛射','金星風暴','被金色星環圍繞的耀星王，轉一圈就灑下滿天星星。'),
 ('nebula_owl','星冠梟皇','星冠羽刃','星雲之眼','戴著藍寶石星冠的貓頭鷹皇，翅膀像星雲一樣閃亮。'),
 ('bubble_fish','銀河幻鰭魚王','幻鰭水流','銀河泡泡','尾鰭像銀河一樣飄動的魚王，身上掛著金色星星。'),
 ('clock_beast','時空星鐘王','星鐘重擊','時光暫停','穿上星星鎧甲的鬧鐘王，鈴鐺一響時間就變慢。'),
 ('origami_bird','星晶摺翼鳥王','晶翼飛刃','星空摺舞','翅膀像藍水晶的摺紙鳥王，飛過的地方會留下星光。'),
 ('lantern_beast','星河燈靈王','星河燈火','銀河治癒','被星河絲帶圍繞的燈靈王，溫暖的光能照亮整片宇宙。'),
 ('dice_beast','幻星機甲骰王','機甲翻滾','幸運星爆','變成星星機甲的骰子王，螢幕上的笑臉會帶來好運。'),
 ('umbrella_beast','星海傘靈后','星海水旋','彩傘結界','撐著星海大傘的傘靈后，裙襬像水母一樣輕輕飄動。'),
 ('peacock_beast','星羽孔雀皇','星羽光輪','銀河開屏','展開華麗星河尾羽的孔雀皇，頭上戴著星球花冠。'),
]
# 宇宙怪獸第二次進化（2 隻第一次進化）
SPACE_EVOS2 = [
 ('star_baby','星晶聖鎧神','星晶流星斬','金星隕落','穿上黃金星晶聖鎧的戰神，一揮手就有流星劃過天空。'),
 ('nebula_owl','星雲天翼梟神','天翼星刃','星雲審判','展開巨大星雲羽翼的梟神，銳利的眼睛能看穿整片夜空。'),
 ('bubble_fish','銀河幻晶龍魚','幻晶龍鰭','銀河巨浪','長出黃金龍角的龍魚，飄動的長鰭像流動的銀河。'),
 ('clock_beast','時空機甲霸王','時空光砲','時間靜止','雙手裝上時空光砲的機甲霸王，能讓時間停下來。'),
 ('origami_bird','星晶鳳凰神','晶羽風暴','鳳凰星舞','全身由星晶摺成的鳳凰，張開翅膀就灑下閃亮星光。'),
 ('lantern_beast','星河聖燈賢者','聖燈烈光','星河守護','戴著黃金燈帽的賢者，手中的聖燈能照亮最黑暗的宇宙。'),
 ('dice_beast','幻星機甲戰皇','幻星鐵拳','幸運大爆發','揮舞巨大鐵拳的機甲戰皇，胸口的金星代表勝利。'),
 ('umbrella_beast','星海幻傘女皇','幻傘星潮','星海結界','乘著星海絲帶飛舞的傘女皇，優雅又強大。'),
 ('peacock_beast','銀河孔雀神皇','銀河羽輪','萬星開屏','穿著黃金羽甲的神皇，開屏時就像整個銀河在發光。'),
]
SPACE_PATCHES = [
    ('space-list', '"horndino","magicdragon",', '"horndino","magicdragon",' + ''.join('"%s",' % i for i in [m[0] for m in SPACE_MONS] + [e[0] + '_evo' for e in SPACE_EVOS] + [e[0] + '_evo2' for e in SPACE_EVOS2])),
    ('space-data', 'kt={fox_evo:{', 'kt={' + ''.join('%s:{id:"%s",n:"%s",t:"%s",fx:"%s",hp:%d,atk:%d,s:["%s","%s"],d:"%s"},' % (m[0], m[0], m[1], m[2], FX[m[2]], m[3], m[4], m[5], m[6], m[7]) for m in SPACE_MONS) + ''.join(_evo_entry(e) for e in SPACE_EVOS) + ''.join(_evo2_entry(e) for e in SPACE_EVOS2) + 'fox_evo:{'),
    ('space-img', '__img(p){return __I[p]||(', '__img(p){return __I[p]||(/^\\/game\\/(' + '|'.join(m[0] for m in SPACE_MONS) + ')(_evo2?)?\\.png$/.test(p)?"stage9/mon/"+p.slice(6,-4)+".webp":'),
]


# 恐龍世界 12 隻新怪獸（--dino；名字是使用者給的，屬性、數值、招式暫定）
DINO_MONS = [
 ('flame_trex','烈焰暴龍','火',145,28,'烈焰咬擊','火山怒吼','背上燃燒著火焰岩石的小暴龍，吼一聲尾巴就噴出火花。'),
 ('thunder_trike','雷霆三角龍','電',140,26,'雷角衝撞','閃電頭盾','頭盾上有金色閃電花紋的三角龍，三支角能放出雷電。'),
 ('frost_stego','冰霜劍龍','風',150,23,'冰晶背刺','寒霜吐息','背上長滿藍色冰晶的劍龍，呼出的寒風會讓四周結霜。'),
 ('forest_brachio','森林腕龍','草',155,22,'藤蔓甩尾','花葉守護','脖子上纏著藤蔓和小花的腕龍，走過的地方會長出新葉子。'),
 ('sea_mosa','深海滄龍','水',135,27,'巨浪咬擊','深海漩渦','在深海裡快速游泳的滄龍，揮動大鰭就能捲起漩渦。'),
 ('rock_ankylo','岩甲甲龍','岩石',155,24,'岩石尾錘','岩甲防禦','全身披著岩石鎧甲的甲龍，尾巴的大石錘能敲碎岩石。'),
 ('mist_raptor','毒霧迅猛龍','草',130,29,'毒霧利爪','迷霧突襲','跑得飛快的綠色迅猛龍，會躲進紫色迷霧裡突然跳出來。'),
 ('crystal_ptero','水晶翼龍','風',125,28,'水晶翼刃','晶光旋風','翅膀像藍水晶一樣透明的翼龍，飛過天空會灑下晶光。'),
 ('desert_spino','沙漠棘龍','岩石',150,26,'沙岩咬擊','沙塵風暴','背上有一面大背帆的棘龍，在沙漠裡能捲起滾滾沙塵。'),
 ('shadow_dragon','幽影夜龍','電',135,29,'幽影雷爪','暗夜閃光','住在夜空裡的紫色小龍，大耳朵能聽見很遠的聲音。'),
 ('gold_ankylo','黃金甲龍','岩石',160,24,'黃金尾錘','金甲護盾','全身披著黃金鎧甲的甲龍，太陽一照就閃閃發光。'),
 ('ancient_rex','遠古巨齒龍','火',155,29,'巨齒咬擊','遠古咆哮','從遠古時代醒來的巨齒龍，牙齒又大又尖，吼聲震動山谷。'),
]
for _m in DINO_MONS:
    ORIG[_m[0]] = (_m[2], _m[3], _m[4])
# 恐龍第一次進化（收服 5 隻；名字、招式暫定，數值照進化公式）。數值照同一個公式
DINO_EVOS = [
 ('flame_trex','熔岩暴龍王','熔岩巨牙','烈焰風暴','頭上燃起熊熊烈焰的暴龍王，腳步一踏大地就冒出岩漿。'),
 ('thunder_trike','雷霆戰角龍','雷霆三連角','閃電風暴','全身佈滿閃電紋路的三角龍，頭盾一亮就打雷。'),
 ('frost_stego','冰晶劍龍王','冰晶巨劍','暴雪領域','背上長出巨大冰晶的劍龍王，走過的地方會結成冰。'),
 ('forest_brachio','翠林腕龍王','翠藤重踏','森林綻放','披著翠綠樹葉的腕龍王，腳步一踏就開滿花朵。'),
 ('sea_mosa','深淵滄龍王','深淵巨浪','海嘯狂襲','長出尖角和寬大魚鰭的滄龍王，能掀起海底的大浪。'),
 ('rock_ankylo','金晶甲龍王','金晶尾錘','大地震擊','岩甲裡長出金色晶石的甲龍王，尾錘一揮大地都會震動。'),
 ('mist_raptor','毒霧迅龍王','劇毒連爪','紫霧風暴','全身閃著綠色毒光的迅龍王，衝刺時會留下一道紫霧。'),
 ('crystal_ptero','晶翼飛龍王','晶翼光刃','水晶暴風','展開巨大彩色晶翼的飛龍王，翅膀一揮就閃出光刃。'),
 ('desert_spino','金沙棘龍王','金沙巨牙','沙漠怒吼','披著金色鱗甲的棘龍王，背帆展開時像沙漠裡的太陽。'),
 ('shadow_dragon','幽影夜龍王','紫電夜爪','暗影風暴','身上鑲著紫色寶石的夜龍王，在黑夜裡像閃電一樣快。'),
 ('gold_ankylo','黃金晶甲龍王','黃金重拳','金晶堡壘','全身長出黃金晶石的甲龍王，再硬的岩石也撞不動牠。'),
 ('ancient_rex','遠古骨甲暴龍王','骨甲巨牙','熔岩咆哮','穿上遠古骨甲的暴龍王，胸口的熔岩發出滾燙的紅光。'),
]
# 恐龍第二次進化（2 隻第一次進化；名字、招式暫定）
DINO_EVOS2 = [
 ('flame_trex','煉獄炎龍皇','煉獄火牙','火山大爆發','全身流動著岩漿的炎龍皇，烈焰能照亮整座火山。'),
 ('thunder_trike','天雷戰龍皇','天雷巨角','萬雷轟頂','披著黃金尖角鎧甲的戰龍皇，尾巴燃燒著金色雷火。'),
 ('frost_stego','極冰晶龍皇','極冰巨晶','絕對冰封','連腳上都長滿冰晶的晶龍皇，吼一聲就讓世界結冰。'),
 ('forest_brachio','森羅聖龍皇','聖木巨藤','萬花綻放','頭上長出樹枝角的聖龍皇，守護著最古老的森林。'),
 ('sea_mosa','滄海神龍皇','神龍海嘯','深海龍捲','被巨大水流圍繞的神龍皇，是整片大海的守護者。'),
 ('rock_ankylo','黃金岩龍皇','巨岩尾錘','天崩地裂','背上長滿金色巨晶的岩龍皇，碎石會繞著牠飛舞。'),
 ('mist_raptor','幻毒迅龍皇','幻毒裂爪','毒焰風暴','全身燃燒綠色火焰的迅龍皇，紫色晶刺閃著神祕的光。'),
 ('crystal_ptero','天晶飛龍皇','天晶光翼','晶光龍捲','全身由藍水晶組成的飛龍皇，展開翅膀就像滿天星光。'),
 ('desert_spino','烈日棘龍皇','烈日巨爪','金焰沙暴','穿著黃金鎧甲的棘龍皇，身上的火焰像太陽一樣耀眼。'),
 ('shadow_dragon','暗夜魔龍皇','紫焰夜刃','暗夜雷鳴','被紫色火焰圍繞的魔龍皇，是黑夜裡最強的守護者。'),
 ('gold_ankylo','黃金神甲龍皇','神甲金拳','聖光堡壘','金色神甲鑲滿藍寶石的龍皇，全身散發金色的光芒。'),
 ('ancient_rex','遠古熔岩龍皇','熔岩巨牙','遠古大爆發','身體裡流著滾燙熔岩的龍皇，一吼就讓岩石飛上天空。'),
]
# 海底世界 12 隻新怪獸（圖由使用者提供；名字、屬性、數值、招式由 Claude 取，暫定）
SEA_MONS = [
 ('rainbow_seabird', '彩虹海鳥', '風', 130, 28, '彩虹羽刃', '七彩旋風', '翅膀像彩虹一樣的小海鳥，飛過海面就會出現彩虹。'),
 ('ice_narwhal', '冰角小鯨', '水', 155, 23, '冰角衝刺', '寒冰水柱', '頭上有一支冰晶長角的小鯨魚，游過的海水會涼涼的。'),
 ('crown_crab', '金鉗小蟹', '岩石', 150, 25, '金鉗夾擊', '硬殼防禦', '戴著小皇冠的紅螃蟹，最得意的是那隻金色大鉗子。'),
 ('glow_manta', '藍光飛魟', '電', 135, 28, '藍光滑翔', '電波拍擊', '翅膀會發出藍光的魟魚，在黑黑的深海裡像在飛一樣。'),
 ('gem_nautilus', '寶石鸚鵡螺', '岩石', 160, 23, '寶石旋殼', '觸手纏繞', '背著金色大螺殼的鸚鵡螺，殼上鑲滿綠色寶石。'),
 ('tide_dragon', '碧波小海龍', '水', 145, 28, '碧波吐息', '潮汐甩尾', '胸口有藍寶石的小海龍，心情好的時候海浪會跟著跳舞。'),
 ('armor_shark', '金甲小鯊', '水', 140, 29, '利齒咬擊', '金甲衝撞', '穿著金色護肩的小鯊魚，牙齒尖尖的，笑起來很可愛。'),
 ('flame_lobster', '烈焰龍蝦', '火', 145, 27, '烈焰雙鉗', '熱浪噴射', '全身紅通通的龍蝦，兩隻金鉗子一夾就冒出火花。'),
 ('castle_turtle', '城堡海龜', '草', 165, 21, '龜殼撞擊', '珊瑚守護', '背上有一座小城堡的海龜，小魚們都喜歡住在裡面。'),
 ('crystal_axolotl', '彩晶六角龍', '草', 145, 25, '彩晶光點', '治癒水花', '頭上長著彩色水晶的六角龍，總是笑咪咪的。'),
 ('gold_seahorse', '黃金海馬', '風', 135, 27, '金尾捲擊', '水流旋風', '全身金光閃閃的海馬，用捲捲的尾巴轉出漩渦。'),
 ('star_angler', '星空燈籠魚', '電', 140, 28, '燈光閃擊', '星空放電', '身上像有滿天星星的燈籠魚，用小燈照亮深海。'),
]
for _m in SEA_MONS:
    ORIG[_m[0]] = (_m[2], _m[3], _m[4])
SEA_EVOS = [
 ('rainbow_seabird', '彩虹神鳥王', '彩虹光翼', '水浪旋風', '穿上寶石胸甲的神鳥王，展開翅膀就是一道大彩虹。'),
 ('ice_narwhal', '冰晶巨鯨王', '冰晶長槍', '暴雪海浪', '背上長滿冰晶的巨鯨王，尾巴一拍海面就結冰。'),
 ('crown_crab', '珊瑚蟹王', '黃金巨鉗', '珊瑚堡壘', '背上長出珊瑚的蟹王，揮動金鉗就能掀起浪花。'),
 ('glow_manta', '電光魟王', '電光雙翼', '雷電漩渦', '全身佈滿發光花紋的魟王，游過的地方會閃出電光。'),
 ('gem_nautilus', '翡翠螺王', '翡翠尖殼', '八爪大浪', '螺殼上長出翡翠尖晶的螺王，一次能揮動好多隻觸手。'),
 ('tide_dragon', '碧海龍王子', '碧海水刃', '珊瑚漩渦', '長出長鬍鬚和珊瑚的海龍王子，水流都聽牠的話。'),
 ('armor_shark', '狂浪鯊戰士', '狂浪利齒', '巨浪衝鋒', '穿上黃金戰甲的鯊戰士，衝刺時會捲起巨大的浪花。'),
 ('flame_lobster', '珊瑚炎蝦王', '炎浪巨鉗', '熔岩水泡', '頭上長出珊瑚的炎蝦王，連海水都會被牠煮到冒泡。'),
 ('castle_turtle', '古堡巨龜王', '古堡重壓', '寶石護盾', '背著珊瑚古堡的巨龜王，殼上的寶石會保護大家。'),
 ('crystal_axolotl', '虹彩六角龍王', '虹彩水晶', '彩泡療癒', '尾巴像彩色絲帶的六角龍王，吐出的泡泡會發光。'),
 ('gold_seahorse', '金翼海馬王', '金翼光刃', '金色水龍捲', '展開透明翅膀的海馬王，游起來像在海裡跳舞。'),
 ('star_angler', '藍晶燈籠魚王', '藍晶尖牙', '銀河電光', '身上長出藍色水晶的燈籠魚王，燈光比月亮還要亮。'),
]
SEA_EVOS2 = [
 ('rainbow_seabird', '烈陽彩虹鳳皇', '烈陽羽刃', '彩虹烈焰', '被金色火焰圍繞的鳳皇，飛過的天空會灑下星光。'),
 ('ice_narwhal', '極海冰鯨皇', '極海冰槍', '冰封巨浪', '戴著黃金頭冠的冰鯨皇，能讓整片大海瞬間結冰。'),
 ('crown_crab', '海底城堡蟹皇', '皇家金鉗', '城堡大砲', '背著一整座海底城堡的蟹皇，是海底最堅固的守衛。'),
 ('glow_manta', '幻光魟皇', '幻光斬擊', '極光風暴', '戴著皇冠的魟皇，紫色和藍色的光像極光一樣美。'),
 ('gem_nautilus', '遠古寶螺皇', '遠古螺旋', '寶石海嘯', '戴著黃金面具的寶螺皇，守護著海底最古老的寶藏。'),
 ('tide_dragon', '滄波飛龍皇', '滄波龍炎', '怒海狂濤', '長出巨大翅膀的海龍皇，能在天空和大海之間飛翔。'),
 ('armor_shark', '深海鯊將軍', '將軍重拳', '怒浪狂襲', '全身穿著藍金戰甲的鯊將軍，帶領著海底軍隊。'),
 ('flame_lobster', '熔岩龍蝦皇', '熔岩巨鉗', '海底火山', '高舉火焰大鉗的龍蝦皇，腳下的海底會冒出岩漿。'),
 ('castle_turtle', '聖城玄龜皇', '聖城踏擊', '水晶結界', '背著水晶聖城的玄龜皇，活了好幾千年，非常有智慧。'),
 ('crystal_axolotl', '極光六角龍皇', '極光水晶', '夢幻極光', '穿著寶石胸甲的六角龍皇，走過的地方會出現極光。'),
 ('gold_seahorse', '金焰海龍馬皇', '金焰龍翼', '黃金漩渦', '長出龍翅膀的海龍馬皇，金色的水花像煙火一樣。'),
 ('star_angler', '星光魔燈皇', '星光巨牙', '超新星閃光', '全身鑲滿水晶的魔燈皇，燈光一閃就像星星爆炸。'),
]
# 火星世界 12 隻新怪獸（圖由使用者提供；名字、屬性、數值、招式由 Claude 取，暫定；還沒有進化圖）
MARS_MONS = [
 ('red_beetle', '鑽鑽甲蟲', '岩石', 150, 25, '雙鑽突擊', '太陽能衝撞', '背著太陽能板的紅甲蟲，兩支小鑽頭可以挖開火星的岩石。'),
 ('radar_fox', '雷達沙狐', '風', 130, 28, '風沙利爪', '雷達追蹤', '耳朵裝著雷達的小沙狐，再遠的聲音都聽得到。'),
 ('rover_turtle', '基地車龜', '草', 165, 21, '車輪衝撞', '溫室守護', '背著小小火星基地的岩石龜，用四個輪子慢慢巡邏。'),
 ('lava_miner', '熔岩小礦工', '火', 145, 27, '熔岩拳', '岩漿噴發', '戴著礦工帽的熔岩寶寶，黑黑的洞穴也不怕。'),
 ('gold_pangolin', '黃金鑽甲獸', '岩石', 160, 23, '鑽頭突刺', '黃金鱗甲', '全身金色鱗片的穿山甲，尾巴掛著一盞小燈籠。'),
 ('obsidian_cub', '黑曜小熊', '火', 150, 26, '黑曜爪擊', '熔岩怒吼', '身體像黑曜石的小熊，裂縫裡有暖暖的熔岩光。'),
 ('crystal_gecko', '紫晶守宮', '水', 140, 26, '冰晶吐息', '紫晶閃光', '背上長滿水晶的守宮，喜歡趴在冰上曬星光。'),
 ('comet_bunny', '彗星雪兔', '水', 135, 28, '彗星飛踢', '冰雪噴射', '背著噴射背包的雪兔，跑過去會留下亮亮的彗星尾巴。'),
 ('nebula_cat', '星雲小貓', '電', 135, 28, '星光貓爪', '星雲旋轉', '身上像有整片星空的小貓，會輕輕飄在空中。'),
 ('sprout_robot', '綠芽機器人', '草', 160, 22, '藤蔓揮擊', '綠芽治癒', '頭上長出小綠芽的機器人，最喜歡照顧花草。'),
 ('solar_manta', '太陽飛魟', '風', 135, 28, '太陽風翼', '噴射滑翔', '翅膀會收集陽光的金色飛魟，在太空裡慢慢滑翔。'),
 ('rocket_crab', '火箭紅蟹', '電', 145, 27, '火箭鉗擊', '電波干擾', '裝了火箭的機器螃蟹，一噴就能飛到軌道上。'),
]
for _m in MARS_MONS:
    ORIG[_m[0]] = (_m[2], _m[3], _m[4])
# 進化圖：使用者 2026-12-29（兩批各 6 隻）
MARS_EVOS = [
 ('red_beetle', '赤鋼鑽甲王', '鋼鑽突擊', '太陽能衝鋒', '換上赤紅鋼甲的鑽甲王，頭上的燈能照亮整個礦坑。'),
 ('radar_fox', '疾風雷達狐', '疾風雙刃', '雷達鎖定', '裝上機械護甲的雷達狐，兩把彎刀快得像一陣風。'),
 ('rover_turtle', '岩甲戰車龜', '戰車衝撞', '能量護罩', '岩石外殼變得更厚的戰車龜，車輪會發出藍色的光。'),
 ('lava_miner', '岩漿大力士', '岩漿重拳', '熔岩噴泉', '長出岩石手臂的岩漿大力士，再硬的礦石都搬得動。'),
 ('gold_pangolin', '黃金鑽龍獸', '黃金鑽擊', '藍鰭旋風', '背上長出藍色鰭翼的鑽龍獸，提著燈籠在地底探險。'),
 ('obsidian_cub', '黑曜焰獸', '黑曜利爪', '水晶火焰', '背上長出火焰水晶的黑曜焰獸，身上的熔岩光越來越亮。'),
 ('crystal_gecko', '晶甲守宮王', '晶甲飛撲', '水晶尾刺', '穿上黃金護甲的守宮王，尾巴尖端長出漂亮的水晶。'),
 ('comet_bunny', '彗星飛行兔', '彗星衝刺', '噴射飛踢', '戴上飛行鏡的彗星兔，背著噴射包就能飛上天空。'),
 ('nebula_cat', '星環靈貓', '星環旋轉', '星光貓掌', '身邊圍繞金色星環的靈貓，跳起來會留下一串星星。'),
 ('sprout_robot', '花園機器人', '履帶衝撞', '花園能量', '頭上開滿小花的機器人，走到哪裡就把種子種到哪裡。'),
 ('solar_manta', '金翼太陽魟', '金翼滑翔', '太陽光波', '長出黃金翅膀的太陽魟，總是帶著小夥伴一起飛。'),
 ('rocket_crab', '噴射鋼鉗蟹', '黃金鋼鉗', '噴射衝擊', '腳上裝了噴射器的鋼鉗蟹，藍色火焰一噴就飛起來。'),
]
MARS_EVOS2 = [
 ('red_beetle', '烈翼鋼甲皇', '烈翼鑽擊', '太陽爆裂', '張開火焰翅膀的鋼甲皇，戴著黃金頭冠飛過火星天空。'),
 ('radar_fox', '星刃雙尾狐皇', '星刃連斬', '雙尾風暴', '披著藍色披風的雙尾狐皇，揮動星刃就會捲起風暴。'),
 ('rover_turtle', '水晶堡壘龜皇', '岩石巨拳', '水晶堡壘', '背著整座水晶堡壘的龜皇，是火星最堅固的守衛。'),
 ('lava_miner', '熔岩巨人皇', '熔岩巨臂', '火山大爆發', '穿著黃金鎧甲的熔岩巨人皇，一拳就能打開一座山洞。'),
 ('gold_pangolin', '藍晶鑽龍皇', '藍晶鑽擊', '龍翼旋風', '全身鑲滿藍水晶的鑽龍皇，尾巴的燈籠永遠不會熄滅。'),
 ('obsidian_cub', '紫晶熔岩獸皇', '紫晶焰爪', '熔岩怒吼', '長滿紫色水晶的獸皇，尾巴像一條流動的熔岩。'),
 ('crystal_gecko', '紫晶鎧甲龍皇', '紫晶利爪', '水晶風暴', '全身穿滿水晶鎧甲的龍皇，尾巴像一朵盛開的水晶花。'),
 ('comet_bunny', '冰翼彗星兔皇', '冰翼衝鋒', '彗星流星雨', '展開冰晶翅膀的兔皇，披著紫色披風飛得比彗星還快。'),
 ('nebula_cat', '銀河皇冠貓皇', '銀河貓掌', '星環風暴', '戴著水晶皇冠的貓皇，披風上有滿滿的銀河星星。'),
 ('sprout_robot', '森林巨石守護皇', '巨石重拳', '森林之心', '背著一整座森林的守護皇，胸口的藍光能讓植物長大。'),
 ('solar_manta', '星河太陽魟皇', '星河滑翔', '太陽風暴', '翅膀裡藏著星河的魟皇，游過天空會畫出藍色光帶。'),
 ('rocket_crab', '火箭戰甲蟹皇', '戰甲巨鉗', '火箭齊發', '穿著火箭戰甲的蟹皇，所有噴射器一起發動最厲害。'),
]
DINO_PATCHES = [
    ('dino-list', '"horndino","magicdragon",', '"horndino","magicdragon",' + ''.join('"%s",' % i for i in [m[0] for m in DINO_MONS + SEA_MONS + MARS_MONS] + [e[0] + '_evo' for e in DINO_EVOS + SEA_EVOS + MARS_EVOS] + [e[0] + '_evo2' for e in DINO_EVOS2 + SEA_EVOS2 + MARS_EVOS2])),
    ('dino-data', 'kt={star_baby:{', 'kt={' + ''.join('%s:{id:"%s",n:"%s",t:"%s",fx:"%s",hp:%d,atk:%d,s:["%s","%s"],d:"%s"},' % (m[0], m[0], m[1], m[2], FX[m[2]], m[3], m[4], m[5], m[6], m[7]) for m in DINO_MONS + SEA_MONS + MARS_MONS) + ''.join(_evo_entry(e) for e in DINO_EVOS + SEA_EVOS + MARS_EVOS) + ''.join(_evo2_entry(e) for e in DINO_EVOS2 + SEA_EVOS2 + MARS_EVOS2) + 'star_baby:{'),
    ('boss-img', '__img(p){return __I[p]||(', '__img(p){return __I[p]||(/^\\/game\\/(' + '|'.join(m[0] for m in BOSS_MONS) + ')\\.png$/.test(p)?"gear/boss/"+p.slice(6,-4)+".webp":'),
    ('dino-img', '__img(p){return __I[p]||(', '__img(p){return __I[p]||(/^\\/game\\/(' + '|'.join(m[0] for m in DINO_MONS) + ')(_evo2?)?\\.png$/.test(p)?"stage10/mon/"+p.slice(6,-4)+".webp":'),
    ('sea-img', '__img(p){return __I[p]||(', '__img(p){return __I[p]||(/^\\/game\\/(' + '|'.join(m[0] for m in SEA_MONS) + ')(_evo2?)?\\.png$/.test(p)?"stage11/mon/"+p.slice(6,-4)+".webp":'),
    # 森林第一～三階段加入現有的新單字（使用者 2026-12-30）；圖用 words/img，語音用 audio/english/words
    ('fw-img', '__img(p){return __I[p]||(', '__img(p){return __I[p]||(/^\\/game\\/en-(bear|duck|lion|mouth|hair|leg|rice|egg|sun|moon|star|eye|knife)\\.png$/.test(p)?"words/img/"+p.slice(9,-4)+".webp":'),
    ('fw-1', '["Shoes","\\u978B\\u5B50","shoes"]]', '["Shoes","\\u978B\\u5B50","shoes"],["Bear","\\u718A","bear"],["Duck","\\u9D28\\u5B50","duck"],["Lion","\\u7345\\u5B50","lion"]]'),
    ('fw-1pick', 'a=t[Math.floor(Math.random()*t.length)];Mc=[...Mc,a.id].slice(-5);let r=ig([a,...ig(rg.filter(e=>e.id!==a.id))', 'nw=t.filter(e=>e.id>15),u=nw.length&&Math.random()<.3?nw:t,a=u[Math.floor(Math.random()*u.length)];Mc=[...Mc,a.id].slice(-5);let r=ig([a,...ig(rg.filter(e=>e.id!==a.id&&!(a.img==="bird"&&e.img==="duck")&&!(a.img==="duck"&&e.img==="bird")))'),
    ('fw-2', '{id:105,en:"Milk",zh:"\\u725B\\u5976",img:"/game/en-milk.png"}]', '{id:105,en:"Milk",zh:"\\u725B\\u5976",img:"/game/en-milk.png"},{id:401,en:"Mouth",zh:"\\u5634\\u5DF4",img:"/game/en-mouth.png"},{id:402,en:"Hair",zh:"\\u982D\\u9AEE",img:"/game/en-hair.png"},{id:403,en:"Leg",zh:"\\u817F",img:"/game/en-leg.png"},{id:404,en:"Eye",zh:"\\u773C\\u775B",img:"/game/en-eye.png"}]'),
    ('fw-2pick', 'a=(t.length?t:vn)[Math.floor(Math.random()*(t.length?t.length:vn.length))];', 'nw=t.filter(e=>e.id>400),u=nw.length&&Math.random()<.3?nw:t.length?t:vn,a=u[Math.floor(Math.random()*u.length)];'),
    ('fw-3', 'wrong:[Y("en2-ear"),Y("en2-eye")]}]', 'wrong:[Y("en2-ear"),Y("en2-eye")]}' + ''.join(',{id:%d,en:"%s",zh:"%s",img:Y("en-%s"),fresh:!0,wrong:[Y("%s"),Y("%s")]}' % (n, e, z, e.lower(), a, b) for n, e, z, a, b in [
        (501, 'Rice', '\\u7C73\\u98EF', 'en2-plate', 'en2-cup'), (502, 'Egg', '\\u96DE\\u86CB', 'en2-plate', 'en-rice'), (503, 'Sun', '\\u592A\\u967D', 'en-moon', 'en-star'), (504, 'Moon', '\\u6708\\u4EAE', 'en-sun', 'en-star'), (505, 'Star', '\\u661F\\u661F', 'en-sun', 'en-moon'), (506, 'Knife', '\\u5200\\u5B50', 'en2-fork', 'en2-spoon')]) + ']'),
    ('mars-img', '__img(p){return __I[p]||(', '__img(p){return __I[p]||(/^\\/game\\/(' + '|'.join(m[0] for m in MARS_MONS) + '|mars_boss)(_evo2?)?\\.png$/.test(p)?"stage12/mon/"+p.slice(6,-4)+".webp":'),
]


if __name__ == '__main__':
    main()
