# Research: Free Deployment & CI/CD

**Phase 0 Output** | Branch: `001-deploy-cicd` | Date: 2026-03-05

## Decision 1: CI/CD Provider

**Decision**: GitHub Actions

**Rationale**: The project is already git-based. GitHub Actions offers unlimited free minutes on public repositories with no monthly cap. Zero configuration overhead beyond a workflow YAML file.

**Alternatives considered**:
- GitLab CI — requires migrating the repo to GitLab; unnecessary friction.
- CircleCI — free tier limited to 6,000 minutes/month on private repos; public repo limits are less generous than GitHub Actions.

---

## Decision 2: Primary Hosting Platform — Render (zero-cost path)

**Decision**: Render as the primary recommendation for a strict $0/month deployment.

**Rationale**: Render's free Web Service tier requires no credit card, provides 512 MB RAM, and natively runs Node.js 20 without Dockerfiles. For the sm_note app where notes are stored client-side (URL fragment + localStorage), server-side SQLite is not a hard runtime dependency. The Express server primarily serves static assets and performs hash routing — an ephemeral filesystem is acceptable.

**Free tier limits**:
- 512 MB RAM, shared CPU
- Spins down after 15 minutes of inactivity; cold start ~30 seconds
- No outbound bandwidth cap documented

**Alternatives considered**:

| Platform | Why Not Primary |
|----------|----------------|
| Fly.io   | Requires credit card; 1 GB SQLite volume costs ~$0.15/month — not strictly $0 |
| Railway  | 30-day trial only; shifts to $5/month minimum afterward |
| Koyeb    | Viable $0 alternative; slightly less mature CI/CD docs; Render preferred for DX |

**If server-side SQLite persistence is required in future**: Switch to Fly.io (native persistent volumes) or add Litestream + Cloudflare R2 replication on Render (both free within R2's 10 GB / 1 M write ops/month limit).

---

## Decision 3: Deployment Trigger Strategy

**Decision**: GitHub Actions workflow with two jobs — `ci` (always runs) and `deploy` (runs on main branch only, depends on `ci`).

**Rationale**: Separating CI from deploy ensures feature branches get quality checks without triggering production releases. The `needs: ci` dependency gate enforces FR-005 (deploy blocked if checks fail).

**Alternatives considered**:
- Single combined job — simpler, but blocks deploy and CI from reporting independently.
- Render's native GitHub auto-deploy hook — bypasses quality gate control in GitHub Actions; no way to insert test/lint steps before Render pulls the code.

---

## Decision 4: Quality Gate Steps

**Decision**: Node.js built-in test runner (`node --test`) for tests; no separate lint tool added at this stage.

**Rationale**: The project already has `"test": "node --test test/*.test.js"` in `package.json`. The spec requires type-checking and linting, but the app uses vanilla JavaScript (no TypeScript in source). Adding a linter (ESLint) is the minimal step; type-checking via `tsc --noEmit` applies only to TypeScript files. The CI job will run `npm test` and, once ESLint is configured, `npm run lint`.

**CLARIFICATION RESOLVED**: No TypeScript in `src/` (confirmed by file listing: all `.js`). Type-checking gate applies to `tsx`-based server scripts only if they exist; otherwise linting is the primary static quality check.

---

## Decision 5: Rollback Strategy

**Decision**: Render deploy history rollback via dashboard or Render API.

**Rationale**: Render retains recent successful deploy artifacts and provides a one-click "Rollback" button in the Events UI. This redeploys the previous artifact without rebuilding. For the Fly.io path, rolling back means redeploying the previous release image via `fly deploy --image`.

**Documented caveat**: Render free tier retains a limited number of build artifacts. Rollback window is tied to recent deploys (typically last 5–10 builds).

---

## Summary of Resolved Unknowns

| Unknown | Resolution |
|---------|-----------|
| Which hosting platform? | Render (primary, $0); Fly.io (alternative, ~$0.15/month, better SQLite) |
| Which CI/CD provider? | GitHub Actions (unlimited free on public repos) |
| How to enforce deploy gate? | `needs: ci` in workflow; deploy job skipped if ci fails |
| How to handle SQLite on free hosting? | Ephemeral OK for current architecture; Litestream path documented for future |
| Rollback mechanism? | Render dashboard rollback; Fly.io image redeployment |
| Lint/type-check tool? | ESLint for JS; tsc only if TypeScript files present |
