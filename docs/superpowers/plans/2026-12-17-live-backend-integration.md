# Live Backend Integration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prove every screen works against the real backend on Render (`VITE_USE_MOCK=false`), fix any mismatch on the frontend side, and hand the remaining gaps to the backend team in writing.

**Why:** All screens were built and tested against the mock and a local stub server. The live API (Express + TypeScript + PostgreSQL) has not been exercised end to end from this app.

**Architecture:** No new architecture. Fixes go in `src/services/*` adapters only; components keep their current shapes. Mock data in `src/services/mock/` must be updated to match whatever the live API actually returns.

**Tech Stack:** Axios services, `node --test`, Playwright, backend contract in `../backend/docs/api-contract.md` and `../backend/docs/openapi.json` (read-only).

**Backend facts to keep in mind:**
- Base URL `https://warungcerdas-backend.onrender.com/api/v1`. Cold start measured at about 37 s.
- Success envelope `{success, message, data}`; error envelope `{success: false, error_code, message, errors[]}`.
- 18 endpoints: health; auth login/me; products suggest-meta/list/create/get/patch/delete; batches create/list/dispose; transactions create/list/get; recap summary/mutations/export.
- `suggest-meta` has no AI model behind it and always returns its fallback. The UI must not present it as AI.
- Sales deduct batches FEFO (nearest expiry first).

---

### Task 1: Contract diff

- [x] Compare `src/services/*Service.js` against `openapi.json` endpoint by endpoint: path, method, query params, body fields, response fields, error codes.
- [x] Record every mismatch in a table at the bottom of this file ("Findings"). Do not fix yet.

### Task 2: Live smoke test

**Run by a team member, not by an AI agent:** this logs in to the production backend and writes real data. Use a test account from the backend team. Do not use production data you cannot clean up.

- [ ] `.env`: `VITE_USE_MOCK=false`, `VITE_API_BASE_URL` = Render URL. Start `npm run dev`.
- [ ] Walk each flow and note results in "Findings":
  - [ ] First open in a tab: the splash covers the server wake (`/health`, up to 30 s, retried once) and shows the cold-start message. Refreshes open at once; requests wait for the wake, and Login says the server is waking after 5 s.
  - [ ] Login, wrong password, expired token -> back to login with cart kept.
  - [ ] Products: list, create, edit, delete, categories and units match backend enums.
  - [ ] Stock-in: create batch with and without expiry date; dispose batch.
  - [ ] Cashier: normal sale, weighed item (2 decimals), `409 INSUFFICIENT_STOCK` -> continue with `allow_negative_stock: true`, retry after timeout with the same `idempotency_key`.
  - [ ] Recap: summary for today, transaction list and detail, mutations, export download.
- [ ] Check the browser console and network tab for errors during each flow.

### Task 3: Fix frontend mismatches

- [ ] For each frontend-side mismatch from Tasks 1-2: write a failing test in `tests/services.test.js`, fix the adapter, update the mock to the same shape.
- [ ] One commit per fix: `fix(api): <what>`.
- [ ] `npm test` passes after each commit.

### Task 4: Backend gaps hand-off

- [ ] Update `docs/catatan-integrasi-backend.md` with confirmed gaps. Known candidates:
  - Stock adjustment from a physical count (no endpoint; proposal `POST /stock/adjustments`).
  - Editing a batch expiry date (no endpoint; proposal `PATCH /batches/:id`).
  - Same idempotency key with different items returns the old transaction instead of rejecting.
  - Expired quantity per product not returned by `GET /products`.
  - No idempotency for `POST /products` and `POST /batches`.
  - No SKU field on products (blocks reliable photo-scan matching; see the photo scan plan).
- [ ] Send the list to Yasyfi (backend) and agree which, if any, land before 20 Dec. Mark the rest as known limitations.
- [ ] Commit: `docs: update backend integration notes`

### Task 5: Verify

- [ ] Repeat the Task 2 checklist once more after fixes.
- [ ] `npm test`, `npm run build` pass. Open PR `fix(api): align services with live backend`.

---

## Findings

Task 1 done 17 Dec 2026 against `api-contract.md` and `openapi.json` (backend `5811897`).

**Result: no frontend mismatches found.** Every path, method, query parameter, and request body field the services send exists in the contract, and every snake_case response field the services read appears in the contract or OpenAPI file.

| Area | Expected (contract) | Actual | Side to fix | Status |
|---|---|---|---|---|
| All 18 endpoints | Paths and methods per `openapi.json` | All called with matching paths and methods (health, auth x2, products x6, batches x3, transactions x3, recap x3) | - | OK |
| `GET /recap/export` rows | `transaction_id` not listed in `api-contract.md` | Backend query returns `t.id AS transaction_id` (`recapController.ts`); frontend reads it | Backend docs | Ask Yasyfi to document the field |
| `GET /products` filters | `search`, `category`, `is_favorite`, `low_stock` supported | Frontend loads all and filters on the client | - | OK for shop-sized catalogs |
| `GET /batches?exp_status` | Supported | Not used; frontend filters by `exp_status` on the client | - | OK |
| `GET /health` live | 200, cold start | 200 after 37.7 s (17 Dec 2026) | - | Exceeds the 30 s timeout; fixed by one retry (see note) |
| `POST /products/suggest-meta` | AI suggests category and unit from a product name | Backend posts JSON `{product_name}` to `AI_SERVICE_URL/predict`, but the only AI service (`ai-service`, YOLOv11s) takes a multipart **photo** at `/predict` and has no text model. Every call ends in `fallback: true` | Backend + AI team | Ask Yasyfi and Hafiz: drop the AI wording or build a text model. Frontend must not label the result "AI" while it is a fallback |

Note: the measured cold start (37.7 s) is longer than the 30 s `/health` timeout, so `/health` is retried once. The splash plays once per browser tab so refreshes during a shift are instant; requests wait for the wake, and Login shows "Server sedang bangun" after 5 s.
