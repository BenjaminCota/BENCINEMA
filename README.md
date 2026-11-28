<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/729af666-833d-4357-9d77-b7ebe8af475a

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Run with Docker Compose

This spins up three containers on a private Docker network: `db` (PostgreSQL,
with a named volume so data survives restarts), `backend` (Express API on
port 3000) and `frontend` (Vite dev server on port 5173, proxying `/api/*` to
the backend).

**Prerequisites:** Docker Desktop (or Docker Engine + Compose plugin).

1. Copy the env template if you don't already have a `.env`:
   `cp .env.example .env`
   (the `SESSION_SECRET` and `POSTGRES_PASSWORD` defaults are fine for local
   use; Supabase vars are **not** required in Docker mode — the backend uses
   the local `db` container instead).
2. Build and start everything:
   `docker compose up -d --build`
3. Check all three containers are healthy:
   `docker compose ps`
4. Open the app: http://localhost:5173
5. Check the backend/API status (there's no Django/Swagger here since the
   backend is Express — this JSON endpoint is the equivalent check):
   http://localhost:3000/api/health
6. Test persistence: register a user on http://localhost:5173, then run
   `docker compose down` followed by `docker compose up -d`, and log back in
   with the same credentials — the account is still there because the
   PostgreSQL data lives in the `db_data` volume, not inside the container.
7. Tear everything down (add `-v` to also delete the database volume):
   `docker compose down`

See [docker-compose.yml](docker-compose.yml), [Dockerfile.backend](Dockerfile.backend),
[Dockerfile.frontend](Dockerfile.frontend) and [docker/init-db/01-schema.sql](docker/init-db/01-schema.sql)
for the details, and [RA4-adaptacion.md](RA4-adaptacion.md) for how this setup
maps to the original RA4 assignment (which assumed Django + MySQL).
