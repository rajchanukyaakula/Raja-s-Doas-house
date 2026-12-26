# Raja's Dosa House — Luxury Editorial Digital Experience

A custom-designed, zero-build, full-stack web application and Progressive Web App (PWA) for **Raja's Dosa House** (Established 2023 · 100% Pure Vegetarian · Allagadda, NH-40 Route to Tirumala).

## Quick Start

```bash
python3 server.py
```

Open `http://127.0.0.1:8080`.

The server uses only the Python standard library (`ThreadingHTTPServer`, `sqlite3`, `hashlib.scrypt`, Server-Sent Events) and creates a clean SQLite database at `data/rdh.db` with **zero fabricated statistics**.

### Optional demo records (for previewing populated charts)

```bash
python3 seed_demo.py
```

### Default Staff Credentials (override via environment variables)

| Portal | URL | Username | Default Password | Env Variable |
|---|---|---|---|---|
| Cashier POS | `/cashier` | `cashier` | `cashier2023` | `RDH_CASHIER_PASSWORD` |
| Admin Analytics | `/admin` | `admin` | `rajaadmin2023` | `RDH_ADMIN_PASSWORD` |

## Routes

- `/` — Cinematic Homepage (brand intro splash, asymmetrical hero, editorial storytelling, signature trio, Tirumala route, verified rating note, final CTA)
- `/about` — The Raja's Story (Est. 2023, daily batches, hygienic kitchen, indoor/outdoor seating)
- `/menu` — Editorial Food Magazine Showcase (all 77 numbered PDF items + Mini Tiffin ₹180 + parcel charge note)
- `/smart-card` — Luxury Digital Smart Card Membership (`RDH-XXXX`, 10% OFF badge, 3D desktop tilt, real-time SSE visit & savings counter, visit history)
- `/qr` — QR-entry Smart Card route (automatically opens the registration modal)
- `/cashier` — High-contrast, fast, touch-friendly POS Companion App (real-time 10% discount math, zero distracting animations)
- `/admin` — Editorial Admin Analytics Dashboard (real SQLite KPIs, minimal SVG line/bar charts, top members, CSV export, live settings editor)
- `/contact` — Hours, NH-40 directions, live QR poster preview, inquiry form saved to SQLite

## Important Menu Notes (from supplied PDF)

1. **Item #10 — Butter Masala Dosa**: Printed as `-4` on page 1 of the PDF (typo). Set to `₹130` and flagged in the Admin dashboard under *Menu Price Notes* pending owner confirmation.
2. **Item #48 — Pure Ghee Pongal**: Listed as `₹70 (morning only)` on page 2 of the PDF (used faithfully across the app rather than the ₹60 draft mention).
3. **Parcel Charge**: `₹5 extra for each parcel` noted directly from page 2.
4. **Photography**: Bespoke editorial food and ambience images are stored in `public/images/` as realistic placeholders and can be replaced directly with actual restaurant photographs using the same filenames.
