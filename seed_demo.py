#!/usr/bin/env python3
"""Optional demo data seeder for previewing Smart Card, Cashier & Admin analytics.
NOT executed automatically — server.py always boots with a clean database free of
fabricated statistics. Run manually only when you want sample records for testing:

    python3 seed_demo.py
"""

from datetime import datetime, timedelta, timezone
import random

from server import get_conn, init_db, round_money


def seed() -> None:
    init_db()
    conn = get_conn()
    try:
        existing = conn.execute("SELECT COUNT(*) AS c FROM members").fetchone()["c"]
        if existing > 0:
            print(f"Database already has {existing} member(s). Skipping demo seed to preserve real data.")
            return

        sample_members = [
            ("RDH-1001", "Ananya Reddy", "9848011223", "qr"),
            ("RDH-1002", "Karthik Naidu", "9849022334", "web"),
            ("RDH-1003", "Lakshmi Narayana", "9701033445", "qr"),
            ("RDH-1004", "Priya Sharma", "9989044556", "web"),
            ("RDH-1005", "Venkat Rao", "9866055667", "qr"),
            ("RDH-1006", "Divya Krishnan", "9000066778", "web"),
        ]
        now = datetime.now(timezone.utc)
        for idx, (code, name, mobile, source) in enumerate(sample_members):
            created = (now - timedelta(days=24 - idx * 3)).isoformat(timespec="seconds")
            conn.execute(
                "INSERT INTO members (rdh_code, full_name, mobile, status, source, created_at) VALUES (?, ?, ?, 'active', ?, ?)",
                (code, name, mobile, source, created),
            )

        member_rows = conn.execute("SELECT id, rdh_code FROM members").fetchall()
        rng = random.Random(2023)
        bill_choices = [140, 180, 210, 260, 320, 390, 440, 520, 680]
        for day_offset in range(20, -1, -1):
            tx_count = rng.randint(1, 3)
            for _ in range(tx_count):
                m = rng.choice(member_rows)
                orig = float(rng.choice(bill_choices))
                disc = round_money(orig * 0.10)
                final = round_money(orig - disc)
                ts = (now - timedelta(days=day_offset, hours=rng.randint(1, 10))).isoformat(timespec="seconds")
                conn.execute(
                    """INSERT INTO transactions (
                        member_id, rdh_code, original_bill, discount_pct, discount_amount, final_bill,
                        cashier_id, cashier_name, note, created_at
                    ) VALUES (?, ?, ?, 10.0, ?, ?, NULL, 'Counter Cashier', 'Demo sample entry', ?)""",
                    (m["id"], m["rdh_code"], orig, disc, final, ts),
                )
        conn.commit()
        print("Seeded 6 sample Smart Card members and demo transactions for testing.")
    finally:
        conn.close()


if __name__ == "__main__":
    seed()
