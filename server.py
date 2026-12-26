#!/usr/bin/env python3
"""Raja's Dosa House — Luxury Editorial Digital Experience Server.

Zero-dependency Python 3 stdlib backend:
- Serves static assets from ./public with SPA routing fallback
- SQLite database (./data/rdh.db) with WAL mode for real persistence
- Secure scrypt password hashing & session tokens for Cashier / Admin
- Server-Sent Events (/api/events) for true real-time updates across Smart Card, Cashier & Admin
"""

from __future__ import annotations

import csv
import hashlib
import hmac
import io
import json
import mimetypes
import os
import queue
import re
import secrets
import sqlite3
import threading
import time
from datetime import datetime, timedelta, timezone
from http import HTTPStatus
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

from menu_data import MENU_CATEGORIES, MENU_ITEMS, PARCEL_CHARGE

ROOT_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = ROOT_DIR / "public"
DATA_DIR = Path(os.environ.get("RDH_DATA_DIR", str(ROOT_DIR / "data")))
DB_PATH = Path(os.environ.get("RDH_DB_PATH", str(DATA_DIR / "rdh.db")))
PORT = int(os.environ.get("PORT", "8080"))
HOST = os.environ.get("HOST", "127.0.0.1")

SESSION_TTL_HOURS = 18
DEFAULT_DISCOUNT_PCT = 10.0

SPA_ROUTES = {
    "/",
    "/about",
    "/menu",
    "/smart-card",
    "/qr",
    "/cashier",
    "/admin",
    "/contact",
}

DEFAULT_SETTINGS: dict[str, Any] = {
    "brand_name": "Raja's Dosa House",
    "established_year": 2023,
    "location_short": "Allagadda • NH-40 Route to Tirumala",
    "address": "Main Road, NH-40 Kurnool–Kadapa Highway, Allagadda, Andhra Pradesh 518543",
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
    """Thread-safe SSE broadcast hub."""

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


def today_local_str() -> str:
    return datetime.now().strftime("%Y-%m-%d")


def hash_password(password: str, salt: str | None = None) -> tuple[str, str]:
    if salt is None:
        salt = secrets.token_hex(16)
    dk = hashlib.scrypt(
        password.encode("utf-8"),
        salt=bytes.fromhex(salt),
        n=2**14,
        r=8,
        p=1,
        dklen=32,
    )
    return dk.hex(), salt


def verify_password(password: str, stored_hash: str, salt: str) -> bool:
    computed, _ = hash_password(password, salt)
    return hmac.compare_digest(computed, stored_hash)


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
                CREATE TABLE IF NOT EXISTS staff_users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT UNIQUE NOT NULL,
                    display_name TEXT NOT NULL,
                    role TEXT NOT NULL CHECK(role IN ('cashier', 'admin')),
                    password_hash TEXT NOT NULL,
                    salt TEXT NOT NULL,
                    active INTEGER NOT NULL DEFAULT 1,
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS sessions (
                    token TEXT PRIMARY KEY,
                    staff_id INTEGER NOT NULL,
                    created_at TEXT NOT NULL,
                    expires_at TEXT NOT NULL,
                    FOREIGN KEY(staff_id) REFERENCES staff_users(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS members (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    rdh_code TEXT UNIQUE NOT NULL,
                    full_name TEXT NOT NULL,
                    mobile TEXT UNIQUE NOT NULL,
                    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'paused')),
                    source TEXT NOT NULL DEFAULT 'web',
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
                    cashier_id INTEGER,
                    cashier_name TEXT NOT NULL,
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
                CREATE INDEX IF NOT EXISTS idx_tx_created ON transactions(created_at);
                """
            )

            # Ensure default staff accounts exist (can be overridden via env vars)
            cashier_pw = os.environ.get("RDH_CASHIER_PASSWORD", "cashier2023")
            admin_pw = os.environ.get("RDH_ADMIN_PASSWORD", "rajaadmin2023")

            existing_cashier = conn.execute(
                "SELECT id FROM staff_users WHERE username = ?", ("cashier",)
            ).fetchone()
            if not existing_cashier:
                ph, salt = hash_password(cashier_pw)
                conn.execute(
                    """INSERT INTO staff_users (username, display_name, role, password_hash, salt, created_at)
                       VALUES (?, ?, 'cashier', ?, ?, ?)""",
                    ("cashier", "Counter Cashier", ph, salt, utc_now_iso()),
                )

            existing_admin = conn.execute(
                "SELECT id FROM staff_users WHERE username = ?", ("admin",)
            ).fetchone()
            if not existing_admin:
                ph, salt = hash_password(admin_pw)
                conn.execute(
                    """INSERT INTO staff_users (username, display_name, role, password_hash, salt, created_at)
                       VALUES (?, ?, 'admin', ?, ?, ?)""",
                    ("admin", "Raja's Admin", ph, salt, utc_now_iso()),
                )

            # Seed default site settings if missing
            for key, value in DEFAULT_SETTINGS.items():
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


def normalize_rdh(raw: str) -> str:
    cleaned = re.sub(r"\s+", "", (raw or "").upper())
    if re.fullmatch(r"\d{4}", cleaned):
        return f"RDH-{cleaned}"
    if re.fullmatch(r"RDH\d{4}", cleaned):
        return f"RDH-{cleaned[3:]}"
    return cleaned


def generate_unique_rdh_code(conn: sqlite3.Connection) -> str:
    """Generate a memorable unique RDH-XXXX membership code starting from 1001–9999."""
    count = conn.execute("SELECT COUNT(*) AS c FROM members").fetchone()["c"]
    base = 1001 + int(count)
    # Try sequential-feeling friendly codes first, then cryptographic fallback
    for candidate_num in range(base, 10000):
        code = f"RDH-{candidate_num}"
        exists = conn.execute("SELECT 1 FROM members WHERE rdh_code = ?", (code,)).fetchone()
        if not exists:
            return code
    for _ in range(500):
        code = f"RDH-{1000 + secrets.randbelow(9000)}"
        exists = conn.execute("SELECT 1 FROM members WHERE rdh_code = ?", (code,)).fetchone()
        if not exists:
            return code
    return f"RDH-{secrets.token_hex(2).upper()}"


def fetch_member_bundle(conn: sqlite3.Connection, member_row: sqlite3.Row) -> dict[str, Any]:
    stats = conn.execute(
        """
        SELECT
            COUNT(*) AS total_visits,
            COALESCE(SUM(original_bill), 0) AS total_gross,
            COALESCE(SUM(discount_amount), 0) AS total_saved,
            COALESCE(SUM(final_bill), 0) AS total_spent,
            MAX(created_at) AS last_visit_at
        FROM transactions
        WHERE member_id = ?
        """,
        (member_row["id"],),
    ).fetchone()

    tx_rows = conn.execute(
        """
        SELECT id, rdh_code, original_bill, discount_pct, discount_amount, final_bill, cashier_name, note, created_at
        FROM transactions
        WHERE member_id = ?
        ORDER BY created_at DESC, id DESC
        LIMIT 50
        """,
        (member_row["id"],),
    ).fetchall()

    return {
        "id": member_row["id"],
        "rdh_code": member_row["rdh_code"],
        "full_name": member_row["full_name"],
        "mobile": member_row["mobile"],
        "mobile_masked": f"••••••{member_row['mobile'][-4:]}" if len(member_row["mobile"]) >= 4 else member_row["mobile"],
        "status": member_row["status"],
        "eligible_for_discount": member_row["status"] == "active",
        "discount_pct": DEFAULT_DISCOUNT_PCT,
        "source": member_row["source"],
        "created_at": member_row["created_at"],
        "stats": {
            "total_visits": int(stats["total_visits"]),
            "total_gross": round(float(stats["total_gross"]), 2),
            "total_saved": round(float(stats["total_saved"]), 2),
            "total_spent": round(float(stats["total_spent"]), 2),
            "last_visit_at": stats["last_visit_at"],
        },
        "transactions": [dict(r) for r in tx_rows],
    }


def fetch_kpis(conn: sqlite3.Connection) -> dict[str, Any]:
    total_cards = conn.execute("SELECT COUNT(*) AS c FROM members").fetchone()["c"]
    active_cards = conn.execute("SELECT COUNT(*) AS c FROM members WHERE status = 'active'").fetchone()["c"]
    tx_agg = conn.execute(
        """
        SELECT
            COUNT(*) AS total_visits,
            COALESCE(SUM(original_bill), 0) AS gross_sales,
            COALESCE(SUM(discount_amount), 0) AS total_discounts,
            COALESCE(SUM(final_bill), 0) AS net_sales,
            COALESCE(AVG(original_bill), 0) AS avg_bill
        FROM transactions
        """
    ).fetchone()

    today_prefix = today_local_str()
    today_agg = conn.execute(
        """
        SELECT
            COUNT(*) AS today_visits,
            COALESCE(SUM(final_bill), 0) AS today_net_sales,
            COALESCE(SUM(discount_amount), 0) AS today_discounts
        FROM transactions
        WHERE substr(created_at, 1, 10) = ?
        """,
        (today_prefix,),
    ).fetchone()

    today_cards = conn.execute(
        "SELECT COUNT(*) AS c FROM members WHERE substr(created_at, 1, 10) = ?",
        (today_prefix,),
    ).fetchone()["c"]

    return {
        "total_smart_cards": int(total_cards),
        "active_smart_cards": int(active_cards),
        "total_visits": int(tx_agg["total_visits"]),
        "gross_sales": round(float(tx_agg["gross_sales"]), 2),
        "total_discounts": round(float(tx_agg["total_discounts"]), 2),
        "net_sales": round(float(tx_agg["net_sales"]), 2),
        "avg_bill": round(float(tx_agg["avg_bill"]), 2),
        "today_visits": int(today_agg["today_visits"]),
        "today_net_sales": round(float(today_agg["today_net_sales"]), 2),
        "today_discounts": round(float(today_agg["today_discounts"]), 2),
        "today_smart_cards": int(today_cards),
    }


def fetch_recent_transactions(conn: sqlite3.Connection, limit: int = 25) -> list[dict[str, Any]]:
    rows = conn.execute(
        """
        SELECT
            t.id, t.rdh_code, m.full_name, m.mobile,
            t.original_bill, t.discount_pct, t.discount_amount, t.final_bill,
            t.cashier_name, t.note, t.created_at
        FROM transactions t
        JOIN members m ON m.id = t.member_id
        ORDER BY t.created_at DESC, t.id DESC
        LIMIT ?
        """,
        (limit,),
    ).fetchall()
    return [dict(r) for r in rows]


def fetch_admin_analytics(conn: sqlite3.Connection, days: int = 30) -> dict[str, Any]:
    days = max(7, min(180, days))
    kpis = fetch_kpis(conn)

    start_date = (datetime.now() - timedelta(days=days - 1)).date()
    date_keys = [(start_date + timedelta(days=i)).isoformat() for i in range(days)]

    tx_by_day_rows = conn.execute(
        """
        SELECT
            substr(created_at, 1, 10) AS day,
            COUNT(*) AS visits,
            COALESCE(SUM(original_bill), 0) AS gross_sales,
            COALESCE(SUM(discount_amount), 0) AS discounts,
            COALESCE(SUM(final_bill), 0) AS net_sales
        FROM transactions
        GROUP BY day
        """
    ).fetchall()
    tx_by_day = {r["day"]: dict(r) for r in tx_by_day_rows}

    members_by_day_rows = conn.execute(
        """
        SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS new_members
        FROM members
        GROUP BY day
        """
    ).fetchall()
    members_by_day = {r["day"]: int(r["new_members"]) for r in members_by_day_rows}

    # Baseline members registered before window start
    before_count = conn.execute(
        "SELECT COUNT(*) AS c FROM members WHERE substr(created_at, 1, 10) < ?",
        (date_keys[0],),
    ).fetchone()["c"]

    daily_series = []
    running_members = int(before_count)
    for d in date_keys:
        txd = tx_by_day.get(d, {})
        nm = members_by_day.get(d, 0)
        running_members += nm
        daily_series.append(
            {
                "date": d,
                "visits": int(txd.get("visits", 0)),
                "gross_sales": round(float(txd.get("gross_sales", 0.0)), 2),
                "discounts": round(float(txd.get("discounts", 0.0)), 2),
                "net_sales": round(float(txd.get("net_sales", 0.0)), 2),
                "new_members": nm,
                "cumulative_members": running_members,
            }
        )

    top_members_rows = conn.execute(
        """
        SELECT
            m.rdh_code, m.full_name, m.mobile, m.status, m.created_at,
            COUNT(t.id) AS total_visits,
            COALESCE(SUM(t.discount_amount), 0) AS total_saved,
            COALESCE(SUM(t.final_bill), 0) AS total_spent,
            MAX(t.created_at) AS last_visit_at
        FROM members m
        LEFT JOIN transactions t ON t.member_id = m.id
        GROUP BY m.id
        ORDER BY total_visits DESC, total_spent DESC, m.created_at DESC
        LIMIT 50
        """
    ).fetchall()

    messages_rows = conn.execute(
        "SELECT id, name, phone, message, created_at FROM contact_messages ORDER BY id DESC LIMIT 30"
    ).fetchall()

    flagged_items = [
        {
            "num": item["num"],
            "name": item["name"],
            "current_price": item["price"],
            "note": item["price_note"],
        }
        for item in MENU_ITEMS
        if item.get("price_note")
    ]

    return {
        "kpis": kpis,
        "daily_series": daily_series,
        "top_members": [dict(r) for r in top_members_rows],
        "recent_transactions": fetch_recent_transactions(conn, limit=100),
        "messages": [dict(r) for r in messages_rows],
        "settings": get_settings(conn),
        "flagged_menu_notes": flagged_items,
        "window_days": days,
    }


def round_money(value: float) -> float:
    return round(float(value) + 1e-9, 2)


class RDHHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, format: str, *args: Any) -> None:
        # Clean concise log line
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {self.address_string()} - {format % args}")

    # --- Helpers ---
    def send_json(self, data: Any, status: int = 200, extra_headers: dict[str, str] | None = None) -> None:
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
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

    def get_session_token(self) -> str | None:
        auth = self.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            return auth[7:].strip() or None
        cookie_hdr = self.headers.get("Cookie", "")
        if cookie_hdr:
            cookie = SimpleCookie()
            try:
                cookie.load(cookie_hdr)
                if "rdh_session" in cookie:
                    return cookie["rdh_session"].value or None
            except Exception:
                return None
        return None

    def get_current_staff(self) -> dict[str, Any] | None:
        token = self.get_session_token()
        if not token:
            return None
        conn = get_conn()
        try:
            row = conn.execute(
                """
                SELECT s.token, s.expires_at, u.id, u.username, u.display_name, u.role, u.active
                FROM sessions s
                JOIN staff_users u ON u.id = s.staff_id
                WHERE s.token = ?
                """,
                (token,),
            ).fetchone()
            if not row or not row["active"]:
                return None
            if row["expires_at"] < utc_now_iso():
                conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
                conn.commit()
                return None
            return {
                "id": row["id"],
                "username": row["username"],
                "display_name": row["display_name"],
                "role": row["role"],
                "token": row["token"],
            }
        finally:
            conn.close()

    def require_staff(self, allowed_roles: tuple[str, ...]) -> dict[str, Any] | None:
        staff = self.get_current_staff()
        if not staff:
            self.send_error_json("Authentication required. Please sign in.", 401, "unauthorized")
            return None
        if staff["role"] not in allowed_roles:
            self.send_error_json("You do not have permission for this action.", 403, "forbidden")
            return None
        return staff

    # --- Static file serving ---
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

    # --- SSE Streaming ---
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

    # --- HTTP Dispatch ---
    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"
        query = parse_qs(parsed.query)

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

        if path == "/api/auth/me":
            staff = self.get_current_staff()
            self.send_json({"ok": True, "user": staff})
            return

        if path == "/api/members/lookup":
            raw_q = (query.get("q", [""])[0] or "").strip()
            if not raw_q:
                self.send_error_json("Enter an RDH-XXXX code or 10-digit mobile number.", 400, "missing_query")
                return
            conn = get_conn()
            try:
                norm_code = normalize_rdh(raw_q)
                norm_mob = normalize_mobile(raw_q)
                row = conn.execute(
                    "SELECT * FROM members WHERE rdh_code = ? OR mobile = ? LIMIT 1",
                    (norm_code, norm_mob if len(norm_mob) == 10 else "__none__"),
                ).fetchone()
                if not row:
                    self.send_error_json("No Smart Card found for that code or mobile number.", 404, "not_found")
                    return
                self.send_json({"ok": True, "member": fetch_member_bundle(conn, row)})
            finally:
                conn.close()
            return

        if path.startswith("/api/members/"):
            raw_code = path.split("/api/members/", 1)[1]
            norm_code = normalize_rdh(raw_code)
            conn = get_conn()
            try:
                row = conn.execute("SELECT * FROM members WHERE rdh_code = ?", (norm_code,)).fetchone()
                if not row:
                    self.send_error_json("Smart Card not found.", 404, "not_found")
                    return
                self.send_json({"ok": True, "member": fetch_member_bundle(conn, row)})
            finally:
                conn.close()
            return

        if path == "/api/cashier/summary":
            staff = self.require_staff(("cashier", "admin"))
            if not staff:
                return
            conn = get_conn()
            try:
                self.send_json(
                    {
                        "ok": True,
                        "staff": {"display_name": staff["display_name"], "role": staff["role"], "username": staff["username"]},
                        "date": today_local_str(),
                        "kpis": fetch_kpis(conn),
                        "recent_transactions": fetch_recent_transactions(conn, limit=25),
                    }
                )
            finally:
                conn.close()
            return

        if path == "/api/cashier/search":
            staff = self.require_staff(("cashier", "admin"))
            if not staff:
                return
            raw_q = (query.get("q", [""])[0] or "").strip()
            conn = get_conn()
            try:
                if not raw_q:
                    rows = conn.execute("SELECT * FROM members ORDER BY created_at DESC LIMIT 8").fetchall()
                else:
                    norm_code = normalize_rdh(raw_q)
                    digits = re.sub(r"\D+", "", raw_q)
                    rows = conn.execute(
                        """
                        SELECT * FROM members
                        WHERE rdh_code LIKE ? OR mobile LIKE ? OR LOWER(full_name) LIKE ?
                        ORDER BY created_at DESC
                        LIMIT 12
                        """,
                        (f"%{norm_code}%", f"%{digits}%" if digits else "__none__", f"%{raw_q.lower()}%"),
                    ).fetchall()
                self.send_json({"ok": True, "results": [fetch_member_bundle(conn, r) for r in rows]})
            finally:
                conn.close()
            return

        if path == "/api/admin/analytics":
            staff = self.require_staff(("admin",))
            if not staff:
                return
            try:
                days = int(query.get("days", ["30"])[0])
            except ValueError:
                days = 30
            conn = get_conn()
            try:
                self.send_json({"ok": True, **fetch_admin_analytics(conn, days=days)})
            finally:
                conn.close()
            return

        if path == "/api/admin/export.csv":
            staff = self.require_staff(("admin",))
            if not staff:
                return
            conn = get_conn()
            try:
                rows = fetch_recent_transactions(conn, limit=10000)
                buf = io.StringIO()
                writer = csv.writer(buf)
                writer.writerow(["ID", "Date", "RDH Code", "Customer Name", "Mobile", "Original Bill", "Discount %", "Discount Amount", "Final Bill", "Cashier", "Note"])
                for r in rows:
                    writer.writerow([
                        r["id"], r["created_at"], r["rdh_code"], r["full_name"], r["mobile"],
                        f"{r['original_bill']:.2f}", f"{r['discount_pct']:.1f}", f"{r['discount_amount']:.2f}",
                        f"{r['final_bill']:.2f}", r["cashier_name"], r.get("note", ""),
                    ])
                data = buf.getvalue().encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "text/csv; charset=utf-8")
                self.send_header("Content-Disposition", 'attachment; filename="rajas-dosa-house-transactions.csv"')
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
            finally:
                conn.close()
            return

        # Static file or SPA fallback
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

        # SPA fallback for unknown non-api paths without file extension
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
                    existing = conn.execute("SELECT * FROM members WHERE mobile = ?", (mobile,)).fetchone()
                    if existing:
                        bundle = fetch_member_bundle(conn, existing)
                        self.send_json(
                            {
                                "ok": False,
                                "code": "already_registered",
                                "error": f"This mobile number is already registered as {existing['rdh_code']}.",
                                "member": bundle,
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
                    bundle = fetch_member_bundle(conn, row)
                    kpis = fetch_kpis(conn)
                finally:
                    conn.close()

            HUB.broadcast("member.created", {"rdh_code": bundle["rdh_code"], "full_name": bundle["full_name"], "kpis": kpis})
            self.send_json({"ok": True, "member": bundle, "kpis": kpis}, status=201)
            return

        if path == "/api/auth/login":
            username = str(body.get("username", "")).strip().lower()
            password = str(body.get("password", ""))
            if not username or not password:
                self.send_error_json("Username and password are required.", 400, "missing_credentials")
                return

            with DB_LOCK:
                conn = get_conn()
                try:
                    user = conn.execute(
                        "SELECT * FROM staff_users WHERE LOWER(username) = ? AND active = 1",
                        (username,),
                    ).fetchone()
                    if not user or not verify_password(password, user["password_hash"], user["salt"]):
                        self.send_error_json("Invalid username or password.", 401, "invalid_credentials")
                        return

                    token = secrets.token_urlsafe(32)
                    now = utc_now_iso()
                    expires = (datetime.now(timezone.utc) + timedelta(hours=SESSION_TTL_HOURS)).isoformat(timespec="seconds")
                    conn.execute(
                        "INSERT INTO sessions (token, staff_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
                        (token, user["id"], now, expires),
                    )
                    conn.commit()
                    payload = {
                        "ok": True,
                        "token": token,
                        "user": {
                            "id": user["id"],
                            "username": user["username"],
                            "display_name": user["display_name"],
                            "role": user["role"],
                        },
                    }
                finally:
                    conn.close()

            cookie_val = f"rdh_session={token}; Path=/; HttpOnly; SameSite=Lax; Max-Age={SESSION_TTL_HOURS * 3600}"
            self.send_json(payload, extra_headers={"Set-Cookie": cookie_val})
            return

        if path == "/api/auth/logout":
            token = self.get_session_token()
            if token:
                with DB_LOCK:
                    conn = get_conn()
                    try:
                        conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
                        conn.commit()
                    finally:
                        conn.close()
            self.send_json(
                {"ok": True},
                extra_headers={"Set-Cookie": "rdh_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0"},
            )
            return

        if path == "/api/cashier/transactions":
            staff = self.require_staff(("cashier", "admin"))
            if not staff:
                return

            raw_code = str(body.get("rdh_code", "")).strip()
            raw_amount = body.get("original_bill")
            note = str(body.get("note", "")).strip()[:160]

            try:
                original_bill = round_money(float(raw_amount))
            except (TypeError, ValueError):
                self.send_error_json("Please enter a valid bill amount.", 400, "invalid_amount")
                return

            if original_bill <= 0 or original_bill > 100000:
                self.send_error_json("Bill amount must be between ₹1 and ₹1,00,000.", 400, "invalid_amount")
                return

            norm_code = normalize_rdh(raw_code)
            with DB_LOCK:
                conn = get_conn()
                try:
                    member = conn.execute("SELECT * FROM members WHERE rdh_code = ?", (norm_code,)).fetchone()
                    if not member:
                        self.send_error_json("Customer Smart Card not found.", 404, "not_found")
                        return
                    if member["status"] != "active":
                        self.send_error_json("This Smart Card is currently paused and not eligible for discounts.", 409, "inactive_member")
                        return

                    discount_pct = DEFAULT_DISCOUNT_PCT
                    discount_amount = round_money(original_bill * (discount_pct / 100.0))
                    final_bill = round_money(original_bill - discount_amount)
                    created_at = utc_now_iso()

                    cur = conn.execute(
                        """
                        INSERT INTO transactions (
                            member_id, rdh_code, original_bill, discount_pct,
                            discount_amount, final_bill, cashier_id, cashier_name, note, created_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            member["id"], member["rdh_code"], original_bill, discount_pct,
                            discount_amount, final_bill, staff["id"], staff["display_name"], note, created_at,
                        ),
                    )
                    tx_id = cur.lastrowid
                    conn.commit()

                    bundle = fetch_member_bundle(conn, member)
                    kpis = fetch_kpis(conn)
                    tx_record = {
                        "id": tx_id,
                        "rdh_code": member["rdh_code"],
                        "full_name": member["full_name"],
                        "original_bill": original_bill,
                        "discount_pct": discount_pct,
                        "discount_amount": discount_amount,
                        "final_bill": final_bill,
                        "cashier_name": staff["display_name"],
                        "note": note,
                        "created_at": created_at,
                    }
                finally:
                    conn.close()

            HUB.broadcast(
                "transaction.created",
                {
                    "transaction": tx_record,
                    "rdh_code": bundle["rdh_code"],
                    "member_stats": bundle["stats"],
                    "kpis": kpis,
                },
            )
            self.send_json({"ok": True, "transaction": tx_record, "member": bundle, "kpis": kpis}, status=201)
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

    def do_PATCH(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"

        try:
            body = self.read_json_body()
        except Exception as exc:
            self.send_error_json(f"Invalid JSON body: {exc}", 400, "invalid_json")
            return

        if path == "/api/admin/settings":
            staff = self.require_staff(("admin",))
            if not staff:
                return
            allowed_keys = set(DEFAULT_SETTINGS.keys())
            with DB_LOCK:
                conn = get_conn()
                try:
                    for key, value in body.items():
                        if key in allowed_keys:
                            conn.execute(
                                "INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
                                (key, json.dumps(value)),
                            )
                    conn.commit()
                    settings = get_settings(conn)
                finally:
                    conn.close()
            HUB.broadcast("settings.updated", {"settings": settings})
            self.send_json({"ok": True, "settings": settings})
            return

        if path.startswith("/api/admin/members/"):
            staff = self.require_staff(("admin",))
            if not staff:
                return
            code = normalize_rdh(path.split("/api/admin/members/", 1)[1])
            new_status = str(body.get("status", "")).strip()
            if new_status not in ("active", "paused"):
                self.send_error_json("Status must be 'active' or 'paused'.", 400, "invalid_status")
                return
            with DB_LOCK:
                conn = get_conn()
                try:
                    row = conn.execute("SELECT * FROM members WHERE rdh_code = ?", (code,)).fetchone()
                    if not row:
                        self.send_error_json("Member not found.", 404, "not_found")
                        return
                    conn.execute("UPDATE members SET status = ? WHERE id = ?", (new_status, row["id"]))
                    conn.commit()
                    updated = conn.execute("SELECT * FROM members WHERE id = ?", (row["id"],)).fetchone()
                    bundle = fetch_member_bundle(conn, updated)
                    kpis = fetch_kpis(conn)
                finally:
                    conn.close()
            HUB.broadcast("member.updated", {"rdh_code": code, "status": new_status, "kpis": kpis})
            self.send_json({"ok": True, "member": bundle, "kpis": kpis})
            return

        self.send_error_json("Endpoint not found", 404, "not_found")


def main() -> None:
    init_db()
    server = ThreadingHTTPServer((HOST, PORT), RDHHandler)
    print(f"Raja's Dosa House server running at http://{HOST}:{PORT}")
    print(f"SQLite database: {DB_PATH}")
    print("Default Cashier login: username='cashier' password from RDH_CASHIER_PASSWORD (default: cashier2023)")
    print("Default Admin login:   username='admin'   password from RDH_ADMIN_PASSWORD (default: rajaadmin2023)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down...")
        server.server_close()


if __name__ == "__main__":
    main()
