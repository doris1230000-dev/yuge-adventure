# 《咪搭喵生活小教室 EP02：他是故意的嗎？》動畫原始檔

`bash make.sh out.mp4` 產生 1920x1080、24fps 影片（需求與流程同 `../ep01/README.md`）。

- `timeline.py`：五幕台詞與時間軸；`story.js`：分鏡與演出；`audio.py`：配樂、音效、混音
- `props.js`：積木、撲滿、想像泡泡；`rooms.js`＋`paint2.js`：幼兒園教室、片名圖（重畫片名需要 npm 套件 `@fontsource/huninn` 解壓到 `font/package/`，授權見 `font/OFL.txt`）
- 所有角色的手固定不動；霸霸羊用原圖的抱胸姿勢

## 配音

| 角色 | 聲音 | 升高半音 |
| --- | --- | --- |
| 咪搭喵 | ElevenLabs Yu-Ting `W0geWfW9qmnEg7xuqNoN` | 2.6 |
| QQ兔 | ElevenLabs Nydia `92woP8p2Xhz1bZO9vExr` | 2.5 |
| 霸霸羊 | ElevenLabs 小宇 Yu `fQj4gJSexpu8RDE2Ii5m` | 5 |
| 咪搭媽媽 | 真人錄音（不放進版本庫，重做前需自行放回 `voice/mama_clean.wav`） | 0 |

`words.py` 寫出 `voice/takes.json`（每個字的時間）。從頭重做：`python3 timeline.py && python3 voice.py && bash make.sh out.mp4`
