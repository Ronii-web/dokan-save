# Contributing to Dokan-Save (2-Person Team Workflow)

Thanks for collaborating on **Dokan-Save**! This repository is structured so two developers can move fast in parallel without stepping on each other's changes.

## Suggested Ownership Split

| Area | Primary Owner | Files |
| :--- | :--- | :--- |
| **Database, Backup & Analytics** | Collaborator A (`@Ronii-web`) | `src/db/`, `src/services/`, `supabase/`, `src/components/charts/` |
| **UI, Customization, i18n & Packaging** | Collaborator B (`@Tamal1124`) | `src/pages/`, `src/components/`, `src/i18n/`, `electron/`, `capacitor.config.ts` |

*(Both teammates can touch any folder via pull requests — ownership is simply for smooth reviews.)*

## Branch & PR Rules

1. **Never push directly to `main`** for feature work.
2. Create a short-lived branch from `main`:
   - `feat/<short-name>` — new feature
   - `fix/<short-name>` — bug fix
   - `docs/<short-name>` — documentation update
   - `chore/<short-name>` — tooling / CI / refactor
3. Keep PRs focused and small (ideally < 400 lines changed).
4. Before opening a PR, run all local checks:
   ```bash
   npm run typecheck
   npm test
   npm run build
   npm run electron:check
   ```
5. Ask the other teammate to review and approve before merging (`Squash and merge` recommended).

## Commit Convention

Use concise Conventional Commits:
- `feat: add rack bin filter to items page`
- `fix: handle zero reorder level in stock health donut`
- `test: cover custom dropdown chart slicing`
- `docs: update backup restore steps`

## Adding New Database Fields or Migrations

- Always keep currency in integer **paise** (`* 100`) and quantities in **milli-units** (`* 1000`).
- Prefer **soft-archiving** (`is_active = 0`) over deleting referenced records.
- Add or update Vitest tests under `src/test/` whenever touching `src/db/` or `src/services/`.

## Team Collaborators

- `@Ronii-web` (repository owner)
- `@Tamal1124` (co-maintainer / collaborator)

Optionally enable **Branch Protection** on `main` requiring 1 PR approval + passing `CI` check.
