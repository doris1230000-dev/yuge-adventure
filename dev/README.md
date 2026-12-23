# 恐龍世界開發檔（尚未上線）
`stage10/` 是恐龍世界；正式版 `index.html` 還沒有載入它，只有測試版（`--dino`）有。
接手：先照 breakfast 的 `handoff/setup.sh` 還原 `/home/user/brave`，再把這裡的 `patch_bundle.py`、`build_previews.sh` 複製到 `/home/user/brave/tools/`，兩個測試檔複製到 breakfast 的 `stage4-integration/tests/`，執行 `build_previews.sh`。
上線時：在 `build_previews.sh` 正式版那行加 `--dino`，並移除本資料夾。玩法：第一層快跑、第二層修吊橋、第三層火山大砲／漂流／長頸龍、第四層五種輪流（`stage10.js` 的 `GAMES`）。收起來的舊玩法：疊蛋、跳舞在 `old_stage10_stack_dance.*`，拔河、搬家在 `old_stage10_tug_sort.*`，孵蛋、挖化石、餵恐龍在 `old_stage10_egg_dig_feed.*`。
