# PROJECT: Xiangqi Master

See [AGENTS.md](./AGENTS.md) for full architecture, conventions, and commands.

## Quick Reference

- **Architecture**: 100% client-side Xiangqi training app (React + Vite + TypeScript Web Worker AI + Pikafish NNUE WASM) served via `worker/index.ts` with COOP/COEP headers.
- **Packages**: `@repo/shared` → `@repo/xiangqi-core` → `@repo/web` (`frontend/`).
- **Board Coordinates**: Always use `rowToY()` / `colToX()` from `frontend/src/components/board/coords.ts` (Red at bottom, Black at top, stalemate = loss, Red moves first).
- **Commands**: `pnpm dev`, `pnpm test`, `pnpm run typecheck`, `pnpm run build:web`.
- **Privacy**: Never commit personal hosting URLs, account IDs, or credentials to docs or code.
