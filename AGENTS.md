# AGENTS.md

Instructions for AI coding assistants working in this repository (Claude, Copilot, Cursor, Codex, Gemini, and others). Humans should read [CONTRIBUTING.md](CONTRIBUTING.md) as well.

## Project

WarungCerdas frontend: a mobile-first web app for a small Indonesian grocery shop to record sales and stock. UI copy is Indonesian; code, comments, commits, and docs are English.

- Stack: React 19, Vite 7, Tailwind CSS 4 (tokens in `src/index.css` under `@theme`, no `tailwind.config`), Axios.
- Routing: hash-based, custom (`src/app/routes.jsx`). No React Router.
- Tests: `node --test` for logic and services, Playwright for e2e.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server on http://localhost:5173 |
| `npm test` | Unit tests (must pass before every commit) |
| `npm run build` | Production build (must pass before every PR) |
| `npm run test:e2e` | Browser tests (needs `npm run dev` running) |

## Layout

| Path | Contents |
|---|---|
| `src/app/` | App shell, router, splash, bottom nav, desktop rail |
| `src/components/ui/` | Shared UI components |
| `src/features/<module>/` | One folder per screen group: `kasir`, `produk`, `stok`, `scan`, `rekap`, `dasbor`, `auth` |
| `src/lib/` | Formatting, dates, parsing helpers |
| `src/services/` | HTTP client, backend contract adapters, mock data |
| `tests/` | Unit tests and `tests/e2e/` |
| `docs/` | Integration notes, guides, plans (`docs/superpowers/plans/`) |

## Rules

1. **Sibling repos are read-only.** Never modify `../backend`, `../ai-service`, or `../ai-service-preprocessing-modelling-documentation`. Read them for reference only.
2. **Follow the API contract exactly.** Source of truth: `../backend/docs/api-contract.md` and `../backend/docs/openapi.json`. For photo scan: `../ai-service-preprocessing-modelling-documentation/API_CONTRACT.md`. Do not invent endpoints, fields, or response shapes.
3. **If the contract is unclear or incomplete, ask.** Do not guess. Record open questions in `docs/catatan-integrasi-backend.md`.
4. **Components never talk to the backend directly.** All HTTP goes through `src/services/`, which maps backend fields to frontend shapes. The mock in `src/services/mock/` must return the same shapes.
5. **Base URLs come from env vars** (`VITE_API_BASE_URL`, `VITE_AI_BASE_URL`). Never hardcode them.
6. **Every API call has a loading state and an error state.**
7. **Do not shorten timeouts.** The backend runs on Render and can take 30+ seconds to wake. Keep 30 s for `/health` and 15 s for other requests.
8. **Use design tokens** from `src/index.css` (`bg-canvas`, `text-ink-2`, `rounded-field`, ...). No raw hex colors in components.
9. **Follow existing structure, style, and libraries.** Ask before adding any dependency.
10. **Never commit or push unless the user asks.** Never commit `.env` or print its contents.
11. **Commits follow Conventional Commits** as described in [CONTRIBUTING.md](CONTRIBUTING.md).

## Design

Figma file "Warung Cerdas": use only the **Hi-Fi Mobile v2 · WarungCerdas** page (mobile) and the desktop page (including "D7 Aturan responsif"). "Hi-Fi Mobile v1" is obsolete; ignore it.

## Current state

- Mobile and desktop layouts are built. Desktop gaps are listed in `docs/superpowers/plans/2026-12-17-desktop-layout.md`.
- Some features wait on backend endpoints that do not exist yet; see `docs/catatan-integrasi-backend.md`.
- Planned work lives in `docs/superpowers/plans/`.
