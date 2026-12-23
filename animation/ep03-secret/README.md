# 《咪搭喵生活小教室 EP03：不能告訴爸爸媽媽的秘密》動畫原始檔

`bash make.sh out.mp4` 產生 1920x1080、24fps 影片（需求與流程同 `../ep01/README.md`）。

- `timeline.py`：四幕台詞與時間軸；`story.js`：分鏡與演出；`audio.py`：配樂、音效、混音
- `rig_wolf.py`：把狼叔叔的圖（`characters/uncle-wolf/stand.webp`）分成頭、眼珠、眉毛、尾巴、腳；手維持原圖姿勢
- `rooms.js`＋`paint2.js`：親戚聚會的客廳、片名圖（重畫片名需要 npm 套件 `@fontsource/huninn` 解壓到 `font/package/`，授權見 `font/OFL.txt`）

## 配音

| 角色 | 聲音 | 升高半音 |
| --- | --- | --- |
| 咪搭喵 | ElevenLabs Yu-Ting `W0geWfW9qmnEg7xuqNoN` | 2.6 |
| 狼叔叔 | ElevenLabs Hardy `FS8UtxyDrvYcNCxVaziq` | 0 |
| 咪搭媽媽 | 真人錄音（不放進版本庫，重做前需自行放回 `voice/mama_clean.wav`） | 0 |

`words.py` 寫出 `voice/takes.json`（每個字的時間）。從頭重做：`python3 timeline.py && python3 voice.py && bash make.sh out.mp4`
