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

## Launch announcement + daily practice reminders

`Code.gs` also sends two kinds of email, both free (MailApp — no billing,
no service account):

- **`sendLaunchAnnouncement`** — one-time, manual run. Emails everyone on
  the Waitlist sheet that Logek is live, A/B testing two subject lines
  (alternating by row, logged in a `Variant` column). Safe to re-run — it
  skips rows already marked `Sent`.
- **`sendPracticeReminders`** — meant to run on a daily time-driven
  trigger. Reads the Firestore `users` collection directly (via the
  script owner's own Google identity — no separate service account key),
  emails anyone inactive 1–7 days, and stops automatically past 7 days so
  it never turns into spam.

### One-time setup

1. In the Apps Script editor: Project Settings (gear icon) → check "Show
   `appsscript.json` manifest file in editor".
2. Open `appsscript.json` in the editor and replace its contents with
   [`apps-script/appsscript.json`](../apps-script/appsscript.json) — this
   declares the extra scopes (Firestore, Gmail send, spreadsheets) the new
   functions need.
3. Project Settings → Script Properties → add:
   - `FIREBASE_PROJECT_ID` = the Firebase project ID (`VITE_FIREBASE_PROJECT_ID` in `.env.local`)
   - `LIVE_URL` = the deployed app URL, e.g. `https://tapariapurv.github.io/Logek/`
4. Deploy → Manage deployments → edit → **New version** → Deploy (re-authorize
   when prompted — the new scopes require it; click "Advanced" → "Go to
   Logek Waitlist (unsafe)" same as the original setup, since it's your
   own script).
5. Run → select `sendLaunchAnnouncement` → Run, once, when ready to
   announce launch.
6. Triggers (clock icon, left sidebar) → Add Trigger → function
   `sendPracticeReminders` → Time-driven → Day timer → pick an hour →
   Save.
