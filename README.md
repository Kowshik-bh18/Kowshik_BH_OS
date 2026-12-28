# Kowshik B H — AI Portfolio

## Run locally on Windows

Requirements: Python 3.11+ and Node.js 20+.

1. Open PowerShell in this folder.
2. Run setup once:

   ```powershell
   .\setup.ps1
   ```

3. Add or replace credentials in `.env` if you use Groq or Slack. `.env` is local and git-ignored.
4. Start both services:

   ```powershell
   .\start.ps1
   ```

The frontend opens at <http://127.0.0.1:5173>, the API runs at
<http://127.0.0.1:8000>, and Django admin is at <http://127.0.0.1:8000/admin/>.
The starter opens separate PowerShell windows for the backend and frontend;
close those windows to stop the services.

Successful AI chat turns create a Slack alert with the detected topic, visitor
intent, turn number, and message length. Exact visitor text and personal details
are intentionally excluded. Opportunity alerts include submitted details only
after the visitor checks the consent box.

## Interactive engineering experiences

- The AI guide can build a portfolio tour from a visitor's stated interests and
  returns matching projects from the Django catalog.
- Agent execution traces are internal: Django stores measured classification,
  retrieval, context-assembly, and response stages under Admin → Agent
  executions. Public chat responses never include these traces or visitor text.
- The AI's owner-provided context is editable on the Django Profile record and
  is not included in the public profile API. It includes Kowshik's note that
  KodeKloud helped with Kubernetes learning, alongside public GitHub profile
  details; the agent must not imply a KodeKloud endorsement or claim CKS is
  already earned.
- The AI uses the synchronized public GitHub catalog and repository README
  excerpts as evidence. Repositories with unfinished or generated README
  content should be described cautiously rather than presented as production
  experience.
- The Project Relationship Universe derives links from synchronized project
  technologies, topics, descriptions, README text, and Django skills.
- The What If? simulator is a local, assumption-based model. It does not connect
  to a Kubernetes cluster, change infrastructure, or measure production load.
- Reliability missions let visitors practice scaling and fallback decisions
  against those same explicit model assumptions. Mission results stay in the
  current page session; there is no visitor leaderboard or tracking.

Project decision stories and learning-stage labels are not fabricated from
empty repository metadata. Add verified project details and skill statuses in
Django before presenting them as personal experience.

When the configured Groq model is temporarily unavailable, chat returns an
explicitly labeled response assembled from verified local portfolio data
instead of failing with a 502. Provider failure categories are available only
in internal execution records; API credentials and provider response bodies
are not exposed.

## Manual startup

Backend development server:

```powershell
.\backend\.venv\Scripts\Activate.ps1
Set-Location .\backend
python manage.py runserver 127.0.0.1:8000
```

Frontend development server, in a second terminal:

```powershell
Set-Location .\frontend
npm run dev:local
```

Initial setup seeds the verified profile and resume projects without calling
GitHub. In development, GitHub project synchronization can be run through
`POST /api/github/sync/`. In production it requires an `Authorization: Bearer`
token matching `GITHUB_SYNC_API_KEY`.

## Production deployment checklist

`start.ps1`, Django `runserver`, and Vite `dev:local` are development tools—not
production servers. Before deploying:

1. Set `DJANGO_DEBUG=false`, a newly generated `DJANGO_SECRET_KEY`, and the
   deployment's exact `ALLOWED_HOSTS`. Configure `CORS_ALLOWED_ORIGINS` and
   `CSRF_TRUSTED_ORIGINS` for the actual frontend/API origins.
2. Serve the API over HTTPS. The production settings enable secure cookies,
   HTTPS redirects, and HSTS by default. If TLS terminates at a trusted proxy,
   set `DJANGO_TRUST_PROXY_SSL=true` only when that proxy strips untrusted
   forwarded headers.
3. Set `GITHUB_SYNC_API_KEY` to a separate secret. Keep all credentials in the
   host's secret manager; do not deploy `.env` or commit it.
4. Copy `frontend/.env.production.example` to `frontend/.env.production`, set
   `VITE_API_URL` to the deployed API, then build with `npm run build`.
5. Run `python manage.py check --deploy` and
   `python manage.py collectstatic --noinput`; serve `STATIC_ROOT` through the
   deployment's static-file service.

The local database is SQLite. Select a persistent production database and
file-storage strategy for the chosen host before handling real production
traffic; this repository does not assume a hosting provider or provision
production infrastructure.


## Render deployment

Deploy the Django backend as a Render Web Service using the repository's `backend` directory as its root.

- Build command: `pip install -r requirements.txt && python manage.py collectstatic --noinput`
- Start command: `python manage.py migrate && gunicorn config.wsgi:application`
- Health check path: `/api/health/`

Configure these environment variables in Render (never commit secrets):

- `DJANGO_DEBUG=false`
- `DJANGO_SECRET_KEY`: generate a strong random value in Render.
- `DATABASE_URL`: Render PostgreSQL **internal** connection URL.
- `CORS_ALLOWED_ORIGINS`: exact HTTPS Vercel frontend origin.
- `CSRF_TRUSTED_ORIGINS`: exact HTTPS Vercel frontend origin.
- `GITHUB_USERNAME=Kowshik-bh18`
- `DJANGO_TRUST_PROXY_SSL=true`

The settings automatically allow Render's `RENDER_EXTERNAL_HOSTNAME`. After the first deploy, run `python manage.py migrate` if it was not run by the start command, then run `python manage.py seed_portfolio` once in the Render Shell. Do not run the seed command on every deploy because it resets selected portfolio records.
