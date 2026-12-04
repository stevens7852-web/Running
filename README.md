# Half Marathon Build — Online Web App

This is the first hosted-web conversion of the existing Half Marathon Build dashboard. It keeps the original HTML dashboard and adds a web-app shell, account sign-in, server-side AI coach endpoint, Strava OAuth, and a per-user cloud document store.

## What is working in this first conversion

- Existing dashboard UI is preserved in `public/app.html`.
- Claude Artifact APIs are replaced by `public/bridge.js` and the app's own API routes.
- Email magic-link sign-in via Supabase.
- Per-user storage for notes, check-ins, race records, goals, reviews, snapshots and coach reports.
- Server-side OpenAI Responses API call for the AI coach. The OpenAI key stays on the server.
- Strava OAuth connection, refresh-token handling and initial activity / detailed activity / gear mapping.
- Deployment-ready Next.js project structure.

## Important limitations to resolve before calling this production-ready

1. **Garmin:** the original dashboard expects Garmin Connect MCP tools for readiness, training status, HRV, sleep, VO2 max, lactate threshold, training load, weight, nutrition and scheduled workouts. Those are not part of Strava's public API. This project includes an explicit Garmin adapter placeholder and does not fabricate Garmin values. You need eligible Garmin developer/partner access and approved API credentials before those cards can be brought online.
2. **Strava parity:** the first adapter supports activity lists, activity detail, activity laps and shoe/gear lookup. Best-effort and some extended activity data are currently returned as unavailable/empty, and the original page contains further optional data panels which will need endpoint-by-endpoint mapping and testing.
3. **OAuth production review:** create a Strava API application and configure its callback domain and redirect URL. Strava may apply API limits and app review requirements.
4. **Security review:** before inviting other users, add rate limiting, audit logging, token encryption at rest, account deletion / disconnect flows and a full penetration/security review. The included SQL uses per-user RLS and the app never puts API secrets in client code, but this is an initial private-beta scaffold.

## 1. Create Supabase project

1. Create a project at https://supabase.com.
2. Open SQL Editor and run `supabase/schema.sql`.
3. In Authentication → URL Configuration, add your local URL (`http://localhost:3000`) and deployed domain to the allowed redirect URLs.
4. Copy the Project URL and publishable/anon key into `.env.local`.

## 2. Configure Strava

1. Create an API application at https://www.strava.com/settings/api.
2. Set the Authorization Callback Domain to your deployment hostname (for local testing, `localhost`).
3. Set `STRAVA_REDIRECT_URI` to `http://localhost:3000/api/strava/callback` locally, then change it to `https://YOUR_DOMAIN/api/strava/callback` after deployment.
4. Add `STRAVA_CLIENT_ID` and `STRAVA_CLIENT_SECRET` to `.env.local` and the hosting platform's environment variables.
5. Sign in to the app, open Connections & settings, and connect Strava.

## 3. Configure OpenAI

Create an API key in your OpenAI Platform project and set `OPENAI_API_KEY` as a server-only environment variable. Set `OPENAI_MODEL` to a model available to your API project. The app defaults to `gpt-6.2-astra`; change it if your API project uses a different model name.

## 4. Run locally

```bash
cp .env.example .env.local
# Fill in the Supabase, OpenAI and Strava values
npm install
npm run dev
```

Open http://localhost:3000, sign in with the email magic link, then open the dashboard.

## 5. Deploy to Vercel

1. Push this folder to a private GitHub repository.
2. Import the repository into https://vercel.com.
3. Add all `.env.example` values in Vercel Project → Settings → Environment Variables.
4. Set `STRAVA_REDIRECT_URI` to your production URL, e.g. `https://your-app.vercel.app/api/strava/callback`.
5. Add the production domain to Supabase Auth redirect URLs and the Strava callback domain.
6. Deploy, sign in and connect Strava.

## Environment variables

See `.env.example`. `SUPABASE_SERVICE_ROLE_KEY` is required for private server-side Strava token storage. It is used only on the server; do not expose it to the browser. Never prefix secrets with `NEXT_PUBLIC_`.

## Notes on Garmin

Do not use an unofficial Garmin Connect scraping/login workaround for a multi-user hosted app. The clean path is an approved Garmin developer/partner integration or a data provider with a supported agreement. Once credentials and the approved data contract are available, implement each Garmin action in `app/api/integrations/[server]/[tool]/route.ts` and map its response to the exact structures expected by the existing dashboard.
