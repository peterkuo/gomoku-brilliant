# Handoff — `gomoku-brilliant` (五子棋妙手大師)

- **狀態**：`v001` 首發本機開發與硬防線驗收完成，**待 GH 發布員單線建倉、推送、啟用 GitHub Pages 並投遞 `directory-queue`**。
- **核心技術**：Rapfi Mix9svq NNUE Single-Threaded WASM（GNU GPL-3.0-or-later，純本機瀏覽器＋單檔離線 `offline.html`）＋ `GomokuBrilliant`（靜手 VCT、連珠四三殺、防禦兼反沖四、雙活三／雙沖四、VCF 連續算殺判定、多步編號虛影棋子、魔術師／陪練 AI、6 組精選起手、名局 `!!` 專區與跳轉）。
- **驗證紀錄**：
  - `node tools/offline.mjs`：已重建單檔 `offline.html`
  - `node --test tools/verify.mjs tests/gomoku-brilliant.test.mjs`：全數 PASS（含零殘留 `gomoku-master` slug 回歸測試）
  - `node ../webapp-kit/tools/test-profile.mjs . --require-confirmed`：PASS
  - `node ../webapp-kit/tools/stability-lint.mjs . --strict`：0 error(s), 0 warn(s)
  - `node ../webapp-kit/tools/stability-smoke.mjs .`：8/8 gates PASS
  - 獨立唯讀評審團 2.1（Round 2 實看桌機／手機 5 張 Playwright 截圖與零殘留稽核）：**96 / 100 PASS**（0 P0、0 P1）
- **下一步（交 GH 發布員）**：
  1. 建立公開倉 `peterkuo/gomoku-brilliant` 並推送 `main`
  2. 啟用 GitHub Pages（`https://peterkuo.github.io/gomoku-brilliant/`）
  3. 投遞 `directory-queue` 登記至 `webApps` 總目錄

## 2026-12-29 多語增量（v002）

補齊妙手評估風格選項。依 R234 r2 核對 18 語入口、德語與阿語切換及已存偏好，已重建 offline.html。verify、嚴格 lint、smoke 通過。由 v001 升至 v002。僅複驗此變動及直接影響，未重評整款。

## 2026-12-29　R236 單庫驗證

預覽及煙霧測試依頁面實際依賴允許 brilliant.js。固定 gzip 的 OS 欄位與既有離線檔一致，逐筆解壓核對原始位元組，保留整檔重建比對。僅調整開發工具與測試，交付內容與版號不變。
