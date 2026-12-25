# Xiangqi Master — Deployment Guide

> **Zero Local Server · Zero VPS · Zero Docker**

Xiangqi Master uses a **Hybrid In-Browser AI Architecture** deployed as static assets alongside an edge worker that sets the required Cross-Origin Isolation headers (`COOP`/`COEP`) and serves the Pikafish NNUE weights:
- **Standard Levels (Lv.1–Lv.4)**: Built-in TypeScript Web Worker AI (~17 KB), instant load.
- **✦ PREMIUM Levels (Lv.5–Lv.6)**: Mainline **Pikafish NNUE WebAssembly** (`pikafish.wasm` ~647 KB + `pikafish.nnue` ~50 MB) running multi-threaded (`pthreads` + `SIMD128`) directly in the browser, with the NNUE weights streamed from object storage (`/r2/pikafish.nnue`) and cached offline via the Cache API.

---

## 1. Deployment Architecture

```
Browser (Cross-Origin Isolated: COOP/COEP)
  ├── React UI + @repo/xiangqi-core
  ├── Lv.1–Lv.4 (Standard): Web Worker AI (~17 KB)
  └── Lv.5–Lv.6 (✦ PREMIUM): Pikafish WASM + Cache API (one-time ~50 MB download)
         ▲
         │ HTTPS
         ▼
Edge Worker (worker/index.ts)
  ├── /*                 ──▶ Static Assets (frontend/dist)
  └── /r2/pikafish.nnue  ──▶ Object Storage Bucket (configured in wrangler.toml)
```

---

## 2. One-Time Object Storage Setup

1. Enable object storage (R2) in your own hosting dashboard.
2. Authenticate the CLI locally:
   ```bash
   npx wrangler login
   ```
3. Configure your worker name and bucket name in `wrangler.toml`, then upload `pikafish.nnue` (~50 MB):
   ```bash
   pnpm run r2:setup
   ```

---

## 3. Production Build & Deploy

```bash
pnpm run deploy
```

This builds `@repo/shared`, `@repo/xiangqi-core`, and `@repo/web` (`frontend/dist`), then deploys `worker/index.ts` and the static assets using your local `wrangler.toml` configuration.

### Local Verification

```bash
# Local dev server (serves .pikafish-assets/pikafish.nnue at /r2/pikafish.nnue with COOP/COEP headers)
pnpm dev

# Dry-run build & deployment check
pnpm run build:web && npx wrangler deploy --dry-run
```
