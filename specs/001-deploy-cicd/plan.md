# Implementation Plan: Free Deployment & CI/CD Setup

**Branch**: `001-deploy-cicd` | **Date**: 2026-03-05 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/001-deploy-cicd/spec.md`

## Summary

Set up a zero-cost deployment pipeline for sm_note using **Render** (free Web Service, no credit card) for hosting and **GitHub Actions** (unlimited free on public repos) for CI/CD. A GitHub Actions workflow runs tests and linting on every push, then deploys to Render automatically only when all checks pass on the `main` branch. The Render dashboard provides one-click rollback to any previous deploy.

## Technical Context

**Language/Version**: Node.js 20 LTS, Vanilla JavaScript (ES2020, ESM)
**Primary Dependencies**: Express 4.x (server), better-sqlite3 9.x (available but notes are client-side), `marked` + `DOMPurify` (CDN, client)
**Storage**: Client-side (localStorage + URL fragment); server filesystem is ephemeral-safe for current architecture
**Testing**: Node.js built-in test runner (`node --test test/*.test.js`)
**Target Platform**: Render free Web Service (Linux, Node.js 20 runtime)
**CI Provider**: GitHub Actions (unlimited free minutes on public repositories)
**Performance Goals**: App live within 5 minutes of push to main; cold start under 35 seconds on Render free tier
**Constraints**: $0/month recurring cost; no credit card required for primary deployment path
**Scale/Scope**: Under 1,000 DAU; single production environment; no staging

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Content-Addressed URLs | ✅ PASS | CI/CD infra does not alter URL structure or hash logic |
| II. Simplicity First | ✅ PASS | Adds only infra files (workflow YAML, no new app screens or abstractions) |
| III. Privacy by Design | ✅ PASS | No PII introduced in deployment config; env vars use secrets management |
| IV. Data Integrity | ✅ PASS | Tests run before deploy; deploy blocked on failure; rollback documented |
| V. Test-Driven Quality | ✅ PASS | CI gate enforces `npm test` before any deploy proceeds |

**No violations.** Complexity Tracking table not required.

## Project Structure

### Documentation (this feature)

```text
specs/001-deploy-cicd/
├── plan.md          ← this file
├── research.md      ← Phase 0: platform decisions, resolved unknowns
├── data-model.md    ← Phase 1: config entities, pipeline state transitions
├── quickstart.md    ← Phase 1: step-by-step deployment guide
└── checklists/
    └── requirements.md
```

### Source Code Changes (repository root)

```text
.github/
└── workflows/
    └── deploy.yml     ← GitHub Actions: CI + conditional Render deploy

# No changes to src/ or test/ required for this feature
# Optional: add package.json "lint" script if ESLint is configured
```

**Structure Decision**: Single workflow file added to `.github/workflows/`. No new application source files. All deployment configuration lives outside `src/` to preserve separation of concerns.

## Implementation Phases

### Phase 1 — CI Pipeline (no hosting dependency)

**Goal**: Automated test + lint gate on every push.

1. Create `.github/workflows/deploy.yml` with the `ci` job only (no deploy job yet).
2. Confirm `npm test` passes in CI environment (Node.js 20, `npm ci`).
3. Add `npm run lint --if-present` step (lint is optional until ESLint is configured).
4. Verify: push to a feature branch → GitHub Actions tab shows green CI run.

**Acceptance**: FR-003, FR-004, FR-005 satisfied when CI blocks on a deliberately broken test.

---

### Phase 2 — Render Deployment

**Goal**: Auto-deploy to Render on main branch after CI passes.

1. Create Render Web Service (free tier) connected to the GitHub repo.
2. Configure Render environment variables (`NODE_ENV=production`, `PORT=10000`).
3. Obtain Render API key and service ID; store as GitHub secrets.
4. Add `deploy` job to workflow with `needs: ci` and `if: github.ref == 'refs/heads/main'`.
5. Use Render API (`POST /v1/services/{id}/deploys`) to trigger deploy from CI.
6. Verify: push to main with passing tests → app live at Render URL within 5 minutes.

**Acceptance**: FR-006, FR-007, SC-001, SC-002 satisfied.

---

### Phase 3 — Rollback Documentation & Health Visibility

**Goal**: Developer can identify and recover from a bad deploy in under 2 minutes.

1. Document rollback steps in `quickstart.md` (dashboard + API paths) — **already done in Phase 1 output**.
2. Confirm Render deploy status appears in GitHub Actions run summary (via exit code on curl trigger).
3. Verify: a deploy with a broken `package.json` fails CI, shows red in GitHub Actions, no Render deploy triggered.

**Acceptance**: FR-009, SC-003, SC-005 satisfied.

## Complexity Tracking

> No violations to justify. Table omitted.
