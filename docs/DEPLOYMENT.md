# Deployment preparation (do not deploy until ready)

## Prerequisites
- Python **3.12** on Render (`backend/runtime.txt`)
- Vercel for frontend (`frontend/vercel.json`)
- Strong `SECRET_KEY`; never commit `.env`
- Persistent disk on Render for SQLite (`/data`)

## Backend (Render)
1. Connect this repo (private) or deploy from `backend/`.
2. Set env vars from `.env.example` production checklist.
3. `DATABASE_URL=sqlite:////data/libloop.db` with disk mounted at `/data`.
4. `SEED_DEMO_DATA=false`, `ENVIRONMENT=production`.
5. Set `CORS_ORIGINS` and `FRONTEND_URL` to the Vercel origin after it exists.

## Frontend (Vercel)
1. Root directory: `frontend`
2. Build: `npm run build` · Output: `dist`
3. Replace `REPLACE_WITH_RENDER_API_HOST` in `vercel.json` with the Render hostname (no invented URLs).
4. Optional: set `VITE_API_URL` to the public API base if not using rewrites.

## Local vs production API
- Local: Vite proxies `/api` → `http://127.0.0.1:8000`
- Production: browser calls same-origin `/api/...` rewritten to Render, or absolute `VITE_API_URL`

## Data safety
- Back up SQLite before migrate/redeploy (`backups/` locally, gitignored).
- Demo credentials must stay disabled in production.
