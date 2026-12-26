#!/usr/bin/env python3
"""Raja's Dosa House — Real-Time Public Website & Smart Card Server.

Zero-dependency Python 3 stdlib backend:
- Serves static assets from ./public with SPA routing fallback (NO admin / cashier routes)
- SQLite database (./data/rdh.db) with WAL mode for real persistence
- Smart Card registration (Full Name + 10-digit Mobile) -> unique RDH-XXXX code
- Smart Card mobile-number check -> returns ONLY the card & total visit count (no bills/history/mobile leaked)
- Server-Sent Events (/api/events) for live updates
"""

from __future__ import annotations

import json
import mimetypes
import os
import queue
import re
import secrets
import sqlite3
import threading
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

from menu_data import MENU_CATEGORIES, MENU_ITEMS, PARCEL_CHARGE

ROOT_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = ROOT_DIR / "public"
DATA_DIR = Path(os.environ.get("RDH_DATA_DIR", str(ROOT_DIR / "data")))
DB_PATH = Path(os.environ.get("RDH_DB_PATH", str(DATA_DIR / "rdh.db")))
PORT = int(os.environ.get("PORT", "8080"))
HOST = os.environ.get("HOST", "127.0.0.1")

DEFAULT_DISCOUNT_PCT = 10.0

SPA_ROUTES = {
    "/",
    "/about",
    "/menu",
    "/smart-card",
    "/qr",
    "/contact",
}

DEFAULT_SETTINGS: dict[str, Any] = {
    "brand_name": "Raja's Dosa House",
    "established_year": 2023,
    "location_short": "Allagadda • NH-40 Route to Tirumala",
    "address": "Kadapa Bypass, NH-40 Kurnool–Kadapa Highway, Allagadda, Nandyal District, Andhra Pradesh 518543",
    "maps_url": "https://maps.app.goo.gl/6GXgKjv6sKGawoWX6",
    "latitude": 15.1171254,
    "longitude": 78.5085331,
    "geofence_radius_km": 25.0,
    "phone": "",
    "email": "",
    "hours_morning": "6:30 AM – 11:30 AM (Morning Tiffins)",
    "hours_evening": "4:30 PM – 9:30 PM (Evening Tiffins)",
    "parcel_charge": PARCEL_CHARGE,
    "seating": "Indoor & Outdoor Seating",
    "google_rating": None,
    "google_review_count": None,
    "external_rating_source": "Justdial",
    "external_rating_value": 4.0,
    "external_rating_count": 410,
    "verified_reviews": [],
}

DB_LOCK = threading.Lock()


class EventHub:
    """Thread-safe SSE broadcast hub emitting strictly non-PII refresh signals."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._subscribers: list[queue.Queue[str]] = []

    def subscribe(self) -> queue.Queue[str]:
        q: queue.Queue[str] = queue.Queue(maxsize=64)
        with self._lock:
            self._subscribers.append(q)
        return q

    def unsubscribe(self, q: queue.Queue[str]) -> None:
        with self._lock:
            if q in self._subscribers:
                self._subscribers.remove(q)

    def broadcast(self, event_name: str, payload: dict[str, Any]) -> None:
        message = f"event: {event_name}\ndata: {json.dumps(payload)}\n\n"
        with self._lock:
            dead: list[queue.Queue[str]] = []
            for q in self._subscribers:
                try:
                    q.put_nowait(message)
                except queue.Full:
                    dead.append(q)
            for q in dead:
                self._subscribers.remove(q)


HUB = EventHub()


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def get_conn() -> sqlite3.Connection:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH), timeout=15.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def init_db() -> None:
    with DB_LOCK:
        conn = get_conn()
        try:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS members (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    rdh_code TEXT UNIQUE NOT NULL,
                    full_name TEXT NOT NULL,
                    mobile TEXT UNIQUE NOT NULL,
                    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'paused')),
                    source TEXT NOT NULL DEFAULT 'web',
                    card_token_hash TEXT,
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS transactions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    member_id INTEGER NOT NULL,
                    rdh_code TEXT NOT NULL,
                    original_bill REAL NOT NULL,
                    discount_pct REAL NOT NULL,
                    discount_amount REAL NOT NULL,
                    final_bill REAL NOT NULL,
                    admin_id INTEGER,
                    admin_name TEXT NOT NULL DEFAULT 'Counter',
                    note TEXT DEFAULT '',
                    created_at TEXT NOT NULL,
                    FOREIGN KEY(member_id) REFERENCES members(id)
                );

                CREATE TABLE IF NOT EXISTS contact_messages (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    phone TEXT NOT NULL,
                    message TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS site_settings (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                );

                CREATE INDEX IF NOT EXISTS idx_members_mobile ON members(mobile);
                CREATE INDEX IF NOT EXISTS idx_members_rdh ON members(rdh_code);
                CREATE INDEX IF NOT EXISTS idx_tx_member ON transactions(member_id);
                """
            )
            for key, value in DEFAULT_SETTINGS.items():
                if key in ("maps_url", "latitude", "longitude", "geofence_radius_km", "address"):
                    conn.execute(
                        "INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
                        (key, json.dumps(value)),
                    )
                else:
                    conn.execute(
                        "INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)",
                        (key, json.dumps(value)),
                    )
            conn.commit()
        finally:
            conn.close()


def get_settings(conn: sqlite3.Connection) -> dict[str, Any]:
    rows = conn.execute("SELECT key, value FROM site_settings").fetchall()
    merged = dict(DEFAULT_SETTINGS)
    for row in rows:
        try:
            merged[row["key"]] = json.loads(row["value"])
        except json.JSONDecodeError:
            merged[row["key"]] = row["value"]
    return merged


def normalize_mobile(raw: str) -> str:
    digits = re.sub(r"\D+", "", raw or "")
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    elif len(digits) == 11 and digits.startswith("0"):
        digits = digits[1:]
    return digits


def generate_unique_rdh_code(conn: sqlite3.Connection) -> str:
    count = conn.execute("SELECT COUNT(*) AS c FROM members").fetchone()["c"]
    base = 1001 + int(count)
    for candidate_num in range(base, 10000):
        code = f"RDH-{candidate_num}"
        if not conn.execute("SELECT 1 FROM members WHERE rdh_code = ?", (code,)).fetchone():
            return code
    for _ in range(500):
        code = f"RDH-{1000 + secrets.randbelow(9000)}"
        if not conn.execute("SELECT 1 FROM members WHERE rdh_code = ?", (code,)).fetchone():
            return code
    return f"RDH-{secrets.token_hex(2).upper()}"


def fetch_card_summary(conn: sqlite3.Connection, member_row: sqlite3.Row) -> dict[str, Any]:
    """Return ONLY the card identity and total visit count — no phone number or bill amounts."""
    visits = conn.execute(
        "SELECT COUNT(*) AS c FROM transactions WHERE member_id = ?",
        (member_row["id"],),
    ).fetchone()["c"]
    return {
        "rdh_code": member_row["rdh_code"],
        "full_name": member_row["full_name"],
        "status": member_row["status"],
        "discount_pct": DEFAULT_DISCOUNT_PCT,
        "created_at": member_row["created_at"],
        "total_visits": int(visits),
    }


class RDHHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, format: str, *args: Any) -> None:
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {self.address_string()} - {format % args}")

    def send_json(self, data: Any, status: int = 200) -> None:
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def send_error_json(self, message: str, status: int = 400, code: str = "error") -> None:
        self.send_json({"ok": False, "error": message, "code": code}, status=status)

    def read_json_body(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0:
            return {}
        if length > 1_000_000:
            raise ValueError("Request payload too large")
        raw = self.rfile.read(length).decode("utf-8")
        data = json.loads(raw)
        if not isinstance(data, dict):
            raise ValueError("JSON object expected")
        return data

    def serve_file(self, file_path: Path, cache_control: str = "public, max-age=300") -> None:
        if not file_path.exists() or not file_path.is_file():
            self.send_error_json("Not found", 404, "not_found")
            return
        mime, _ = mimetypes.guess_type(str(file_path))
        if file_path.suffix == ".webmanifest":
            mime = "application/manifest+json"
        elif file_path.suffix == ".js":
            mime = "application/javascript; charset=utf-8"
        elif file_path.suffix == ".css":
            mime = "text/css; charset=utf-8"
        elif file_path.suffix == ".svg":
            mime = "image/svg+xml"
        elif file_path.suffix == ".html":
            mime = "text/html; charset=utf-8"
            cache_control = "no-cache"
        elif mime is None:
            mime = "application/octet-stream"

        data = file_path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", cache_control)
        if file_path.name == "sw.js":
            self.send_header("Service-Worker-Allowed", "/")
        self.end_headers()
        self.wfile.write(data)

    def handle_sse(self) -> None:
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-cache, no-transform")
        self.send_header("Connection", "keep-alive")
        self.send_header("X-Accel-Buffering", "no")
        self.end_headers()

        q = HUB.subscribe()
        try:
            hello = f"event: connected\ndata: {json.dumps({'ts': utc_now_iso()})}\n\n"
            self.wfile.write(hello.encode("utf-8"))
            self.wfile.flush()
            while True:
                try:
                    msg = q.get(timeout=20.0)
                    self.wfile.write(msg.encode("utf-8"))
                    self.wfile.flush()
                except queue.Empty:
                    self.wfile.write(b": keepalive\n\n")
                    self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, OSError):
            pass
        finally:
            HUB.unsubscribe(q)

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"

        if path == "/api/health":
            self.send_json({"ok": True, "ts": utc_now_iso()})
            return

        if path == "/api/events":
            self.handle_sse()
            return

        if path == "/api/public/config":
            conn = get_conn()
            try:
                settings = get_settings(conn)
                total_members = conn.execute("SELECT COUNT(*) AS c FROM members").fetchone()["c"]
                self.send_json(
                    {
                        "ok": True,
                        "menu_categories": MENU_CATEGORIES,
                        "menu_items": MENU_ITEMS,
                        "parcel_charge": settings.get("parcel_charge", PARCEL_CHARGE),
                        "discount_pct": DEFAULT_DISCOUNT_PCT,
                        "settings": settings,
                        "total_members_count": int(total_members),
                    }
                )
            finally:
                conn.close()
            return

        # Redirect removed /admin and /cashier pages to home
        if path in ("/admin", "/cashier"):
            self.send_response(302)
            self.send_header("Location", "/")
            self.end_headers()
            return

        if path.startswith("/api/admin/") or path.startswith("/api/auth/") or path.startswith("/api/cashier/"):
            self.send_error_json("Not found", 404, "not_found")
            return

        if path in SPA_ROUTES:
            self.serve_file(PUBLIC_DIR / "index.html")
            return

        rel = path.lstrip("/")
        candidate = (PUBLIC_DIR / rel).resolve()
        try:
            candidate.relative_to(PUBLIC_DIR.resolve())
        except ValueError:
            self.send_error_json("Forbidden", 403, "forbidden")
            return

        if candidate.is_file():
            cache = "public, max-age=3600" if "/images/" in path else "no-cache"
            self.serve_file(candidate, cache_control=cache)
            return

        if not path.startswith("/api/") and "." not in Path(path).name:
            self.serve_file(PUBLIC_DIR / "index.html")
            return

        self.send_error_json("Not found", 404, "not_found")

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"

        try:
            body = self.read_json_body()
        except Exception as exc:
            self.send_error_json(f"Invalid JSON body: {exc}", 400, "invalid_json")
            return

        # Check Smart Card with 10-digit mobile number -> returns card & total_visits ONLY
        if path == "/api/members/check":
            mobile = normalize_mobile(str(body.get("mobile", "")))
            if not re.fullmatch(r"[6-9]\d{9}", mobile):
                self.send_error_json("Please enter a valid 10-digit mobile number.", 400, "invalid_mobile")
                return
            conn = get_conn()
            try:
                row = conn.execute("SELECT * FROM members WHERE mobile = ? LIMIT 1", (mobile,)).fetchone()
                if not row:
                    self.send_error_json("No Smart Card found for this mobile number.", 404, "not_found")
                    return
                self.send_json({"ok": True, "member": fetch_card_summary(conn, row)})
            finally:
                conn.close()
            return

        # Register new Smart Card
        if path == "/api/members/register":
            full_name = re.sub(r"\s+", " ", str(body.get("full_name", "")).strip())
            mobile = normalize_mobile(str(body.get("mobile", "")))
            source = str(body.get("source", "web")).strip()[:20] or "web"

            if len(full_name) < 2 or len(full_name) > 80:
                self.send_error_json("Please enter your full name (2–80 characters).", 400, "invalid_name")
                return
            if not re.fullmatch(r"[6-9]\d{9}", mobile):
                self.send_error_json("Please enter a valid 10-digit Indian mobile number.", 400, "invalid_mobile")
                return

            with DB_LOCK:
                conn = get_conn()
                try:
                    existing = conn.execute("SELECT * FROM members WHERE mobile = ? LIMIT 1", (mobile,)).fetchone()
                    if existing:
                        self.send_json(
                            {
                                "ok": False,
                                "code": "already_registered",
                                "error": "This mobile number already has a Smart Card. Opening it now.",
                                "member": fetch_card_summary(conn, existing),
                            },
                            status=409,
                        )
                        return

                    rdh_code = generate_unique_rdh_code(conn)
                    created_at = utc_now_iso()
                    conn.execute(
                        """INSERT INTO members (rdh_code, full_name, mobile, status, source, created_at)
                           VALUES (?, ?, ?, 'active', ?, ?)""",
                        (rdh_code, full_name, mobile, source, created_at),
                    )
                    conn.commit()
                    row = conn.execute("SELECT * FROM members WHERE rdh_code = ?", (rdh_code,)).fetchone()
                    summary = fetch_card_summary(conn, row)
                    total_members = conn.execute("SELECT COUNT(*) AS c FROM members").fetchone()["c"]
                finally:
                    conn.close()

            HUB.broadcast("data.updated", {"kind": "member_created", "total_smart_cards": int(total_members)})
            self.send_json({"ok": True, "member": summary}, status=201)
            return

        if path == "/api/contact":
            name = re.sub(r"\s+", " ", str(body.get("name", "")).strip())
            phone = str(body.get("phone", "")).strip()
            message = str(body.get("message", "")).strip()

            if len(name) < 2 or len(message) < 5:
                self.send_error_json("Please include your name and a brief message.", 400, "invalid_contact")
                return

            with DB_LOCK:
                conn = get_conn()
                try:
                    conn.execute(
                        "INSERT INTO contact_messages (name, phone, message, created_at) VALUES (?, ?, ?, ?)",
                        (name[:80], phone[:30], message[:1000], utc_now_iso()),
                    )
                    conn.commit()
                finally:
                    conn.close()

            self.send_json({"ok": True, "message": "Thank you! Your message has been received by our team."})
            return

        self.send_error_json("Endpoint not found", 404, "not_found")


def main() -> None:
    init_db()
    server = ThreadingHTTPServer((HOST, PORT), RDHHandler)
    print(f"Raja's Dosa House server running at http://{HOST}:{PORT}")
    print(f"SQLite database: {DB_PATH}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down...")
        server.server_close()


if __name__ == "__main__":
    main()
