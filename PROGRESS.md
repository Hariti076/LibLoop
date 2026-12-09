# LibLoop Progress

## Checkpoint
- Git baseline tag: `v1.0-hackathon-baseline` (local, commit on `master`)
- SQLite backup: `backups/libloop-*.db` (gitignored)
- Remote: **none configured** — local checkpoint preserved; push when a private remote is added
- Readiness pass: authenticated exports, student nav, QR deep-link, deploy docs

## Completed
- [x] Auth, roles, student registration, persistent SQLite
- [x] Inventory + unique QR per copy + QR Studio (PNG/print/import)
- [x] Scan via camera / image upload / manual accession
- [x] Issue/return/renewal + librarian approval + duplicate prevention
- [x] Fines, reservations, digital ID, shelf locator
- [x] Analytics + audit logs (DB-backed)
- [x] Authenticated CSV exports (transactions/inventory)
- [x] Student desktop nav placement fix + QR deep-link lookup
- [x] Deploy prep: `runtime.txt`, Render disk note, Vercel rewrite placeholder
- [x] Backend tests: 8 passed · Frontend production build: passed

## Pending (post-hackathon / tomorrow)
- [ ] Wire real Render host into `frontend/vercel.json`
- [ ] Deploy only after secrets + disk configured
- [ ] Full device camera walkthrough on demo laptop
- [ ] Optional Postgres if multi-instance needed

## Run
```bat
start.bat
```
- Frontend http://127.0.0.1:5173
- Backend http://127.0.0.1:8000/api/health

## Demo logins (dev only)
- admin@libloop.demo / LibLoop@123
- student@libloop.demo / Student@123

## Tomorrow testing checklist
1. `start.bat` — both servers healthy
2. Librarian overview numbers match DB after an issue/return
3. New copy → QR Studio PNG → student upload/manual scan → borrow request
4. Approve issue → duplicate issue rejected
5. Return request → approve → available + analytics/audit updated
6. Import `demo/sample_inventory.csv` (duplicate row skipped)
7. `npm run build` in `frontend/` still passes
