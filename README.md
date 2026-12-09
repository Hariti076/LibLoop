# LibLoop

**Smart QR-Based Library Circulation System**  
*Scan. Borrow. Return. Repeat.*

Demonstration configuration for **PVPSIT Central Library** (not an official institutional integration).

## Quick start (Windows)

Requires **Python 3.12** and Node.js 18+.

```bat
start.bat
```

Manual:

```bat
py -3.12 -m venv backend\.venv
backend\.venv\Scripts\python -m pip install -r backend\requirements.txt
cd frontend && npm install && cd ..
copy .env.example backend\.env

cd backend
.venv\Scripts\python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

cd frontend
npm run dev -- --host 127.0.0.1 --port 5173
```

| Service | URL |
|---------|-----|
| App | http://127.0.0.1:5173 |
| API health | http://127.0.0.1:8000/api/health |
| OpenAPI | http://127.0.0.1:8000/docs |

## Demo credentials (development only)

| Role | Email | Password |
|------|-------|----------|
| Librarian | admin@libloop.demo | LibLoop@123 |
| Student | student@libloop.demo | Student@123 |

Set `ENVIRONMENT=production` and `SEED_DEMO_DATA=false` before any real deploy. Do not ship these passwords.

## Features

- Role-based JWT auth (librarian / student registration)
- Title + physical copy inventory with unique QR identities
- QR Studio: PNG, reprint, A4 labels, CSV/XLSX import (`demo/sample_inventory.*`)
- Camera, image-upload, and manual accession scanning
- Borrow/return/renewal requests with librarian verification
- Duplicate issue prevention, due dates, overdue fines
- Reservations (FIFO), digital student ID, shelf locator
- Live analytics, CSV exports, audit logs
- Installable PWA shell (API calls require network)

## Tests

```bat
cd backend
.venv\Scripts\python -m pytest ..\tests -q
```

## Deployment preparation (not deployed yet)

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

- Frontend: `frontend/vercel.json` — replace `REPLACE_WITH_RENDER_API_HOST` after creating the API.
- Backend: `backend/render.yaml` + `backend/runtime.txt` (Python 3.12).
- Attach a Render persistent disk for SQLite (`DATABASE_URL=sqlite:////data/libloop.db`).
- Set `SECRET_KEY`, `CORS_ORIGINS`, `FRONTEND_URL`, `ENVIRONMENT=production`, `SEED_DEMO_DATA=false`.
- Local Vite uses `/api` proxy; production frontend should call the Render API via rewrite or `VITE_API_URL`.

## Known limitations

- Python **3.14** is unsupported locally (use 3.12).
- Free Render SQLite needs a persistent disk or data resets on redeploy.
- Camera permissions vary by browser; upload/manual entry are supported.
- Demo seed runs only when `SEED_DEMO_DATA=true` and `ENVIRONMENT != production`.

## Demo script

See [demo/DEMO_GUIDE.md](demo/DEMO_GUIDE.md).

## Layout

```
LibLoop/
  frontend/   React + Vite PWA
  backend/    FastAPI + SQLite
  tests/      Backend acceptance tests
  demo/       Demo guide + sample imports
  backups/    Local DB backups (gitignored)
  start.bat
```
