# 咪搭喵生活故事 EP01 動畫原始檔

`bash make.sh out.mp4` 產生 1920x1080、24fps 影片（需要 Node + Playwright、ffmpeg、Python 的 numpy/scipy/pillow/pypinyin）。

- `timeline.py`：台詞與時間軸。`voice/<台詞id>.wav`＋`.json` 存在就用真實配音對嘴，否則用估計時間
- `voice.py`：依 `voice/takes.json` 把原始錄音切成單句並調整音色（先跑過一次 `timeline.py`）
- `story.js`：分鏡與演出；`engine.js`：角色骨架；`bg.js`/`paint.js`：背景；`audio.py`：配樂、音效、混音
- `rig_mita.py`：由客戶的斜側面圖＋正面圖拆出咪搭喵零件，並產生 16 段轉頭（接在 `rig.py` 後執行；轉頭圖不入庫，重做影片前先跑一次）
- `rig/`：由 `characters/` 切出的關節零件（`rig.py` 產生，路徑需依環境調整）

## 配音（ElevenLabs eleven_v4，已定案）

| 角色 | 聲音 | voice_id | 升高半音 |
| --- | --- | --- | --- |
| 旁白 | Pat Chen | 2tgDzs3obJEjxKF2liFI | 0 |
| 咪搭喵 | Yu-Ting | W0geWfW9qmnEg7xuqNoN | 2.6 |
| QQ兔 | Nydia | 92woP8p2Xhz1bZO9vExr | 2.5 |
| 霸霸羊 | 小宇 Yu | fQj4gJSexpu8RDE2Ii5m | 5 |

從頭重做：`python3 rig_mita.py && python3 timeline.py && python3 voice.py && bash make.sh out.mp4`
