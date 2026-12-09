# LibLoop Progress

## Checkpoint
- Stable baseline tag: `v1.0-hackathon-baseline` (on `master` / GitHub)
- Active UI branch: `ui-experience-upgrade` (local only — not pushed)
- Remote: https://github.com/Hariti076/LibLoop (private)
- SQLite backups: `backups/` (gitignored)

## Completed
- [x] Core circulation product (auth, inventory, QR, issue/return, analytics)
- [x] Backend tests (8) + frontend production builds
- [x] **UI experience upgrade (frontend-only)**
  - [x] Design tokens: ivory / forest / sage / gold / charcoal
  - [x] Flagship landing: cinematic hero, scroll journey, horizontal gallery, how-it-works, product toggle, closing CTA
  - [x] prefers-reduced-motion support
  - [x] Librarian collapsible sidebar + animated nav indicator
  - [x] Overview skeleton + staggered stat cards
  - [x] Student digital ID polish, due-date progress, discover motion
  - [x] Scanner overlay beam (illustrative UI only)
  - [x] Auth / shared button & card refinements

## Remaining limitations
- [ ] Landing catalog uses live `/books` only when authenticated; otherwise elegant fallback covers (clearly labeled)
- [ ] Further table sorting polish / shared-layout page transitions can wait
- [ ] Push `ui-experience-upgrade` only after review
- [ ] Deploy still needs real Render host in `vercel.json`

## Run
```bat
start.bat
```
- Frontend http://127.0.0.1:5173
- Backend http://127.0.0.1:8000/api/health

## Demo logins (dev only)
- admin@libloop.demo / LibLoop@123
- student@libloop.demo / Student@123
