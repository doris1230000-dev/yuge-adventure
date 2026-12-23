# 咪搭喵生活故事 EP02《為什麼他有，我沒有？》動畫原始檔

`bash make.sh out.mp4` 產生 1920x1080、24fps 影片（需求與流程同 `../ep01/README.md`）。

- `timeline.py`：五幕台詞與時間軸；`story.js`：分鏡與演出；`audio.py`：配樂、音效、混音
- `props.js`：遙控車、撲滿、硬幣、積木、想像泡泡；`rooms.js`＋`paint2.js`：客廳、房間、片名圖
- `rig_mama.py`：直接用客戶的站姿、坐姿圖（`characters/mita-mama/stand.webp`、`sit.webp`），只分出頭、眼、尾巴、腳（接在 `rig.py`、`rig_mita.py` 後執行）
- 客戶指定媽媽、咪搭喵的手不要動：媽媽用原圖，咪搭喵手臂固定在原圖角度；QQ兔比照固定
- 重畫片名需要 npm 套件 `@fontsource/huninn` 解壓到 `font/package/`（粉圓體，授權見 `font/OFL.txt`）

## 配音

| 角色 | 聲音 | 升高半音 |
| --- | --- | --- |
| 咪搭喵 | ElevenLabs Yu-Ting `W0geWfW9qmnEg7xuqNoN` | 2.6 |
| QQ兔 | ElevenLabs Nydia `92woP8p2Xhz1bZO9vExr` | 2.5 |
| 咪搭媽媽 | 真人錄音（不放進版本庫，重做前需自行放回 `voice/mama_clean.wav`） | 0 |

從頭重做：`python3 timeline.py && python3 voice.py && bash make.sh out.mp4`
