# Gomoku Brilliant (`gomoku-brilliant`) — Project Knowledge

## 🎯 願景、憲法與真人原話（神聖不可動）
- 真人需求（2026-12-28）：「把妙手大師（Brilliant 版）體驗延伸到五子棋／連珠（`gomoku-brilliant`）——介面按鈕與五子棋大師一致；電腦多『魔術師 !! / 陪練餵球（提醒預設關閉）』選項；我方評估多『偏好妙手 / 主動鋪陳 / 冒險奇襲』選項；有妙手可能時以半透明編號虛影棋子標出後續 2–4 步連殺走法；擺殘局內建精選妙手起手；名局打譜提供妙手專區與跳轉；嚴禁沿用母版統計路徑與歷史下載檔名。」

## 💡 給人看的技術真相與決策依據
- **五子棋／連珠的算殺妙手美學**：最強的妙手往往不是直觀追著打，而是**遠方靜手做殺（VCT）、連珠合法四三絕殺、防禦兼反沖四奪先手、以及連續沖四（VCF）必勝鏈**。
- **Rapfi Mix9svq NNUE WASM + 快速 PV 虛影**：評估模式使用 Rapfi NNUE WASM 多變搜尋（YXNBEST），搭配 `GomokuLiteAI` 瞬間補全 2–4 步攻防主變並以半透明編號虛影棋子（①②③④）視覺化呈現。
- **零殘留母版 slug**：`config.js`、`site.js`、`versions.js`、`tools/history.mjs`、`tools/directory-names.mjs`、`tools/verify.mjs`、`index.html`、`sw.js`、`manifest.webmanifest`、`sitemap.xml`、`robots.txt`、`docs/RIGHTS.md`、`.github/workflows/verify.yml` 全面獨立為 `gomoku-brilliant`，並由單元測試強制檢查。

## ⭐ 核心決策與踩坑解法
- `.eval-bar[hidden] { display: none !important; }` 確保桌機 `display: flex` 不會覆蓋 `[hidden]` 屬性；`.eval-slot.has-brilliant` 採無縫 2 欄連體邊框（`gap: 0`）。
- 手機端（`<= 719px`）隱藏 `.mode-badge` 避免標題與難度下拉擠壓截字；`#helpDialog` 底部連結採 `id="moreApps"` 通過 `stability-lint --strict`。

## 📥 近期收件區
- v001 首發完成並通過全套硬防線與獨立評審團 2.1 驗收，待 GH 發布員單線建倉與 Pages 發布。
