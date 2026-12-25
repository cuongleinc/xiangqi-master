# 🏯 Xiangqi Master

<div align="center">

**AI-Powered Chinese Chess (Xiangqi) Training Platform — 6 Calibrated Levels · Runs Directly in the Browser**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)](https://react.dev/)
[![Web Worker AI](https://img.shields.io/badge/Engine-Web%20Worker%20AI-D4AF6A)](./frontend/src/engine)
[![License](https://img.shields.io/badge/License-MIT-green)](./LICENSE)

</div>

---

## ✨ Key Features

- 🤖 **Player vs. AI Training (6 Calibrated Levels · Hybrid In-Browser Engine)**:
  - **Standard AI (Lv.1–Lv.4)**: **Novice (800)**, **Beginner (1100)**, **Club (1400)**, **Advanced (1700)** — lightweight TypeScript Web Worker engine (~17 KB) with instant load.
  - **✦ PREMIUM · Pikafish NNUE WASM (Lv.5–Lv.6)**: **Master (2200)** and **Grandmaster (3000)** — runs multi-threaded **Pikafish NNUE WebAssembly** directly in the browser, streaming the neural network weights (~50 MB) on demand and caching them offline via the Cache API.
  - Play freely as either **Red (first move)** or **Black (second move)**.
- 🧠 **Zero-Server Web Worker AI Engine**:
  - **Alpha-Beta PVS**, **Iterative Deepening**, **64-bit Zobrist Transposition Table**, **Quiescence Search**, **Null-Move Pruning**, **Late Move Reductions (LMR)**, and a classical **Opening Book** (Central Cannon, Screen Horse, Same-Direction Cannon, Pawn Opening, Elephant Opening, etc.).
- 🎨 **"Imperial Ink & Warm Sandalwood Atelier" Interface**:
  - Warm sandalwood board with traditional Cannon/Soldier star markings, high-contrast carved pieces, live evaluation bar, captured pieces display, and material difference tracking.
- 🎓 **Training & Study Tools**:
  - **AI Coach Mode** (toggleable for competitive play), **Move Hints** (visual arrows), **Undo**, **Step-by-Step Replay (`|< < > >|`)**, **Move Classification**, and **Post-Game Accuracy Review**.
  - **Puzzles**, **Openings Explorer**, **Endgame Trainer**, **Local PvP**, and **Sandbox** modes.
  - Persists win/loss/draw stats per level and in-progress games in `localStorage`.
- 🌐 **Multi-Language UI**: English, Vietnamese (Tiếng Việt), and Chinese (中文).

---

## 🚀 Development

```bash
# 1. Install dependencies & build workspace packages (first time)
pnpm setup

# 2. Start the local dev server at http://localhost:5173
pnpm dev

# 3. Run unit tests
pnpm test

# 4. Run typecheck across all packages
pnpm run typecheck

# 5. Build for production
pnpm run build:web
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for deployment instructions.

---

## 🏗️ Monorepo Structure

📊 View the interactive system architecture diagram in [docs/architecture.html](./docs/architecture.html).

| Package | Role |
|---|---|
| `@repo/shared` | Shared TypeScript types, 6-level AI configuration, and constants |
| `@repo/xiangqi-core` | Xiangqi rules engine, FEN parser/serializer, legal move generation, move classification |
| `@repo/web` | React + Vite web application & in-browser Web Worker / Pikafish WASM AI (`frontend/src/engine`) |
| `worker/` | Edge worker entry point serving static assets with COOP/COEP headers and NNUE weights |
