# 勇者學習大冒險

兒童注音、英文冒險 RPG 網頁遊戲，打開網址即可遊玩。

## 部署到 GitHub Pages
1. 建立新 repository（建議先 Private 測試，準備公開時再改 Public）。
2. 把本資料夾的全部內容上傳到 repository 根目錄，包括隱藏檔 .nojekyll。
3. Settings → Pages → Source 選 Deploy from a branch，Branch 選 main，資料夾選 /(root)。
4. 約 1 分鐘後網址為 https://你的帳號.github.io/repo名稱/

## 檔案
- index.html：遊戲本體（圖片與程式已內嵌）。
- audio/：英文單字語音與攻擊音效，必須與 index.html 同層。
- audio-test.html：語音相容性測試頁。
- TEST_CHECKLIST.md：測試清單。
- .nojekyll：讓 GitHub Pages 完整提供所有檔案。

## 注意
- Table（桌子）目前沒有語音，會保持靜音。
- 第二階段獎勵尚未寫入主存檔。
- 食物目前只有一種庫存，皇冠仍用 emoji 暫代。
- 公開前請確認美術與語音授權。
