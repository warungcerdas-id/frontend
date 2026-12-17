# Photo Scan (Beta) Hardening Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** In progress on `feature/ai-photo-scan` (17 Dec 2026). The center AI tab is now the photo scan page (`src/features/scan/ScanPage.jsx`); the old rule-based Asisten page was removed. Task 0 decisions are still open.

**Goal:** Make photo stock counting match detected items to the right products reliably, and be honest in the UI about what it can do.

**Why:** The detector recognizes exactly 8 SKUs and returns names like "Aqua Botol 600ml". `matchProduct` in `src/services/scanService.js` matches by name, but shop product names differ (the mock calls it "Air mineral 600ml"), so most detections will fall back to manual selection. The backend has no SKU field to match on.

**Architecture:** Keep calling the Hugging Face Space directly from the frontend through the separate Axios instance (no JWT sent). Add a SKU-to-product link stored by the frontend until the backend has a field for it.

**Tech Stack:** `src/services/scanService.js`, `src/features/scan/ScanSheet.jsx`, AI contract in `../ai-service-preprocessing-modelling-documentation/API_CONTRACT.md` (read-only).

**AI service facts:**
- `POST /predict` (multipart field `file`, max 15 MB, jpg/png/webp/heic). Default `conf=0.60`, `iou=0.45`; keep defaults.
- Response: `total_items`, `items[{sku, display_name, amount}]`, `annotated_image_base64`, `detections[]`, `meta`.
- `GET /health` wakes the Space; it sleeps after 48 h idle (first call 20-30 s, may return 503).
- 8 SKUs: `aqua_botol_600ml`, `bear_brand_susu_steril_189ml`, `indomie_mi_goreng_85g`, `indomie_rasa_soto_mie_70g`, `le_minerale_botol_600ml`, `mie_sedaap_goreng_90g`, `teh_pucuk_harum_350ml`, `ultra_milk_uht_cokelat_200ml`.

---

### Task 0: Decisions (ask the team)

- [ ] Confirm the frontend may call the AI Space directly (the original rule said it should not; Yusuf asked for confirmation in `docs/catatan-integrasi-backend.md`).
- [ ] Ask the backend team whether a `sku` field on products is possible before 20 Dec. If yes, use it and skip Task 1's local storage.

### Task 1: Remember SKU links

**Files:** Modify `src/services/scanService.js`, `src/services/settings.js`. Test in `tests/services.test.js`.

- [x] Write failing tests: a saved link `sku -> product_id` wins over name matching; a link to a deleted product is ignored.
- [x] Store links in local storage via `settings.js` (same pattern as existing settings).
- [x] Save the link when the owner picks a product for a detection. Done on the AI tab (`ScanPage`); `ScanSheet` (Stok masuk, Cek stok) reads the links and points to the AI tab for unlinked items.
- [ ] Commit: `feat(scan): remember product chosen for each detected sku`

### Task 2: Honest UI

**Files:** `src/features/scan/ScanSheet.jsx`.

- [x] Show a "Beta" tag and one line listing that only 8 products are recognized.
- [x] Show `annotated_image_base64` so the user sees what was counted.
- [x] The user always confirms amounts before stock is written. Nothing is saved automatically (the AI tab opens Stok masuk prefilled).
- [ ] Commit: `feat(scan): show beta notice and detection preview`

### Task 3: Verify

- [x] Mock scenarios: `?mock=scanfail`, `?mock=scanempty`, normal (e2e F13, F14, F16).
- [ ] Live: one real photo with 2-3 of the 8 products, including a cold Space (503 then success).
- [ ] `npm test`, `npm run build` pass. PR `feat(scan): reliable sku matching`.
