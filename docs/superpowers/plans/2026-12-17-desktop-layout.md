# Desktop Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (or superpowers:subagent-driven-development) to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every screen usable at >= 1024 px wide, following the Figma desktop page, without changing mobile behavior.

**Why:** Today every page is capped at `max-w-md` (448 px) and the bottom nav floats in the middle of a wide screen. Verified 17 Dec 2026 at 1440 x 900: Kasir and Stok render as a narrow mobile column. Only `Catalog.jsx` has a breakpoint class.

**Architecture:** One layout switch in the app shell. Below `lg` (1024 px) keep the current mobile shell (`BottomNav`). At `lg` and above, render a left navigation rail and a wider content area. Pages opt into wider layouts through the shared `Page` components, not page by page.

**Tech Stack:** React 19, Tailwind CSS 4 responsive variants (`lg:`), existing tokens in `src/index.css`. No new dependencies.

**Source of truth:** Figma "Warung Cerdas", desktop page (node `47:3`), especially frame "D7 Aturan responsif". Read it before Task 1. If a rule there conflicts with this plan, Figma wins; note the change in this file.

**Status (17 Dec 2026):** Tasks 0-6 done on branch `feature/desktop-layout`, except the items still unchecked:
- Task 3 keyboard save shortcut: not added; needs a team decision on the key.
- Task 4 master-detail: done for Stok (detail) and Produk (add/edit) with a 440 px side panel, selection kept in the URL (`?pilih=id`), Escape closes it. Rekap history lists (Riwayat transaksi, Riwayat stok masuk) still open detail pages.
- Rekap, Dasbor, and Atur use the shared widths only; their Figma desktop frames (D5, D8 side menu) are not matched one to one yet.
- Pre-existing e2e failures, also failing before this branch: F06, F10 in `fitur.e2e.mjs` and 22, 24 in `kasir.e2e.mjs`.

**Out of scope:** Redesigning mobile screens, new features, tablet-specific layouts (768-1023 px stays mobile).

---

### Task 0: Read the desktop design

- [x] Open Figma node `47:3` and list, per screen: navigation type, content width, column count, and where sheets/dialogs appear.
- [x] Write the findings as a short table at the bottom of this file (section "Design notes").
- [ ] Ask the team if any desktop frame is missing for a screen that exists in code (`src/app/routes.jsx`).

### Task 1: Navigation rail

**Files:** Create `src/app/NavRail.jsx`. Modify `src/app/App.jsx`, `src/app/BottomNav.jsx`.

- [x] Extract the nav item list from `BottomNav.jsx` into a shared array (same file or `src/app/navItems.js`) so both navs use one source.
- [x] Build `NavRail`: vertical, fixed left, same items, same active-state logic as `BottomNav`.
- [x] In `App.jsx`: render `BottomNav` with `lg:hidden` and `NavRail` with `hidden lg:flex`. Add left padding to the content area at `lg` equal to the rail width.
- [x] Check in the browser at 375 px (unchanged) and 1440 px (rail visible, no bottom nav).
- [x] Commit: `feat(ui): add navigation rail for desktop`

### Task 2: Shared page widths

**Files:** Modify `src/components/ui/Page.jsx`, `src/components/ui/Sheet.jsx`, `src/components/ui/ToastHost.jsx`.

- [x] Replace the fixed `max-w-md` in page wrappers with a mobile width plus a wider `lg:` width taken from Task 0.
- [x] Sheets: at `lg`, show as a centered dialog or side panel (per Figma) instead of a bottom sheet. Keep the `<dialog>` element and focus handling.
- [x] Toasts: position relative to the content area, not the full window.
- [x] Run `npm test` and `npm run test:e2e` (mobile e2e must still pass).
- [x] Commit: `feat(ui): widen page layout on desktop`

### Task 3: Kasir two-pane layout

**Files:** Modify `src/features/kasir/KasirPage.jsx` and its components (`Catalog.jsx`, cart bar/sheet).

- [x] At `lg`: catalog on the left, cart always visible on the right as a panel (no bottom bar, no cart sheet).
- [ ] Keyboard flow on desktop: search field focused on load, Enter adds quick-entry items, a shortcut saves (confirm the key with the team; document it in `docs/panduan-kasir.md`).
- [x] Keep all cart logic in `hooks/useCart.js` and `hooks/useCheckout.js` unchanged; this task is layout only.
- [x] Check: add items, weighed item, insufficient-stock sheet, save, retry after timeout (`?mock=timeout`).
- [x] Commit: `feat(kasir): two-pane layout on desktop`

### Task 4: Lists and detail screens

**Files:** `src/features/produk/*`, `src/features/stok/*`, `src/features/rekap/*`.

- [x] Product and stock lists: multi-column grid or table at `lg` (per Task 0).
- [x] List + detail pairs (Stok -> StokDetail, Riwayat -> TransaksiDetail): use a master-detail split at `lg` only if Figma shows it; otherwise keep navigation and just widen.
- [x] Forms (`ProdukFormPage`, `StokMasukPage`): limit form width for readability; actions bar aligned to the form, not the window.
- [ ] Commit per module: `feat(produk): desktop layout`, `feat(stok): desktop layout`, `feat(rekap): desktop layout`

### Task 5: Dashboard, assistant, settings, guide

- [x] Apply the same widths to `DasborPage`, `AsistenPage`, `PengaturanPage`, `PanduanPage`.
- [x] Commit: `feat(ui): desktop layout for remaining screens`

### Task 6: Verify

- [x] Browser check every route in `routes.jsx` at 375, 1024, and 1440 px. Screenshot each at 1440 px for the PR.
- [x] Add a desktop case to `tests/e2e/fitur.e2e.mjs`: viewport 1440 x 900, rail visible, Kasir cart panel visible, one sale saved.
- [x] `npm test`, `npm run build`, `npm run test:e2e` all pass.
- [ ] Open PR `feat(ui): desktop layout` with the screenshots.

---

## Design notes

From Figma "D7 Aturan responsif" (node `557:11879`) and frames D1-D8.

| Width | Navigation | Kasir | Lists (Produk, Stok) | Forms and details |
|---|---|---|---|---|
| < 768 px | Bottom nav, AI button in the middle | 2-column grid, floating cart bar, cart in a sheet | Rows | Full page, bottom sheet |
| 768-1023 px | Bottom nav | 3-column grid, cart in a sheet | Rows, max 720 px centered | Full page, max 640 px |
| >= 1024 px | Left rail 96 px, dark round AI button, "Atur" at the bottom | 4-column grid + fixed 400 px cart panel on the right | Table + 440 px detail panel on the right | Right panel or centered 440 px dialog |

Other rules: content max 1344 px after the rail; touch targets >= 44 px, buttons stay 52 px on laptop; tabular numbers everywhere; colors, fonts, components, and copy do not change.

Columns: Produk = Nama, Kategori, Satuan, Harga jual, Favorit. Stok = Barang, Stok, Status, EXP terdekat.
