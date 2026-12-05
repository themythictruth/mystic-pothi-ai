# Mystic Pothi AI — free-first MVP

This starter creates a private web dashboard, connects one YouTube channel with Google OAuth, syncs its uploaded videos, creates locally-generated SEO proposals using Ollama, and requires explicit approval before metadata is published.

## Important limitations of this MVP
- The daily GitHub Action syncs video metadata only. It does **not** yet calculate daily Analytics API reports, detect underperformers, or automatically generate proposals. Those are planned extensions.
- The proposal generator requires Ollama running on the same server as Next.js. On Vercel, `127.0.0.1` refers to the Vercel function, not your PC. For a zero-cost first test, run the dashboard locally and run Ollama locally. For an always-on hosted setup, you need an always-on machine or a hosted model provider.
- Thumbnail generation/upload is not included in this starter. Generate a thumbnail separately, then add an upload route using YouTube `thumbnails.set`. Shorts custom thumbnails have additional processing timing constraints.
- This is a single-owner starter, not a hardened multi-user production product. Before public deployment, add stronger session handling, CSRF protection, rate limiting, encrypted token storage, audit logging and a secure admin identity provider.

## 1. Prerequisites
- Node.js 20+
- A Google account that owns the channel
- A Supabase project
- Google Cloud project with YouTube Data API v3 enabled
- Ollama installed locally for AI metadata suggestions

## 2. Supabase
1. Create a free Supabase project.
2. Open SQL Editor and run `supabase/schema.sql`.
3. Copy Project URL and service-role key from Project Settings > API.
4. Never expose the service-role key in browser code or commit it to Git.

## 3. Google OAuth
1. In Google Cloud Console create/select a project.
2. Enable YouTube Data API v3.
3. Configure OAuth consent screen. Add your Google account as a test user while the app is in Testing.
4. Create OAuth Client ID > Web application.
5. Authorized redirect URI: `http://localhost:3000/api/google/callback` for local testing.
6. Add `https://www.googleapis.com/auth/youtube` and `https://www.googleapis.com/auth/yt-analytics.readonly` are requested by this app. The Analytics scope is reserved for the next analytics module.
7. YouTube OAuth scopes may trigger Google's verification requirements before broad/public use. Keep this as a private personal tool.

## 4. Environment setup
Copy `.env.example` to `.env.local` and fill:
- `APP_PASSWORD`: strong dashboard password
- `SESSION_SECRET`: long random secret
- `CRON_SECRET`: another long random secret
- `APP_URL`: `http://localhost:3000`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`

## 5. Run locally
```bash
npm install
npx next dev
```
Open http://localhost:3000, sign in with `APP_PASSWORD`, click Connect YouTube, authorize the correct channel, then click Sync videos.

Install Ollama and download a model:
```bash
ollama pull llama3.1:8b
ollama serve
```
Then click Generate SEO proposal beside a video. Review the proposal and approve only if correct.

## 6. Free daily sync
Push the project to a private GitHub repository. Add repository Actions secrets:
- `APP_URL` — your deployed dashboard URL
- `CRON_SECRET` — same value as the app environment variable

Enable GitHub Actions. The workflow runs at 09:00 India time (03:30 UTC). Note: GitHub scheduled workflows can be delayed and may be disabled for inactive repositories.

## 7. Deploying
For a first safe test, run locally. Vercel Hobby can host the dashboard, but local Ollama is not reachable from Vercel. Do not deploy until you have a secure persistent refresh-token store and a reachable inference service. Supabase Free projects can pause after inactivity.

## 8. API behavior
- `GET /api/google/connect`: starts OAuth
- `GET /api/google/callback`: saves refresh token in Supabase
- `GET /api/sync`: syncs channel uploads
- `POST /api/propose`: creates a pending SEO proposal
- `POST /api/approve`: publishes approved title/description/tags
- `POST /api/reject`: rejects a proposal
- `GET /api/cron`: secret-protected scheduled metadata sync

Metadata publishing uses `videos.update`. The request includes `snippet.title` and `snippet.categoryId`, as required by YouTube's update semantics. Be careful: omitted snippet fields can be cleared; this starter explicitly preserves description and tags from its database copy.

## 9. Before using with your main channel
- Test with one unimportant video.
- Verify the connected Google account and channel identity.
- Review every title, description and tag.
- Keep the dashboard private.
- Back up the database.
- Do not assume tags alone will increase views; prioritize topic, packaging, CTR and audience retention.
