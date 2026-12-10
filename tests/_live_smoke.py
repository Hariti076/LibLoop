"""Read-only / non-destructive smoke against the running demo servers."""
from __future__ import annotations

import sys
from io import BytesIO

import httpx
from PIL import Image

API = "http://127.0.0.1:8000/api"
FE = "http://127.0.0.1:5173"
results: list[tuple[str, str, str]] = []


def check(name: str, cond: bool, detail: str = "") -> None:
    results.append((name, "PASS" if cond else "FAIL", detail))
    print(f"{'PASS' if cond else 'FAIL'}: {name} {detail}".rstrip())


def main() -> int:
    with httpx.Client(timeout=20.0) as c:
        h = c.get(f"{API}/health")
        check("Live health", h.status_code == 200 and h.json().get("status") == "ok", h.text[:80])

        lib = c.post(f"{API}/auth/login", json={"email": "admin@libloop.demo", "password": "LibLoop@123"})
        check("Librarian login", lib.status_code == 200, str(lib.status_code))
        lib_h = {"Authorization": f"Bearer {lib.json()['access_token']}"} if lib.status_code == 200 else {}

        stu = c.post(f"{API}/auth/login", json={"email": "student@libloop.demo", "password": "Student@123"})
        check("Student login", stu.status_code == 200, str(stu.status_code))
        stu_h = {"Authorization": f"Bearer {stu.json()['access_token']}"} if stu.status_code == 200 else {}

        me = c.get(f"{API}/auth/me", headers=lib_h)
        check("Auth /me", me.status_code == 200 and me.json().get("role") == "librarian")

        pubs = c.get(f"{API}/public/books")
        check(
            "Public catalog",
            pubs.status_code == 200 and len(pubs.json()) > 0,
            f"n={len(pubs.json()) if pubs.status_code == 200 else 0}",
        )

        ov = c.get(f"{API}/overview", headers=lib_h)
        check("Overview analytics", ov.status_code == 200 and ov.json().get("total_copies", 0) > 0)

        audits = c.get(f"{API}/audit-logs", headers=lib_h)
        check("Audit logs", audits.status_code == 200 and isinstance(audits.json(), list))

        copies = c.get(f"{API}/copies", headers=lib_h, params={"status": "available"})
        check("List available copies", copies.status_code == 200 and len(copies.json()) > 0)
        if copies.status_code == 200 and copies.json():
            cp = copies.json()[0]
            png = c.get(f"{API}/copies/{cp['id']}/qr.png")
            check(
                "QR PNG download",
                png.status_code == 200 and png.headers.get("content-type", "").startswith("image/png"),
            )
            if png.status_code == 200:
                img = Image.open(BytesIO(png.content))
                check("QR PNG readable", img.size[0] > 0)
            check(
                "QR payload present",
                bool(cp.get("qr_payload"))
                and (cp["copy_uid"] in cp["qr_payload"] or "/scan/" in cp["qr_payload"]),
            )
            lookup = c.get(
                f"{API}/copies/lookup",
                headers=stu_h,
                params={"accession_number": cp["accession_number"]},
            )
            check(
                "Manual accession lookup",
                lookup.status_code == 200 and lookup.json()["accession_number"] == cp["accession_number"],
            )

        forbidden = c.get(f"{API}/overview", headers=stu_h)
        check("Student blocked from overview", forbidden.status_code == 403)

        fe = c.get(f"{FE}/")
        check(
            "Frontend serves",
            fe.status_code == 200
            and ("root" in fe.text or "LibLoop" in fe.text or '<div id="root"' in fe.text),
        )
        proxied = c.get(f"{FE}/api/health")
        check(
            "Vite /api proxy",
            proxied.status_code == 200 and proxied.json().get("status") == "ok",
            proxied.text[:80],
        )
        proxied_pub = c.get(f"{FE}/api/public/stats")
        check("Proxy public stats", proxied_pub.status_code == 200)

    fail = [r for r in results if r[1] == "FAIL"]
    print(f"\nSUMMARY {len(results) - len(fail)}/{len(results)} PASS")
    return 1 if fail else 0


if __name__ == "__main__":
    raise SystemExit(main())
