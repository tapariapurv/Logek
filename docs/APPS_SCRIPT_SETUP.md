# Waitlist backend: Google Apps Script + Sheets

The waitlist form posts to a Google Apps Script Web App, which appends
each signup to a Google Sheet in your Drive. No paid services involved.

## One-time setup

1. Create a new Google Sheet ("Logek Waitlist") in My Drive.
2. Extensions → Apps Script.
3. Replace the default code with [`apps-script/Code.gs`](../apps-script/Code.gs).
4. Deploy → New deployment → type **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Authorize the script when prompted (it's your own project, so click
   "Advanced" → "Go to Logek Waitlist (unsafe)" if Google shows the
   unverified-app warning — this is expected for personal scripts).
6. Copy the `.../exec` Web App URL from the deployment dialog.

## Wiring it up

- Local dev: put the URL in `.env.local` as `VITE_APPS_SCRIPT_URL=...`.
- GitHub Actions: stored as the repo secret `VITE_APPS_SCRIPT_URL`
  (Settings → Secrets and variables → Actions), already referenced by
  `.github/workflows/deploy.yml`.

## Redeploying after editing Code.gs

Apps Script Web App URLs stay stable across "new versions" of the same
deployment. In the Apps Script editor: Deploy → Manage deployments →
edit (pencil icon) → select **New version** → Deploy. No env var changes
needed.
