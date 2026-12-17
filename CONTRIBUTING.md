# Contributing

Keep it simple. The one rule that matters: `main` must always run.

## Branches

- `main` is the demo-ready version. Never push to it directly; always use a pull request.
- Create work branches from the latest `main`:

| Prefix | Use for | Example |
|---|---|---|
| `feature/` | New features | `feature/desktop-layout` |
| `fix/` | Bug fixes | `fix/cashier-total` |
| `chore/` | Config, dependencies, tooling | `chore/update-vite` |
| `docs/` | Documentation only | `docs/stock-guide` |

Use lowercase and hyphens. One branch per piece of work.

```bash
git switch main
git pull
git switch -c feature/your-feature
```

## Commits (Conventional Commits)

Format: `type(scope): summary`

| Type | When |
|---|---|
| `feat` | A new feature |
| `fix` | A bug fix |
| `refactor` | Code change with no behavior change |
| `style` | Visual or formatting change, no logic change |
| `test` | Adding or fixing tests |
| `docs` | Documentation |
| `chore` | Config, dependencies, everything else |

Scope is optional and names the module: `kasir`, `produk`, `stok`, `rekap`, `dasbor`, `asisten`, `scan`, `auth`, `ui`, `api`, `ci`.

Examples:

```
feat(stok): add filter for items near expiry
fix(kasir): total not updating after removing an item
docs: update setup steps in README
```

Rules:
- English, imperative mood ("add", not "added"), lowercase start, no trailing period, about 70 characters max.
- One commit per complete change. Do not mix unrelated features and fixes.

## Pull requests

1. Before opening: merge the latest `main` into your branch (`git pull origin main`) and make sure `npm test` and `npm run build` pass. CI checks both.
2. The PR title follows the commit format.
3. The description says what changed and how to check it. Add screenshots for UI changes.
4. At least one other team member reviews before merging.
5. Merge with **Squash and merge**, then delete the branch.

## Other rules

- Never commit `.env`. Add new variables to `.env.example`.
- Follow the backend API contract exactly. If something is unclear, ask the backend team first.
- Tell the team before adding a dependency.
- Editing someone else's area? Say so in the group chat first to avoid conflicts.
