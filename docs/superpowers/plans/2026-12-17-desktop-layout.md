# Desktop Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (or superpowers:subagent-driven-development) to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every screen usable at >= 1024 px wide, following the Figma desktop page, without changing mobile behavior.

**Why:** Today every page is capped at `max-w-md` (448 px) and the bottom nav floats in the middle of a wide screen. Verified 17 Dec 2026 at 1440 x 900: Kasir and Stok render as a narrow mobile column. Only `Catalog.jsx` has a breakpoint class.

**Architecture:** One layout switch in the app shell. Below `lg` (1024 px) keep the current mobile shell (`BottomNav`). At `lg` and above, render a left navigation rail and a wider content area. Pages opt into wider layouts through the shared `Page` components, not page by page.

**Tech Stack:** React 19, Tailwind CSS 4 responsive variants (`lg:`), existing tokens in `src/index.css`. No new dependencies.

**Source of truth:** Figma "Warung Cerdas", desktop page (node `47:3`), especially frame "D7 Aturan responsif". Read it before Task 1. If a rule there conflicts with this plan, Figma wins; note the change in this file.

**Out of scope:** Redesigning mobile screens, new features, tablet-specific layouts (768-1023 px stays mobile).

---

### Task 0: Read the desktop design

- [ ] Open Figma node `47:3` and list, per screen: navigation type, content width, column count, and where sheets/dialogs appear.
- [ ] Write the findings as a short table at the bottom of this file (section "Design notes").
- [ ] Ask the team if any desktop frame is missing for a screen that exists in code (`src/app/routes.jsx`).

### Task 1: Navigation rail

**Files:** Create `src/app/NavRail.jsx`. Modify `src/app/App.jsx`, `src/app/BottomNav.jsx`.

- [ ] Extract the nav item list from `BottomNav.jsx` into a shared array (same file or `src/app/navItems.js`) so both navs use one source.
- [ ] Build `NavRail`: vertical, fixed left, same items, same active-state logic as `BottomNav`.
- [ ] In `App.jsx`: render `BottomNav` with `lg:hidden` and `NavRail` with `hidden lg:flex`. Add left padding to the content area at `lg` equal to the rail width.
- [ ] Check in the browser at 375 px (unchanged) and 1440 px (rail visible, no bottom nav).
- [ ] Commit: `feat(ui): add navigation rail for desktop`

### Task 2: Shared page widths

**Files:** Modify `src/components/ui/Page.jsx`, `src/components/ui/Sheet.jsx`, `src/components/ui/ToastHost.jsx`.

- [ ] Replace the fixed `max-w-md` in page wrappers with a mobile width plus a wider `lg:` width taken from Task 0.
- [ ] Sheets: at `lg`, show as a centered dialog or side panel (per Figma) instead of a bottom sheet. Keep the `<dialog>` element and focus handling.
- [ ] Toasts: position relative to the content area, not the full window.
- [ ] Run `npm test` and `npm run test:e2e` (mobile e2e must still pass).
- [ ] Commit: `feat(ui): widen page layout on desktop`

### Task 3: Kasir two-pane layout

**Files:** Modify `src/features/kasir/KasirPage.jsx` and its components (`Catalog.jsx`, cart bar/sheet).

- [ ] At `lg`: catalog on the left, cart always visible on the right as a panel (no bottom bar, no cart sheet).
- [ ] Keyboard flow on desktop: search field focused on load, Enter adds quick-entry items, a shortcut saves (confirm the key with the team; document it in `docs/panduan-kasir.md`).
- [ ] Keep all cart logic in `hooks/useCart.js` and `hooks/useCheckout.js` unchanged; this task is layout only.
- [ ] Check: add items, weighed item, insufficient-stock sheet, save, retry after timeout (`?mock=timeout`).
- [ ] Commit: `feat(kasir): two-pane layout on desktop`

### Task 4: Lists and detail screens

**Files:** `src/features/produk/*`, `src/features/stok/*`, `src/features/rekap/*`.

- [ ] Product and stock lists: multi-column grid or table at `lg` (per Task 0).
- [ ] List + detail pairs (Stok -> StokDetail, Riwayat -> TransaksiDetail): use a master-detail split at `lg` only if Figma shows it; otherwise keep navigation and just widen.
- [ ] Forms (`ProdukFormPage`, `StokMasukPage`): limit form width for readability; actions bar aligned to the form, not the window.
- [ ] Commit per module: `feat(produk): desktop layout`, `feat(stok): desktop layout`, `feat(rekap): desktop layout`

### Task 5: Dashboard, assistant, settings, guide

- [ ] Apply the same widths to `DasborPage`, `AsistenPage`, `PengaturanPage`, `PanduanPage`.
- [ ] Commit: `feat(ui): desktop layout for remaining screens`

### Task 6: Verify

- [ ] Browser check every route in `routes.jsx` at 375, 1024, and 1440 px. Screenshot each at 1440 px for the PR.
- [ ] Add a desktop case to `tests/e2e/fitur.e2e.mjs`: viewport 1440 x 900, rail visible, Kasir cart panel visible, one sale saved.
- [ ] `npm test`, `npm run build`, `npm run test:e2e` all pass.
- [ ] Open PR `feat(ui): desktop layout` with the screenshots.

---

## Design notes

_Fill in during Task 0._

| Screen | Navigation | Content width | Columns | Sheets/dialogs |
|---|---|---|---|---|
