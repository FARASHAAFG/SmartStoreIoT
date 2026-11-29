"""
OPTIONAL: fills smartstore.db with fake customers and purchases so the reports have
something to show (useful for a demo before real sales exist).

    py seed_demo_data.py                 add ~60 days of fake sales
    py seed_demo_data.py --days 30       choose how many days
    py seed_demo_data.py --remove        delete exactly what this script added

It never changes product stock. The ids it creates are saved in demo_seed_ids.json,
so --remove only deletes demo rows. Back up smartstore.db first.
"""
import argparse
import json
import os
import random
import secrets
import sqlite3
from datetime import datetime, timedelta, timezone
from decimal import Decimal, ROUND_HALF_UP

from werkzeug.security import generate_password_hash

from database import DATABASE_PATH

MARKER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "demo_seed_ids.json")


def money(value):
    return Decimal(value).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def seed(days, customers):
    if os.path.exists(MARKER):
        raise SystemExit("Demo data already added. Run with --remove first.")

    connection = sqlite3.connect(DATABASE_PATH)
    connection.execute("PRAGMA foreign_keys = ON")
    products = connection.execute("SELECT product_id, price FROM products").fetchall()
    if not products:
        raise SystemExit("Add some products first (admin page), then run this again.")

    random.seed()
    password_hash = generate_password_hash(secrets.token_urlsafe(24))   # nobody can log in as a demo user
    tag = secrets.token_hex(3).upper()
    user_ids, transaction_ids = [], []
    first_day = {}   # user -> first day offset they start buying (so "new" customers appear over time)

    try:
        for i in range(customers):
            cursor = connection.execute(
                "INSERT INTO users (name, email, membership_number, points, role, password_hash) "
                "VALUES (?, ?, ?, 0, 0, ?)",
                (f"Demo Customer {i + 1}", f"demo{tag.lower()}{i}@example.invalid",
                 f"SS-DEMO{tag}{i:02d}", password_hash),
            )
            user_ids.append(cursor.lastrowid)
            first_day[cursor.lastrowid] = random.randint(0, days - 1)   # days ago

        now = datetime.now().astimezone()
        for ago in range(days - 1, -1, -1):
            day = now - timedelta(days=ago)
            if random.random() < 0.08:
                continue                                    # a quiet day
            busy = 8 if day.weekday() >= 4 else 5           # Fri-Sun busier
            for _ in range(random.randint(0, busy)):
                active = [u for u in user_ids if first_day[u] >= ago]
                user_id = random.choice(active) if active and random.random() < 0.7 else None
                lines = random.sample(products, k=min(len(products), random.randint(1, 4)))
                subtotal = Decimal(0)
                items = []
                for product_id, price in lines:
                    quantity = random.randint(1, 3)
                    subtotal += money(price) * quantity
                    items.append((product_id, quantity, float(money(price))))
                total = subtotal + money(subtotal * Decimal("0.05")) + money(subtotal * Decimal("0.09975"))
                when = day.replace(hour=random.randint(9, 20), minute=random.randint(0, 59), second=0)
                cursor = connection.execute(
                    'INSERT INTO "transaction" (user_id, date, total, points_earned) VALUES (?, ?, ?, ?)',
                    (user_id, when.astimezone(timezone.utc).isoformat(timespec="seconds"),
                     float(total), int(subtotal) if user_id else 0),
                )
                transaction_ids.append(cursor.lastrowid)
                connection.executemany(
                    "INSERT INTO purchase_items (product_id, transaction_id, quantity, price) VALUES (?, ?, ?, ?)",
                    [(p, cursor.lastrowid, q, pr) for p, q, pr in items],
                )
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()

    with open(MARKER, "w") as file:
        json.dump({"users": user_ids, "transactions": transaction_ids}, file)
    print(f"Added {len(user_ids)} demo customers and {len(transaction_ids)} purchases.")


def remove():
    if not os.path.exists(MARKER):
        raise SystemExit("Nothing to remove (demo_seed_ids.json not found).")
    with open(MARKER) as file:
        ids = json.load(file)

    connection = sqlite3.connect(DATABASE_PATH)
    connection.execute("PRAGMA foreign_keys = ON")
    try:
        for chunk_start in range(0, len(ids["transactions"]), 500):
            chunk = ids["transactions"][chunk_start:chunk_start + 500]
            marks = ",".join("?" * len(chunk))
            connection.execute(f"DELETE FROM purchase_items WHERE transaction_id IN ({marks})", chunk)
            connection.execute(f'DELETE FROM "transaction" WHERE transaction_id IN ({marks})', chunk)
        marks = ",".join("?" * len(ids["users"]))
        if ids["users"]:
            connection.execute(f"DELETE FROM users WHERE user_id IN ({marks})", ids["users"])
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()
    os.remove(MARKER)
    print("Demo data removed.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--days", type=int, default=60)
    parser.add_argument("--customers", type=int, default=25)
    parser.add_argument("--remove", action="store_true")
    args = parser.parse_args()
    remove() if args.remove else seed(max(args.days, 1), max(args.customers, 1))
