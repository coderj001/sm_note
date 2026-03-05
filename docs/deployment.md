# Deploying sm-note

sm-note is a static web app — no server, no database. Deploy it for free on Render in under 10 minutes.

---

## Step 1 — Deploy to Render (Manual First Deploy)

1. Create a free account at [render.com](https://render.com) — no credit card required.
2. Click **New → Static Site**.
3. Connect your GitHub account and select the `sm-note` repository.
4. Configure the service:
   - **Name**: `sm-note`
   - **Branch**: `main`
   - **Build Command**: *(leave empty)*
   - **Publish Directory**: `.`
5. Click **Create Static Site**.

Render will deploy immediately. Your app will be live at:

```
https://sm-note.onrender.com
```

> **Tip**: The `render.yaml` at the repo root defines this configuration as code (Render Blueprint). If you connect via **New → Blueprint**, Render reads the file automatically — no manual fields needed.

---

## Step 2 — Add GitHub Actions Secrets

The CI/CD workflow (added in step 3) needs two secrets to trigger Render deploys automatically.

### Get your Render API key

1. In the Render dashboard: **Account Settings → API Keys → Create API Key**
2. Copy the key — it won't be shown again

### Get your Render Service ID

1. In the Render dashboard: open your `sm-note` static site
2. Go to **Settings** → copy the **Service ID** (format: `srv-xxxxxxxxxxxxxxxx`)

### Add secrets to GitHub

In your GitHub repository: **Settings → Secrets and variables → Actions → New repository secret**

| Secret Name         | Value                            |
|---------------------|----------------------------------|
| `RENDER_API_KEY`    | Your Render API key              |
| `RENDER_SERVICE_ID` | Your Render service ID           |

---

## Step 3 — CI/CD Workflow

The file `.github/workflows/deploy.yml` automates testing and deployment:

- **Every push** (any branch): runs `npm test` and `npm run lint`
- **Push to `main`** (after tests pass): triggers a Render deploy automatically

No manual deploys needed after the first one.

---

## Environment Variables

sm-note is a purely static app — it has no server-side environment variables. All logic runs in the browser.

| Variable | Required | Notes |
|----------|----------|-------|
| *(none)* | — | No env vars needed for the static build |

If a future server-side component is added, configure its variables in the Render dashboard under **Environment → Environment Variables**.

---

## Rolling Back a Deployment

### Via the Render dashboard (recommended)

1. Open your Render static site → **Events** tab
2. Find the last known-good deploy
3. Click **Rollback** — Render redeploys the previous build instantly, no rebuild required

### Via the Render API

```bash
curl -X POST \
  -H "Authorization: Bearer $RENDER_API_KEY" \
  "https://api.render.com/v1/services/$RENDER_SERVICE_ID/deploys/$DEPLOY_ID/rollback"
```

Replace `$DEPLOY_ID` with the ID of the target deploy (visible in the Events tab URL or API response).

---

## Checking Deployment Status

After a push to `main`, check the **GitHub Actions tab** in your repository:

- **Green `ci` job** → tests and lint passed
- **Green `deploy` job** → Render deploy triggered and completed; the live URL is printed in the job log
- **Red `ci` job** → tests or lint failed; no deploy was triggered
- **Red `deploy` job** → Render rejected the deploy request

### Common Render error states

| Error | Likely Cause | Fix |
|-------|-------------|-----|
| Deploy job fails with 401 | `RENDER_API_KEY` secret is missing or invalid | Regenerate the key and re-add the secret |
| Deploy job fails with 404 | `RENDER_SERVICE_ID` secret is wrong | Copy the service ID from Render Settings again |
| Build fails on Render | Render can't read the `staticPublishPath` | Verify `render.yaml` has `staticPublishPath: .` and `index.html` is at root |
| App loads but shows blank | `index.html` not at repo root | Check Render **Publish Directory** setting matches file location |

---

## Render Free Tier Limits

Render Static Sites are always free with no usage limits and no cold starts.

| Limit | Value |
|-------|-------|
| Monthly cost | $0 |
| Bandwidth | 100 GB/month |
| Build minutes | 500/month |
| Custom domains | 1 (free SSL included) |
| Cold starts | None — static sites are always live |

> **Build minutes**: Each deploy consumes build minutes. With an empty build command, each deploy uses under 1 minute. 500 minutes = 500+ deploys per month.

---

## Local Preview

To preview the app locally before deploying:

```bash
npx serve .
```

Then open [http://localhost:3000](http://localhost:3000).
