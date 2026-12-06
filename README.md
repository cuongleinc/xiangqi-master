# 🏯 Xiangqi Master

<div align="center">

**Nền tảng Luyện Cờ Tướng Cùng AI — 6 Cấp Độ · Chạy Trực Tiếp Trên Trình Duyệt**

**🚀 Live: [xiangqi-master.cuonglh2807.workers.dev](https://xiangqi-master.cuonglh2807.workers.dev)**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)](https://react.dev/)
[![Web Worker AI](https://img.shields.io/badge/Engine-Web%20Worker%20AI-D4AF6A)](./frontend/src/engine)
[![Cloudflare Workers](https://img.shields.io/badge/Deploy-Cloudflare%20Workers%20Free-F38020?logo=cloudflare)](./wrangler.toml)
[![License](https://img.shields.io/badge/License-MIT-green)](./LICENSE)

</div>

---

## ✨ Tính năng nổi bật

- 🤖 **Chuyên sâu Luyện tập Đấu với Máy (6 Cấp Độ · Hybrid Engine)**:
  - **Standard AI (Lv.1–Lv.4)**: **Nhập Môn (800)**, **Sơ Cấp (1100)**, **Trung Cấp (1400)**, **Cao Cấp (1700)** — Web Worker TypeScript siêu nhẹ (~17 KB), tải tức thì.
  - **✦ PREMIUM · Pikafish NNUE WASM + Cloudflare R2 (Lv.5–Lv.6)**: **Kỳ Thủ (2200)** và **Đại Sư (3000)** — chạy chính thống **Pikafish NNUE WebAssembly** đa luồng ngay trên trình duyệt, tải mạng nơ-ron (~50 MB) từ Cloudflare R2 và lưu cache offline.
  - Chọn cầm **Quân Đỏ (Tiên)** hoặc **Quân Đen (Hậu)** tự do.
- 🧠 **Engine AI Web Worker (Zero Server)**:
  - Tìm kiếm **Alpha-Beta PVS**, **Iterative Deepening**, **Transposition Table** (Zobrist 64-bit), **Quiescence Search**, **Null-Move Pruning**, **LMR** và **Opening Book** cổ điển (Pháo đầu, Bình Phong Mã, Thuận Pháo, Tiên Nhân Chỉ Lộ, Phi Tượng...).
- 🎨 **Giao diện "Imperial Ink & Warm Sandalwood Atelier"**:
  - Bàn cờ gỗ đàn hương ấm với đủ dấu hoa thị Pháo/Tốt truyền thống, quân cờ chạm khắc tương phản cao, thanh đánh giá thế cờ trực quan, hiển thị quân đã ăn và chênh lệch lực lượng.
- 🎓 **Công cụ Hỗ trợ Luyện tập**:
  - **AI Coach Mode** (có thể bật/tắt để thi đấu thực chiến), **Gợi ý nước đi** (mũi tên trực quan), **Đi lại (Undo)**, **Xem lại từng nước (Replay `|< < > >|`)**, **Chấm điểm nước đi** & **Tổng kết độ chính xác sau ván đấu**.
  - Lưu tiến độ thắng/thua/hòa từng cấp độ và ván đang chơi dở vào `localStorage`.
- 🌐 **Đa ngôn ngữ**: Tiếng Việt, English, 中文.
- ☁️ **Deploy 100% Miễn phí trên Cloudflare Workers Static Assets**: Không cần VPS, không cần mở máy local.

---

## 🚀 Phát triển & Deploy

```bash
# 1. Cài đặt & build các package nội bộ (lần đầu)
pnpm setup

# 2. Chạy dev server tại http://localhost:5173 (không cần Docker)
pnpm dev

# 3. Chạy unit tests
pnpm test

# 4. Nạp file pikafish.nnue lên Cloudflare R2 (1 lần đầu tiên sau khi bật R2)
pnpm run r2:setup

# 5. Build production & Deploy lên Cloudflare Workers (1 lệnh)
pnpm run deploy
```

Xem chi tiết hướng dẫn triển khai và tự động deploy qua GitHub tại [DEPLOYMENT.md](./DEPLOYMENT.md).

---

## 🏗️ Cấu trúc Monorepo

📊 Xem sơ đồ kiến trúc hệ thống tương tác tại [docs/architecture.html](./docs/architecture.html).

| Package | Vai trò |
|---|---|
| `@repo/shared` | Kiểu dữ liệu, cấu hình 6 cấp độ AI, hằng số dùng chung |
| `@repo/xiangqi-core` | Luật Cờ Tướng, FEN, sinh nước đi hợp lệ, chấm điểm nước đi |
| `@repo/web` | Ứng dụng React + Web Worker AI Engine (`frontend/src/engine`) |
| `@repo/api` / `@repo/engine-client` | Legacy NestJS/Pikafish backend (không cần dùng cho bản web Cloudflare) |
