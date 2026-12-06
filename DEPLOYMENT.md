# Xiangqi Master — Cloudflare Workers + R2 Deployment Guide

> **100% Free · Zero Local Server · Zero VPS · Zero Docker**

Xiangqi Master uses a **Hybrid Browser AI Architecture** hosted completely on Cloudflare's Free Tier:
- **Standard Levels (Lv.1–Lv.4)**: Built-in TypeScript Web Worker AI (~17 KB), instant load.
- **✦ PREMIUM Levels (Lv.5–Lv.6)**: Mainline **Pikafish NNUE WebAssembly** (`pikafish.wasm` ~647 KB + `pikafish.nnue` ~50 MB) running multi-threaded (`pthreads` + `SIMD128`) directly in the user's browser, with the NNUE weights served from **Cloudflare R2 Free Tier** (`/r2/pikafish.nnue`) and cached offline via Cache API.

---

## 1. Kiến trúc triển khai

```
Trình duyệt (Cross-Origin Isolated: COOP/COEP)
  ├── React UI + @repo/xiangqi-core
  ├── Lv.1–Lv.4 (Standard): Web Worker AI (17 KB)
  └── Lv.5–Lv.6 (✦ PREMIUM): Pikafish WASM + Cache API (tải 1 lần ~50 MB)
         ▲
         │ HTTPS
         ▼
Cloudflare Worker (worker/index.ts)
  ├── /*              ──▶ Workers Static Assets (frontend/dist, Free unlimited)
  └── /r2/pikafish.nnue ──▶ Cloudflare R2 Bucket (`xiangqi-nnue`, 10 GB Free, 0 egress fee)
```

---

## 2. Thiết lập Cloudflare R2 (Làm 1 lần duy nhất)

1. Mở [Cloudflare Dashboard](https://dash.cloudflare.com/) → chọn **R2 Object Storage** → bấm **Enable / Activate R2** (gói Free 10 GB/tháng, miễn phí băng thông tải ra — Cloudflare yêu cầu xác nhận bật R2 lần đầu trên dashboard).
2. Đăng nhập Wrangler (nếu chưa):
   ```bash
   npx wrangler login
   ```
3. Chạy lệnh tạo bucket `xiangqi-nnue` và upload `pikafish.nnue` (~50 MB):
   ```bash
   pnpm run r2:setup
   ```

---

## 3. Deploy bằng 1 lệnh từ máy local

```bash
pnpm run deploy
```

Lệnh này tự động build `@repo/shared`, `@repo/xiangqi-core`, `@repo/web` (`frontend/dist`) và chạy `npx wrangler deploy` (upload `worker/index.ts` + static assets + R2 binding theo [wrangler.toml](./wrangler.toml)).

### Kiểm tra local

```bash
# Dev server (tự phục vụ .pikafish-assets/pikafish.nnue tại /r2/pikafish.nnue + COOP/COEP headers)
pnpm dev

# Dry-run kiểm tra Worker + Assets + R2 binding
pnpm run build:web && npx wrangler deploy --dry-run
```
