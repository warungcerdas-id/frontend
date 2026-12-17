# WarungCerdas — Frontend

[![CI](https://github.com/warungcerdas-id/frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/warungcerdas-id/frontend/actions/workflows/ci.yml)

A mobile-first web app for small Indonesian grocery shops (*warung*) to record sales and track stock. Built around a real case study, Toko Dede.

Capstone project, Asah 2026, team A26-CS184.

## Features

| Module | What it does |
|---|---|
| Cashier (Kasir) | Product search, quick entry (`telur 2 kg, kopi 3`), weighed goods, saving transactions |
| Products (Produk) | List, create, edit, and delete products |
| Stock (Stok) | Stock list, batches and expiry dates, stock-in, physical stock check |
| AI (center tab) | Count 8 packaged products from one photo (beta), link each detected SKU to a catalog product, open Stok masuk with the amount filled in |
| Recap (Rekap) | Daily summary, transaction history, stock-in history, stock mutations, export |
| Other | Dashboard, settings, user guide |

## Stack

| Layer | Technology |
|---|---|
| UI | React 19 |
| Build tool | Vite 7 |
| Styling | Tailwind CSS 4 (design tokens in `src/index.css`) |
| HTTP | Axios |
| Routing | Custom hash router (no React Router) |
| Unit tests | `node --test` |
| E2E tests | Playwright |
| CI | GitHub Actions |

## Getting started

Requires Node.js 20.19 or newer.

```bash
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5173. With `VITE_USE_MOCK=true` the app runs on simulated data with no backend. Login is still required, as in the real app: any username with password `password123`.

## Environment variables

| Name | Description |
|---|---|
| `VITE_USE_MOCK` | `true` uses simulated data, `false` uses the REST API |
| `VITE_API_BASE_URL` | Backend base URL. Local: `http://localhost:5000/api/v1`. Production: `https://warungcerdas-backend.onrender.com/api/v1` |
| `VITE_AI_BASE_URL` | Photo detection service (Hugging Face Space): `https://ali1618-warungcerdas-sku-detector.hf.space`. Required when `VITE_USE_MOCK=false`; without it photo scan shows an error |

The backend on Render sleeps when idle. On startup the app wakes it through `/health` (30 s per attempt, retried once; a cold start was measured at about 38 s).

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run unit tests (logic and services) |
| `npm run test:e2e` | Run browser tests. Start `npm run dev` first; on first run, `npx playwright install chromium` |

### Testing failure scenarios

In mock mode, add `?mock=<scenario>` before the `#`, for example `/?mock=scanfail#/stok/masuk`.

| Scenario | Simulates |
|---|---|
| `fail` | Server error |
| `timeout` | Request timeout |
| `offline` | No network |
| `loadfail` | Initial load failure |
| `empty` | Empty data |
| `aifail` | Product category/unit suggestion failure |
| `scanfail` | Photo scan failure |
| `scanempty` | Photo scan with no detections |

To test the real Axios path against a contract-shaped stub, run `node tests/e2e/stub-server.mjs` (login `pakdede` / `password123`), then start the app with `VITE_USE_MOCK=false VITE_API_BASE_URL=http://localhost:4100/api/v1`.

## Project structure

| Path | Contents |
|---|---|
| `src/app/` | App shell, router, splash screen, bottom navigation, desktop rail |
| `src/components/ui/` | Shared UI components (Button, Sheet, icons, ...) |
| `src/features/` | One folder per module: `kasir`, `produk`, `stok`, `scan`, `rekap`, `dasbor`, `auth` |
| `src/lib/` | Formatting, date, and parsing helpers |
| `src/services/` | HTTP client, backend contract adapters, mock data |
| `tests/` | Unit tests; browser tests in `tests/e2e/` |
| `docs/` | Integration notes, guides, test log, implementation plans |
| `.github/workflows/` | CI pipeline |

## Documentation

| Document | Description |
|---|---|
| [CONTRIBUTING.md](CONTRIBUTING.md) | Branching, commit convention, pull requests |
| [AGENTS.md](AGENTS.md) | Rules for AI coding assistants |
| [docs/catatan-integrasi-backend.md](docs/catatan-integrasi-backend.md) | Backend contract mapping and open questions |
| [docs/superpowers/plans/](docs/superpowers/plans/) | Implementation plans |
| [docs/panduan-kasir.md](docs/panduan-kasir.md) | Cashier user guide |
| [docs/test-log.md](docs/test-log.md) | Manual and browser test log |

## Related repositories

| Repository | Description |
|---|---|
| [backend](https://github.com/warungcerdas-id/backend) | REST API (Express, TypeScript, PostgreSQL). Contract in `docs/api-contract.md` |
| [ai-service](https://github.com/warungcerdas-id/ai-service) | Photo SKU detector (YOLOv11s, ONNX, FastAPI) on Hugging Face Spaces |
| ai-service-preprocessing-modelling-documentation | Dataset, training, and evaluation pipeline for the detector |

## Team

| Name | Role |
|---|---|
| Hamim | Frontend |
| Yusuf | Frontend |
| Yasyfi | Backend |
| Hafiz | AI |
