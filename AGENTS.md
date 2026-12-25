# PROJECT: Xiangqi Master

## Current Status — Client-Side Hybrid AI Architecture

Xiangqi Master is a **100% browser-based, zero-server** Chinese Chess (Xiangqi) training platform featuring **Player vs. AI across 6 calibrated levels** (`novice`, `beginner`, `club`, `advanced`, `master`, `grandmaster`), plus Puzzles, Openings, Endgames, Local PvP, Sandbox, and Game Review modes.

- **Frontend + Hybrid In-Browser AI**:
  - `frontend/src/engine/ai.worker.ts`: Lightweight TypeScript Web Worker engine powering Standard levels (`novice`..`advanced`) and graceful fallback.
  - `frontend/public/engine/pikafish/` + `frontend/src/engine/pikafish-client.ts`: Mainline **Pikafish NNUE WASM** (`pthreads` + `SIMD128`) powering **✦ PREMIUM** levels (`master` 2200 & `grandmaster` 3000), streaming `pikafish.nnue` (~50 MB) from `/r2/pikafish.nnue` (`worker/index.ts`) and caching via the Cache API.
- **UI/UX**: "Imperial Ink & Warm Sandalwood Atelier" aesthetic (`Be Vietnam Pro` + `Cormorant Garamond` + `Ma Shan Zheng`), with Red/Black side selection, 6-level progression stats (`localStorage`), `✦ PREMIUM` Pikafish WASM badging & download progress, interactive move replay, live Coach Mode, post-game accuracy review, sound effects, 3 locales (`en`/`vi`/`zh`), and responsive desktop/mobile layout.
- **Deployment**: Static assets (`frontend/dist`) + edge worker (`worker/index.ts`) serving COOP/COEP headers and `/r2/pikafish.nnue`. Keep account-specific hosting URLs and credentials private (never commit secrets or personal URLs).

---

## Monorepo Structure

```
root/
├── frontend/                  @repo/web — React + Vite app + in-browser AI engine
├── worker/                    Edge worker entry point (COOP/COEP + /r2/pikafish.nnue)
├── packages/
│   ├── shared/                @repo/shared — Shared types, constants, difficulty configs
│   ├── xiangqi-core/          @repo/xiangqi-core — Rules engine, FEN, move generation
│   └── typescript-config/     Shared TS configs
├── scripts/
│   ├── dev.sh                 Start local web dev server
│   └── setup-r2.sh            Download pinned NNUE & upload to object storage
├── docs/
│   └── architecture.html      Interactive architecture diagram
├── DEPLOYMENT.md              Deployment guide
├── wrangler.toml              Worker & static asset configuration
└── turbo.json                 Build pipeline
```

## Dependency Graph

```
@repo/shared (zero deps)
    ↓
@repo/xiangqi-core (depends on shared)
    ↓
@repo/web (frontend)
```

---

## Key Design Decisions

### Palace / River Orientation

- Red at bottom (rows 0–4), Black at top (rows 5–9)
- Red palace: rows 0–2, cols 3–5
- Black palace: rows 7–9, cols 3–5
- Red forward = row +1 (toward Black)
- Black forward = row -1 (toward Red)
- Stalemate = **LOSS** (unlike Western chess)
- Red moves first

**Rendering:** SVG `y` grows downward, so board rows are mirrored on screen (`screenRow = 9 - row`) to place Red at the bottom (standard Xiangqi view). This lives in `frontend/src/components/board/coords.ts`; every board overlay must compute positions via `rowToY()` / `colToX()` rather than `padding + row * cellSize`. Columns are not mirrored (file `a` stays on the left).

### Pikafish Convention Differences

Pikafish uses chess-like piece letters (`N` = Horse, `B` = Elephant) while the WXF standard uses `H` = Horse, `E` = Elephant. `frontend/src/engine/pikafish-client.ts` handles FEN conversion between WXF and Pikafish conventions.

### Cross-Origin Isolation (SharedArrayBuffer)

Multi-threaded Pikafish WASM (`pthreads`) requires `SharedArrayBuffer`, which requires:
- `Cross-Origin-Opener-Policy: same-origin`
- `Cross-Origin-Embedder-Policy: require-corp`
- `Cross-Origin-Resource-Policy: same-origin`

These headers are injected by `frontend/vite.config.ts` in local dev and by `worker/index.ts` in production.

---

## Common Commands

```bash
pnpm setup          # Install dependencies & build packages
pnpm dev            # Start Vite dev server at http://localhost:5173
pnpm test           # Run Vitest unit tests
pnpm run typecheck  # Typecheck all workspace packages
pnpm run build:web  # Build shared, xiangqi-core, and frontend/dist
pnpm run deploy     # Build and deploy using local wrangler.toml
```
