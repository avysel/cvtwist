---
name: release
description: >-
  Ship a CV Twist release: FF-merge staging into main, npm version bump + signed
  tag, then FF-sync staging. Use when the user asks to release, bump version,
  ship staging to production, or merge staging into main for a release.
---

# Release (staging → main → sync)

## Branch policy (hard rules)

- **No day-to-day push to `main`.** Development lands on `staging` (or feature branches merged into `staging`).
- **Only allowed pushes to `main`:** during this release workflow —
  1. after a **fast-forward** merge of `staging` into `main` ;
  2. via `npm run release:*` (`git push --follow-tags` for the version commit + `v*` tag).
- Never force-push `main` or `staging`. Never hand-edit `package.json` version or create tags manually.
- Always get **explicit user confirmation** before any `git push` to `main` / `origin/main`.

## Prerequisites

- User asked for a release and named bump type: `patch` | `minor` | `major` (default ask if missing).
- Working tree clean on both sides of interest.
- `git fetch origin`.

## Procedure

### 1. Preflight (FF possible?)

```bash
git fetch origin
git merge-base --is-ancestor origin/main origin/staging && echo "FF OK"
```

If **not** FF-able: rebase `staging` onto `main` (on order), push `staging`, re-check. Do **not** create a merge commit on `main`.

### 2. FF-merge staging → main

```bash
git checkout main && git pull --ff-only origin main
git merge --ff-only origin/staging   # or local staging if already up to date
# STOP: ask user to confirm push to main
git push origin main
```

### 3. Release from clean `main`

```bash
npm run release:patch   # or :minor / :major
```

Creates signed commit `chore(release): X.Y.Z`, tag `vX.Y.Z`, pushes with `--follow-tags`.

First release from `0.0.0`: use `release:minor` → `v0.1.0`.

Details: [DEVELOPERS.md § Releases](../../../DEVELOPERS.md#releases).

### 4. FF-sync staging with main

```bash
git checkout staging && git pull --ff-only origin staging
git merge --ff-only main
git push origin staging
```

### 5. Verify

- `main` and `staging` same tip SHA (post-release commit).
- Tag `vX.Y.Z` exists; `package.json` version matches.
- Optional: GitHub Release via `.github/workflows/release.yml` on `v*`.

## Do not

- Push feature work directly to `main`.
- Non-FF merge into `main`.
- Release from a dirty tree or from `staging` without updating `main` first.
- Skip user confirmation for `main` pushes.
