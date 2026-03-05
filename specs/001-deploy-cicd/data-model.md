# Data Model: Free Deployment & CI/CD

**Phase 1 Output** | Branch: `001-deploy-cicd` | Date: 2026-03-05

> This feature is infrastructure-only (CI/CD pipeline + deployment guide). There are no new application data entities. The table below documents the configuration entities that define the deployment system.

---

## Configuration Entities

### Deployment Environment

Represents the live, publicly accessible instance of the app on the hosting platform.

| Attribute        | Value / Description                                      |
|------------------|----------------------------------------------------------|
| Platform         | Render (free Web Service)                               |
| Region           | Oregon (US West) — Render default free region            |
| Runtime          | Node.js 20                                               |
| Entry point      | `node src/app.js` (or platform auto-detected start)     |
| Public URL       | `https://sm-note.onrender.com` (or custom domain)       |
| Inactivity sleep | After 15 min idle; cold start ~30s                       |
| Persistent disk  | Not required for current architecture (client-side notes)|

---

### CI/CD Pipeline

Represents the automated workflow triggered on repository events.

| Attribute         | Value / Description                                     |
|-------------------|---------------------------------------------------------|
| Provider          | GitHub Actions                                          |
| Trigger (CI)      | Every push to any branch; every pull request            |
| Trigger (Deploy)  | Push to `main` branch only, after CI job passes         |
| CI steps          | `npm ci` → `npm test` → `npm run lint` (once configured)|
| Deploy step       | Render deploy hook (HTTP POST to Render deploy URL)     |
| Gate              | Deploy job blocked by `needs: ci`                       |
| Status visibility | GitHub Actions tab; green/red badge per run             |

---

### Environment Variables

Secrets and configuration managed outside source code.

| Variable          | Where Stored              | Required For              |
|-------------------|---------------------------|---------------------------|
| `RENDER_API_KEY`  | GitHub Actions secret     | Triggering Render deploys |
| `RENDER_SERVICE_ID` | GitHub Actions secret   | Identifying Render service|
| `PORT`            | Render environment config | Express server listen port|
| `NODE_ENV`        | Render environment config | Production mode flag      |

---

### Rollback Reference

| Entity            | Mechanism                                          |
|-------------------|----------------------------------------------------|
| Render deploy     | Render dashboard → Events → Rollback button        |
| Render deploy API | `POST /v1/services/{id}/deploys/{deployId}/rollback`|
| Fly.io (alt path) | `fly deploy --image registry.fly.io/sm-note:<tag>` |

---

## State Transitions (CI/CD Pipeline)

```
Code Push
    │
    ▼
[CI Job: test + lint]
    │
    ├── FAIL → ❌ Notify developer. Deploy blocked. Stop.
    │
    └── PASS
          │
          ├── Branch != main → ✅ CI passed. No deploy. Stop.
          │
          └── Branch == main
                    │
                    ▼
              [Deploy Job: trigger Render]
                    │
                    ├── FAIL → ❌ Notify developer. App unchanged.
                    │
                    └── PASS → ✅ New version live within ~2 min.
```
