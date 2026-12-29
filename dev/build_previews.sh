#!/bin/bash
# 重建正式版 index.html 與所有 preview-*（正式版不含預覽設定）
set -e; cd /home/user/brave; SP=/tmp/brave-sp; mkdir -p $SP
python3 tools/patch_bundle.py src/brave-learning-github/index.html integrated/index.html --sky --space --dino --bpmf --keep --cloud --greet | tail -1 &
python3 tools/patch_bundle.py src/brave-learning-github/index.html $SP/pv_index.html --sky --space --dino --bpmf --keep --greet --preview | tail -1 & wait
for d in preview-*; do line=$(grep -o '<script>window.BRAVE_PREVIEW_DEFAULT=[^<]*</script>' $d/index.html | head -1)
B=$SP/pv_index.html
python3 - "$B" "$d/index.html" "$line" <<'PY'
import sys;s=open(sys.argv[1],encoding='utf-8').read();l=sys.argv[3];k='<script src="stage4/preview.js">'
assert l and s.count(k)==1;open(sys.argv[2],'w',encoding='utf-8').write(s.replace(k,l+k))
PY
for m in stage4 stage5 stage6 stage7 stage8 stage9 stage10 stage11 skychest words wordcard bpmf worldmap savekeep greet evobig gear magic hunger; do rm -rf "/home/user/brave/${d:?}/${m:?}"; cp -r integrated/$m $d/$m; done; done
# 語音也同步（preview 的 audio 是獨立資料夾時）
for d in preview-*; do [ -L $d/audio ] || cp -ru integrated/audio/. $d/audio/; done
# 測試網址「關卡全開放」專用：送宇宙怪獸（正式版不會載入）
cp trial/gift.js preview-all/stage9/gift.js
# 測試網址一版最多 512 個檔：海底怪獸 36 張圖併進 gift.js（正式版照樣用 stage11/mon/ 的圖檔）；# 後面留檔名給 evobig.css 認
python3 - <<'PY'
import base64,glob,os,json
o={'/game/'+os.path.basename(f)[:-5]+'.png':'data:image/webp;base64,'+base64.b64encode(open(f,'rb').read()).decode()+'#stage11/mon/'+os.path.basename(f) for f in sorted(glob.glob('integrated/stage11/mon/*.webp'))}
for f in sorted(glob.glob('integrated/stage11/img/*.webp')): o['stage11/img/'+os.path.basename(f)]='data:image/webp;base64,'+base64.b64encode(open(f,'rb').read()).decode()+'#stage11/img/'+os.path.basename(f)
for f in sorted(glob.glob('integrated/stage8/img/sky5-*.webp')+['integrated/stage9/img/map5.webp','integrated/stage10/img/map5.webp']): o[f[11:]]='data:image/webp;base64,'+base64.b64encode(open(f,'rb').read()).decode()+'#'+f[11:]
# 海底地圖、天空第五層也併進去，空出位置放語音
open('preview-all/stage9/gift.js','a').write('\nwindow.BRAVE_ART='+json.dumps(o)+';\n')
p='preview-all/index.html';s=open(p,encoding='utf-8').read();k='function __img(p){return __I[p]||'
assert s.count(k)==1;open(p,'w',encoding='utf-8').write(s.replace(k,k+'(window.BRAVE_ART&&window.BRAVE_ART[p])||'))
PY
python3 - <<'PY'
p='preview-all/index.html';s=open(p,encoding='utf-8').read();k='<script src="stage4/preview.js"></script>'
assert s.count(k)==1;open(p,'w',encoding='utf-8').write(s.replace(k,k+'<script src="stage9/gift.js"></script>'))
PY
echo built
