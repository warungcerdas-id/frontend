# Release and Demo Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a stable, deployed v1.0.0 of the frontend before the capstone deadline (**20 Dec 2026, 23:59 WIB**) with a demo that does not depend on luck.

**Order of work:** desktop layout plan -> live backend integration plan -> this plan. The photo scan plan is optional.

---

### Task 0: Scope decisions (team, before 18 Dec)

- [ ] **Dashboard and Assistant:** they were built but were not in the agreed scope. Decide: keep, or hide from navigation for v1. If kept, the Assistant must stay labeled as rule-based, not AI.
- [ ] **Photo scan:** ship as beta, or hide for v1.
- [ ] **Hosting:** choose a static host for `dist/` (for example Netlify, Vercel, or GitHub Pages). Hash routing means no rewrite rules are needed.
- [ ] Record decisions at the bottom of this file.

### Task 1: Repository hygiene

- [ ] Protect `main` on GitHub: require a pull request and the CI check "Test and build".
- [ ] Merge `feature/kasir-cepat` into `main` through a PR (it holds all current screens).
- [ ] Delete merged branches.

### Task 2: Deploy

- [ ] Create the site on the chosen host, build command `npm run build`, output `dist`.
- [ ] Set env vars on the host: `VITE_USE_MOCK=false`, `VITE_API_BASE_URL`, `VITE_AI_BASE_URL`.
- [ ] Open the deployed URL on a real phone and on a laptop. Log in and complete one sale.
- [ ] Add the live URL to `README.md`.
- [ ] Commit: `docs: add live demo link`

### Task 3: Final QA

- [ ] Run every flow from the live backend plan's Task 2 on the deployed site.
- [ ] Check slow network (browser throttling) and offline: errors are readable, nothing is saved twice.
- [ ] Accessibility pass: keyboard navigation on desktop, focus visible, tap targets on mobile.
- [ ] Update `docs/test-log.md` with the results.

### Task 4: Demo safety

- [ ] 10 minutes before any demo, open the app to wake Render and the AI Space.
- [ ] Prepare demo data on the backend (products with near-expiry and low stock) so warnings show up.
- [ ] Keep mock mode (`VITE_USE_MOCK=true`) running locally as a fallback if the backend is down.
- [ ] Update `docs/demo-dan-kendala.md` with the script and known limitations.

### Task 5: Release

- [ ] Tag `v1.0.0` on `main` and create a GitHub release with a short changelog.
- [ ] Submit before 20 Dec 2026, 23:59 WIB.

---

## Decisions

_Fill in during Task 0._

| Topic | Decision | Date |
|---|---|---|
