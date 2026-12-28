# 恐龍世界開發檔（2026-12-23 上線；本資料夾只留在工作分支，不放進 main）
`stage10/` 是恐龍世界，正式版與測試版都用 `--dino` 建置。
接手：先照 breakfast 的 `handoff/setup.sh` 還原 `/home/user/brave`，再把這裡的 `patch_bundle.py`、`build_previews.sh` 複製到 `/home/user/brave/tools/`，兩個測試檔複製到 breakfast 的 `stage4-integration/tests/`，執行 `build_previews.sh`。
玩法：第一層恐龍快跑、第二層修吊橋、第三層恐龍漂流、第四層長頸龍吃果子（`stage10.js` 的 `GAMES`）。天空之島第四層改玩火山大砲：`stage8.js` 有 `BraveDino.battle` 就用它，沒有就照舊射氣球；關卡、血量、天空龍、寶箱、存檔都沒改。測試在 `t66_sky4_volcano.js`，正式版檢查在 `t67_release_dino.js`。收起來的舊玩法：疊蛋、跳舞在 `old_stage10_stack_dance.*`，拔河、搬家在 `old_stage10_tug_sort.*`，孵蛋、挖化石、餵恐龍在 `old_stage10_egg_dig_feed.*`。

## 生活用語（greet/，2026-12-23 上線）
- 正式版與測試版都用 `--greet` 建置；正式版檢查 `t69_release_greet.js`。改 greet 檔案時把 patch_bundle.py 裡的 `?v=` 加 1。
- 全部由夥伴說，只用 Lauren；勇者不回話（使用者決定不要男孩聲音）。
- 測試 `t68_greet.js`；其他舊測試要加 `-r ./nogreet.js` 略過每天一次的招呼。

## 恐龍世界 12 隻新怪獸（2026-12-24 上線）
- 第 1～4 層各 3 隻（第 1／3／5 關依序、第 7 關隨機），第 2／4／6 關是舊怪獸；每隻都有第一、第二次進化，圖在 `stage10/mon/`。
- 基本型名字是使用者給的；進化名字、屬性、數值、招式暫定。幽影夜龍原圖朝右，已左右翻轉。
- 不會出現在注音寶箱和其他世界。測試：`t70_dino_mons.js`、`t65_dino.js`、`t50_space_evo.js`。測試網址用 `gift.js` 送恐龍。

## 恐龍世界第四層魔王「紫金龍帝」（2026-12-24 上線）
- 4-7：體力 800、反擊 15、不能捕捉、第一次打倒抽寶箱（存在 `bpmf-dino4-v1` 的 `draw`）；四種玩法輪流。名字由 Claude 取。測試 `t72_dino_boss.js`。
- 改 stage10 檔案時把 patch_bundle.py 裡 stage10 的 `?v=` 加 1。
- 開場配音 `stage10/audio/boss_zh.mp3`（2026-12-24 上線）：使用者自己的 ElevenLabs 聲音「龍哈哈」ObpPgWlRp9Q2RAZWPVUV、eleven_v4。測試 `t73_boss_voice10.js`。
- 使用者要求全部移除 Let's go!（2026-12-24 上線）：進關卡、森林戰鬥、每日招呼都不再說；音檔 `audio/life/lauren/lets_go.mp3` 保留但沒有使用。
- 注音寶箱（2026-12-25 上線）：答錯才唸單一注音錄音、答對只有音效（使用者覺得有延遲）；抽題改成最久沒玩到的先出，森林用 1～2 級、其他世界用全部 22 個詞，`recent` 記到 22 個。
- 注音寶箱第二批 29 個新詞（2026-12-25 上線，共 51 詞；使用者不要「星星」）：用遊戲原有圖片；中文語音 ErikaZ `P8J2nPqu63YHpuwiyZv8`（原本中文詞也是這個聲音）、eleven_v4。連續兩個三聲的詞（小狗、小鳥、水果）會變調，不要加。測試 `t74_bpmf_words.js`。
- 冰霜山谷地圖加上「魔王・森林龍」（2026-12-25 上線）：原本只在氣球挑戰開始畫面的關卡清單裡，地圖上沒有，孩子打完高級找不到下一關。進階／高級的位置略往左移。測試 `t75_dragon_map.js`、`t44_forest_dragon.js`。
- 天空之島第二層 3 個寶箱（1 金幣、2 注音）重新開啟一次（2026-12-25 上線）：家長要求；`skychest.js` 開頭，每份存檔只做一次，記在 `bpmf-reopen-sky2-v1`。測試 `t76_reopen_sky2.js`。
- 第二次進化的怪獸放大（2026-12-25 上線）：`evobig/evobig.css`，只認檔名 `_evo2`；原本／宇宙 1.35 倍（圖上下有三到四成空白）、恐龍 1.2 倍。原圖沒動。測試 `t77_evobig.js`。
- 動畫字卡在 LG 電視有圖變黑（2026-12-25 上線，等使用者在電視上確認；沒有重現過，只是推測是顯示記憶體／遮罩）：字卡開著時後面整個不畫（圖層 48MB→20MB）、圓角改成不用遮罩、圖先縮到 380px 再動。測試 `t78_card_tv.js`。Chrome 87 以下不支援 `inset`，版面會跑掉。
- 上面那版使用者在 LG 電視看仍有黑圖（2026-12-27 回報）→ 改成整個場景畫在同一張畫布 `#wc-cv`（`paint()` 每格讀 CSS 算出的位置；`.wc-scene` 看不見），表情符號改用圖檔 `wordcard/e_*.webp`（Noto Color Emoji，OFL）。電腦無法重現，2026-12-27 上線、等使用者在電視上確認。聲音被擋時蓋在圖上的半透明黑色也拿掉（也可能是使用者看到的黑色）。Chrome 88 可正常顯示；Chrome 79 不支援主程式的 `??`，整個遊戲本來就打不開。
- 字卡圖片晚到也會補畫（2026-12-27 上線；測試 `t83_card_slow.js 網址 延遲毫秒`）。
- 第二層七關完成後第三層的門（2026-12-26 上線）：入口本來就有開，但底圖的門畫著鎖 → 完成後蓋上發光的傳送門；過關畫面加「第三層 ➜」；鎖住時說還差第幾關。另外：全螢幕關卡裡所有提示訊息都被藏起來看不到（brave-overlay 藏了原本的地圖），改由 stage4.js 的 `__braveToast` 顯示。測試 `t79_sky3_gate.js`。
- 勇者皇冠・勇者寶劍、商店背包放大（2026-12-27 上線）：`gear/`。皇冠沿用原本 5000 金幣與 `crown`；寶劍新商品 5000 金幣，存在 `bpmf-hero-v2` 的 `items.sword`。能力（`BraveGear.win`，各世界發完過關獎勵後呼叫）：皇冠每次過關多送一瓶紅色藥水；寶劍 20% 機率多送一隻剛打敗的怪獸，魔王關改送一隻已經有的怪獸。森林裡用球直接捕捉（沒打贏）不算過關。測試 `t81_gear_bonus.js`、手機橫放 `t82_gear_landscape.js`。男孩圖用使用者的圖，女孩圖用商品圖合成。測試 `t80_gear.js`。
- 皇冠寶箱、收服魔王（2026-12-28 上線）：有皇冠時 16 張地圖各多一個注音寶箱（森林 `sp3`、label `區-c`；其他世界在 `bpmf.js` 的 `CROWN` 座標，id 結尾 `-c`；紀錄同在 `bpmf-special-v1`）。有寶劍時，打贏五隻魔王（magicdragon、forest_dragon、sky_dragon、space_dragon、dino_boss）可丟衝擊球收服；打過的魔法龍王會留在森林地圖，再打只給一般獎勵（30 金幣）。新夥伴的屬性／數值在 `patch_bundle.py` 的 `BOSS_MONS`（暫定），圖在 `gear/boss/`；沒收服不會出現在夥伴畫面，沒寶劍行為不變。測試 `t84`。iPhone、LG 電視尚未實機驗證。
- 拿掉「皇冠過關送藥水、寶劍 20% 多送怪獸」（2026-12-28 上線）：`BraveGear.win` 改成空函式（各世界仍會呼叫）。上面舊的能力說明作廢。測試 `t81` 改為檢查不多送。
- 魔法卷（2026-12-28 上線）：`magic/`。商店「魔法卷」1000 金幣一種，買一次永久擁有、所有夥伴都能學，一隻夥伴一次用一種；紀錄 `bpmf-magic-v1`。只有畫面效果，傷害不變。各世界呼叫 `__braveApi.attack()` 時由 `BraveMagic.cast()` 播放；圖由 `dev/magic_art.js` 畫出。只動 transform／opacity，最多約 11 張小圖，每秒低於 28 張自動改精簡版（2 張圖）。測試 `t85`（CPU 慢 6 倍仍 60 fps）。LG 電視、iPhone 尚未實機驗證。
- 天空第四層火山大砲改拖字母、第三層翻翻樂 8 張卡（2026-12-28 上線）：拿掉「裝進去」按鈕，字母打散並混 3 個用不到的字母，拖對的進火山口；放錯怪獸反擊 -10、連錯兩次提示；遙控器選字母按確認。翻翻樂 `DIFF['初級']=4` 對，怪獸血量不變。測試 `t86`。
- 翻翻樂翻一張唸一次、唸完才能翻下一張（2026-12-28 上線）：`stage7.js` 的 `hear()`；至少 0.7 秒，靜音或音檔失敗最多 3 秒放行。測試 `t87`。
- 宇宙世界第四層改成字母方塊（2026-12-28 上線）：和天空之島第二層同一種玩法（關卡長度、方塊數、掉落速度、射錯扣 3 都相同），取代原本三種混合。`stage9.js` 的 `SPELL`／`askSpell`，字母、顏色、雷射音效與題庫借用 `BraveSky2`。地圖、怪獸、血量、宇宙龍、寶箱、星星存檔不變；拼完一個單字傷害 100（天空第二層是 50），避免宇宙龍 800 血要拼 16 個字。測試 `t90`、`t52`。
- 6 個新單字 mouth、hair、leg、bear、duck、rice（2026-12-28 上線）：天空之島起。圖由使用者提供；英文 Lauren。規則集中在 `words/newwords.js` 的 `BraveWordRule`：選圖片的玩法（天空第一、三層、宇宙四層、恐龍快跑）不出 cat、dog、rabbit、bird、fish、apple、banana、orange、milk、water，拼字母的玩法照出；前 4 題保證 2 題新單字。天空第一層只放 bear、duck、rice（嘴巴、頭髮、腿不適合「拿給我」）。字卡先出兩輪新單字，之後新舊輪流。中文 `audio/wordcard/<key>_zh.mp3` 是使用者自己錄的（2026-12-28）。測試 `t89`。
- **【保留，不可上線】** 夥伴肚子餓（使用者 2026-12-28 決定先不放正式版；下次合併其他功能到 main 時必須先把這項排除，等使用者明確說要上線才放）：`hunger/`。每隻 4 格，出戰的夥伴打贏一關少 1 格（由 `BraveGear.win()` 呼叫 `BraveHunger.spent()`；森林半路收服不算），0 格要餵到飽才能出戰；1 份食物補 2 格，沒食物可買（100 金幣），沒錢送免費便當。各關 `begin/gated` 開頭呼叫 `BraveHunger.block()`。紀錄 `bpmf-hunger-v1`，沒有紀錄＝飽的。英文 Lauren `im_hungry`、`im_full`；中文 `audio/life/zh/hungry|peckish|full.mp3` **還沒錄**（ElevenLabs 忙線），檔案補上就會出聲。測試 `t88`。 正式版 `index.html` 已不載入 `hunger/`（`patch_bundle.py` 只在 `--preview` 時加入），其他檔案的呼叫都有判斷，沒載入就完全不作用；上線時 `hunger/` 與 `audio/life/lauren/im_*.mp3` 也不用放進 main。`t88` 要對 `preview-all/index.html` 跑。
