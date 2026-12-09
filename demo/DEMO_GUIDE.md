# LibLoop — 5-Minute Hackathon Demo

**Local URLs:** http://127.0.0.1:5173 · API http://127.0.0.1:8000/docs  

**Credentials (development only — never use in production)**  
| Role | Email | Password |
|------|-------|----------|
| Librarian | admin@libloop.demo | LibLoop@123 |
| Student | student@libloop.demo | Student@123 |

## Minute-by-minute sequence

### 0:00–0:40 — Landing & librarian overview
1. Open the landing page; show LibLoop branding and portals.
2. Sign in as librarian → Overview.
3. Point out live counts (copies, available, issued, pending, fines) and the weekly chart.

### 0:40–1:40 — Register a book that never had a QR
4. **Inventory** → Add title (e.g. “Hackathon Networks”) → **Add copy + QR** with accession `ACC-DEMO-777`.
5. **QR Studio** → select the new accession → show unique Copy UID → Download PNG / mention A4 print sheet.
6. Optional: show bulk import using `demo/sample_inventory.csv` or `.xlsx`.

### 1:40–3:00 — Student borrow request
7. Sign out → Student login (`student@libloop.demo`).
8. Show **Digital Library ID** on Home.
9. **Scan** → if camera fails, use **Upload** (saved PNG) or **Manual** `ACC-DEMO-777`.
10. Confirm shelf location (Floor / Rack / Shelf) → **Request borrow**.
11. Emphasize: inventory stays Available until librarian approval (no auto-issue).

### 3:00–4:00 — Librarian approval & duplicate block
12. Librarian → **Circulation Requests** → Approve after “physical verification.”
13. Overview / Inventory now shows Issued.
14. Attempt a second issue on the same copy (another student or Smart Scanner) → backend rejects duplicate issuance.

### 4:00–5:00 — Return, fine rules, analytics
15. Student → Scan same book → **Request return** (still Issued until verified).
16. Librarian Approves return → Available again.
17. Mention overdue fine rule (₹2/day, configurable in Settings).
18. **Analytics** + **Audit Logs** — real SQLite-backed metrics/history.

## Camera fallback (demo-safe)
QR Studio → Download PNG → Student Scan → **Upload**, or type accession / copy UID under **Manual**.

## Talking points
- Existing books without QR are first-class (register → generate identity).
- Students never auto-return by scanning.
- Opaque QR payload (app URL / copy UID), not student PII.
