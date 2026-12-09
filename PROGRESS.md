# Smart Library / LibLoop Progress

## Branch
`ui-experience-upgrade` (local)

## Completed — Smart Library UI redesign
- [x] Brand system: Forest `#12302A`, Sage `#DDE6DA`, Pink `#FF2E8A`, Warm White, Deep Green, Soft Pink, Charcoal
- [x] Manrope typography + reusable CSS variables / Tailwind tokens
- [x] Sticky forest navbar (Home, Explore, Categories, How It Works, Maintenance, About, Login/Sign Up)
- [x] Cinematic photo hero (local library imagery) — Discover. Explore. Retrieve.
- [x] Live Explore carousel from `/api/public/books` (real DB titles/availability)
- [x] Categories with live counts from `/api/public/categories`
- [x] How It Works + QR CTA + Maintenance section + portals
- [x] Split-screen Login/Register redesign
- [x] Student + Admin portal visual refresh (pink accents, Smart Library branding)
- [x] Public catalog API (read-only) — auth/QR/circulation unchanged
- [x] Removed 3D walkthrough from landing (lighter, photo-led experience)
- [x] Frontend production build passes

## Preserved
- JWT auth, roles, QR generation/scanning, issue/return approval, fines, reservations, analytics, SQLite

## Remaining
- [ ] Dedicated maintenance_requests table/API (UI currently routes to inventory/audit workflows)
- [ ] Push/merge UI branch after review
- [ ] Optional deeper admin table chrome polish

## Run
```bat
start.bat
```
http://127.0.0.1:5173 · http://127.0.0.1:8000/api/health

Demo: admin@libloop.demo / LibLoop@123 · student@libloop.demo / Student@123
