# 勇者學習大冒險

兒童注音、英文冒險 RPG 網頁遊戲。打開網址即可遊玩，不需要下載 App。

## 線上網址
部署後為：https://你的帳號.github.io/repo名稱/

## 檔案說明
- index.html：遊戲本體。
- audio/：英文單字語音與攻擊音效，必須與 index.html 放在同一層。
- audio-test.html：語音相容性測試頁。
- .nojekyll：讓 GitHub Pages 完整提供所有檔案。
- 404.html：找不到頁面時的提示。

## 部署到 GitHub Pages
1. 建立新 repository（建議先設為 Private 測試，準備公開時再改為 Public）。
2. 把本資料夾的全部內容上傳到 repository 根目錄（包含隱藏檔 .nojekyll）。
3. 到 Settings → Pages，Source 選 Deploy from a branch，Branch 選 main，資料夾選 /(root)。
4. 等待約 1 分鐘，網址即為上方的線上網址。

## 注意
- 語音必須透過 HTTPS 網址播放，GitHub Pages 預設已是 HTTPS。
- 更新遊戲時，覆蓋 index.html 或 audio/ 內的檔案後重新上傳。
- 測試時請強制重新整理（iPhone：長按重新整理；電視：清除瀏覽器快取）。
- Table（桌子）目前沒有語音，會保持靜音。
- 第二階段獎勵尚未寫入主存檔。

## 測試
請依照 TEST_CHECKLIST.md 在 iPhone、電腦與 LG 電視上測試。
