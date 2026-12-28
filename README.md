# Gomoku Brilliant（五子棋妙手大師）

Offline-ready 15×15 Gomoku & Renju brilliant-move studio powered by **Rapfi Mix9svq NNUE Single-Threaded WASM** (GNU GPL-3.0-or-later, 100% local in-browser) with calibrated Lv.1–5 instant AI and Lv.6 Grandmaster + Multi-PV VCF/VCT evaluation.

## Key Features
- **AI Brilliant Styles**: Choose **Standard**, **Magician (`!!`)**, or **Sparring** (invites sharp tactical battles with optional progressive hints; alert defaults to OFF; switches to strongest defense once you land a `!!`).
- **Brilliant Evaluation & Multi-Ply Ghost Stones**: Toggle `◎ Evaluate` and switch between **Best only**, **`!!` Prefer brilliant**, **`◇` Active setup**, and **`⚠` Romantic venture**, with translucent numbered ghost stones (`①②③④`) tracing the forced VCF/VCT follow-up.
- **Curated Setups & Classics**: Load curated Renju 4-3 fork, Free-style double-three, defensive counter-four, and continuous VCF setups inside **Endgame Setup**, or replay annotated classics & VCF puzzles in **Study Mode** (`!! Brilliant` tab & `!! Jump to brilliant`).
- **Full Gomoku & Renju Rules**: Free-style & Renju forbidden-move detection (`3-3`, `4-4`, overline `6+`), post-game top-3 mistake review, QR & PNG board sharing, P2P rooms, 6 eye-care page themes, 18 languages, and single-file `offline.html`.

## Verification
```powershell
node tools/offline.mjs
node --test tools/verify.mjs tests/gomoku-brilliant.test.mjs
```
