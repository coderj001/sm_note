# Quickstart: Deploy sm_note for Free

**Branch**: `001-deploy-cicd` | **Date**: 2026-03-05

Deploy sm_note to a live public URL at $0/month using Render + GitHub Actions in under 30 minutes.

---

## Prerequisites

- GitHub account (public repository)
- Render account — sign up at render.com (no credit card required)
- Project pushed to GitHub

---

## Step 1 — Create the Render Web Service (5 min)

1. Log in to Render → **New → Web Service**
2. Connect your GitHub repository (`sm-note`)
3. Configure:
   - **Name**: `sm-note`
   - **Region**: Oregon (US West)
   - **Branch**: `main`
   - **Build Command**: `npm ci`
   - **Start Command**: `node src/app.js`
   - **Instance Type**: Free
4. Under **Environment Variables**, add:
   - `NODE_ENV` = `production`
   - `PORT` = `10000` *(Render's default internal port)*
5. Click **Create Web Service** — Render will trigger a first deploy automatically.

> Your app will be live at `https://sm-note.onrender.com` (or your custom name) once the first deploy completes.

---

## Step 2 — Get Render Deploy Credentials (2 min)

1. In Render: **Account Settings → API Keys → Create API Key**. Copy the key.
2. In Render: Go to your web service → **Settings → Deploy Hook**. Copy the deploy hook URL (it contains your service ID).

---

## Step 3 — Add Secrets to GitHub (3 min)

In your GitHub repository: **Settings → Secrets and variables → Actions → New repository secret**

| Secret Name         | Value                              |
|---------------------|------------------------------------|
| `RENDER_API_KEY`    | Your Render API key                |
| `RENDER_SERVICE_ID` | Service ID from the deploy hook URL|

---

## Step 4 — Add GitHub Actions Workflow (5 min)

Create `.github/workflows/deploy.yml` in your repository:

```yaml
name: CI / Deploy

on:
  push:
    branches: ['**']
  pull_request:

jobs:
  ci:
    name: Test & Lint
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm test
      - run: npm run lint --if-present

  deploy:
    name: Deploy to Render
    needs: ci
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main' && github.event_name == 'push'
    steps:
      - name: Trigger Render deploy
        run: |
          curl -s -o /dev/null -w "%{http_code}" \
            -X POST \
            -H "Authorization: Bearer ${{ secrets.RENDER_API_KEY }}" \
            "https://api.render.com/v1/services/${{ secrets.RENDER_SERVICE_ID }}/deploys" \
            | grep -q "^20" && echo "Deploy triggered." || (echo "Deploy trigger failed." && exit 1)
```

Push this file to `main`. GitHub Actions will run CI on every push and deploy to Render only after CI passes on `main`.

---

## Step 5 — Verify (2 min)

1. Go to **GitHub → Actions tab** — confirm the workflow run shows green.
2. Visit your Render URL — confirm the app loads and note creation works.

---

## Rolling Back a Deployment

**Via Render dashboard** (recommended):
1. Go to your Render service → **Events** tab
2. Find the last known-good deploy → click **Rollback**
3. Render redeploys the previous build artifact — no rebuild required.

**Via Render API**:
```bash
curl -X POST \
  -H "Authorization: Bearer $RENDER_API_KEY" \
  "https://api.render.com/v1/services/$SERVICE_ID/deploys/$DEPLOY_ID/rollback"
```

---

## Alternative: Fly.io (if SQLite server-side persistence is needed)

Use Fly.io instead of Render if the app ever requires server-side SQLite with persistent storage. Fly.io supports mounted volumes that survive redeploys.

| | Render (primary) | Fly.io (alternative) |
|--|--|--|
| Cost | $0/month | ~$0.15/month (1 GB volume) |
| Credit card | Not required | Required |
| SQLite persistence | Ephemeral (client-side arch OK) | Native persistent volume |
| Cold start | ~30 seconds | ~3–5 seconds |
| Rollback | Dashboard button | `fly deploy --image <tag>` |

See `research.md` for detailed Fly.io setup instructions.

---

## Handling Free Tier Limits

| Scenario | Response |
|----------|----------|
| Render spins down due to inactivity | First request after idle triggers a cold start (~30s). Acceptable for low-traffic personal use. |
| GitHub Actions minutes exhausted | Unlimited on public repos — not a concern. |
| App crashes on startup after deploy | Check Render logs → **Events → Logs**. Roll back via dashboard. |
| Render build artifact limit reached | Older rollback points may be unavailable. Keep recent deploys stable. |
