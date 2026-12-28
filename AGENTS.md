# Gomoku Brilliant (`gomoku-brilliant`) — Project Guide

- Standalone 15×15 Gomoku & Renju Brilliant-move studio derived from `gomoku-master`, powered by **Rapfi Mix9svq NNUE Single-Threaded WASM** (GNU GPL-3.0-or-later, 100% local in-browser + offline single-file HTML) with calibrated Lv.1–5 instant AI and Lv.6 Grandmaster + Multi-PV VCF/VCT evaluation.
- Features:
  - **Gomoku/Renju Brilliant Classifier (`brilliant.js`)**: Detects quiet killer / VCT setups (`靜手做殺`), legal Renju 4-3 forks (`四三絕殺`), defensive counter-fours (`防禦兼反沖四`), double-three / double-four forks (`雙活三／雙沖四`), multi-step VCF chains (`連續沖四算殺`), and unique defensive saves (`絕境唯一防殺`).
  - **AI Styles**: Standard / Magician (`!!`) / Sparring (feeds sharp tactical positions; alert defaults OFF; switches to strongest defense on `!!`).
  - **Player Eval Brilliant Modes**: Best only (`off`) / `!! Prefer brilliant` / `◇ Active setup` / `⚠ Romantic venture` + translucent numbered multi-ply ghost stones (`①②③④`, default 4 plies, configurable 0/2/4).
  - **Curated Setups & Classics**: 6 curated 15×15 Renju/Freestyle setups inside Endgame Setup (`擺殘局`) + `!! Brilliant` filter & jump button in Study Mode (`名局打譜`).
- Commands:
  - Build single-file offline HTML: `node tools/offline.mjs`
  - Verify & unit tests: `node --test tools/verify.mjs tests/gomoku-brilliant.test.mjs`
  - Hard gates: `node ../webapp-kit/tools/test-profile.mjs . --require-confirmed`, `node ../webapp-kit/tools/stability-lint.mjs . --strict`, `node ../webapp-kit/tools/stability-smoke.mjs .`
