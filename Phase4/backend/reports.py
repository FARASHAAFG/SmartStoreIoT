"""
Report generation blueprint for SmartStore (administrators only).

Endpoints (all JSON, all admin only)
  GET /api/admin/reports/inventory
  PUT /api/admin/reports/thresholds        {"category": "...", "threshold": 5}
  GET /api/admin/reports/sales?start_date=&end_date=&category=
  GET /api/admin/reports/customers?start_date=&end_date=

Register it in app.py exactly like the other blueprints:
    from reports import init_reports
    init_reports(app, database_path=DATABASE_PATH)

Notes
  * Sale dates are stored in UTC. Reports group them by the server's LOCAL day
    (SQLite 'localtime'), so the Raspberry Pi's timezone must be correct
    (sudo timedatectl set-timezone America/Toronto).
  * Revenue per product = SUM(quantity * price) from purchase_items (before tax).
    "Total with tax" = SUM(transaction.total).
"""

import sqlite3
from datetime import date, datetime, timedelta
from functools import wraps

from flask import Blueprint, current_app, jsonify, request, session

reports = Blueprint("reports", __name__)

DEFAULT_KEY = "__default__"       # row in category_thresholds used by every category without its own value
DEFAULT_THRESHOLD = 5
MAX_RANGE_DAYS = 731
LOCAL_DAY = "date(t.date, 'localtime')"

_thresholds_ready = False


# ---------- helpers (same conventions as inventory.py: no dependency on other modules) ----------

def _ensure_thresholds_table(connection):
    global _thresholds_ready
    if _thresholds_ready:
        return
    connection.execute("""
        CREATE TABLE IF NOT EXISTS category_thresholds (
            category  TEXT PRIMARY KEY,
            threshold INTEGER NOT NULL CHECK (threshold >= 0)
        )
    """)
    connection.execute(
        "INSERT OR IGNORE INTO category_thresholds (category, threshold) VALUES (?, ?)",
        (DEFAULT_KEY, DEFAULT_THRESHOLD),
    )
    connection.commit()
    _thresholds_ready = True


def _db():
    connection = sqlite3.connect(current_app.config["SMARTSTORE_DB_PATH"])
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    _ensure_thresholds_table(connection)
    return connection


def _error(code, message, status=400, **extra):
    """code = stable key the frontend translates (EN/FR); message = English."""
    return jsonify({"error": message, "code": code, **extra}), status


def admin_only(function):
    @wraps(function)
    def wrapper(*args, **kwargs):
        if "user_id" not in session:
            return _error("login_required", "Please log in first.", 401)

        connection = _db()
        try:
            user = connection.execute(
                "SELECT role FROM users WHERE user_id = ?", (session["user_id"],)
            ).fetchone()
        finally:
            connection.close()

        if not user or user["role"] != 1:
            return _error("admin_required", "Administrator access required.", 403)
        return function(*args, **kwargs)
    return wrapper


def _reporting_period():
    """Validated inclusive YYYY-MM-DD filters from the request: ((start, end), None) or (None, error)."""
    dates = []
    for key in ("start_date", "end_date"):
        value = request.args.get(key, "").strip()
        if not value:
            dates.append(None)
            continue
        try:
            ok = datetime.strptime(value, "%Y-%m-%d").strftime("%Y-%m-%d") == value
        except ValueError:
            ok = False
        if not ok:
            return None, _error("invalid_date", "Dates must use YYYY-MM-DD format.")
        dates.append(value)
    return (dates[0], dates[1]), None


def init_reports(app, database_path=None):
    global _thresholds_ready
    if database_path:
        app.config["SMARTSTORE_DB_PATH"] = str(database_path)
    _thresholds_ready = False
    connection = sqlite3.connect(app.config["SMARTSTORE_DB_PATH"])
    try:
        _ensure_thresholds_table(connection)
    finally:
        connection.close()
    app.register_blueprint(reports)


def _period():
    """Validated (start, end) ISO dates. Missing dates default to the last 30 days."""
    period, error = _reporting_period()
    if error:
        return None, error
    start, end = period
    end = end or date.today().isoformat()
    start = start or (date.fromisoformat(end) - timedelta(days=29)).isoformat()
    if start > end:
        return None, _error("invalid_date_range", "The start date must be on or before the end date.")
    if (date.fromisoformat(end) - date.fromisoformat(start)).days >= MAX_RANGE_DAYS:
        return None, _error("range_too_large", "Choose a period of at most two years.")
    return (start, end), None


def _every_day(start, end):
    day, last = date.fromisoformat(start), date.fromisoformat(end)
    while day <= last:
        yield day.isoformat()
        day += timedelta(days=1)


def _stock_level(stock, threshold):
    if stock <= 0:
        return "out"
    if stock <= threshold:
        return "low"
    if stock <= threshold * 2:
        return "moderate"
    return "ok"


def _thresholds(connection):
    global _thresholds_ready
    try:
        rows = connection.execute("SELECT category, threshold FROM category_thresholds").fetchall()
    except sqlite3.OperationalError:
        _thresholds_ready = False
        _ensure_thresholds_table(connection)
        rows = connection.execute("SELECT category, threshold FROM category_thresholds").fetchall()
    values = {row["category"]: row["threshold"] for row in rows}
    return values.get(DEFAULT_KEY, DEFAULT_THRESHOLD), values


# ---------- 2.1 inventory ----------

@reports.get("/api/admin/reports/inventory")
@admin_only
def inventory_report():
    connection = _db()
    try:
        default, custom = _thresholds(connection)
        rows = connection.execute("""
            SELECT p.product_id, p.name, p.category, p.price, p.upc, p.stock,
                   (SELECT MAX(date_received) FROM receptions r
                     WHERE r.product_id = p.product_id) AS last_restocked
            FROM products p
            ORDER BY p.name COLLATE NOCASE
        """).fetchall()
    finally:
        connection.close()

    products, categories = [], {}
    counts = {"ok": 0, "moderate": 0, "low": 0, "out": 0}
    for row in rows:
        item = dict(row)
        category = item["category"] or ""
        item["threshold"] = custom.get(category, default)
        item["level"] = _stock_level(item["stock"], item["threshold"])
        counts[item["level"]] += 1
        products.append(item)
        entry = categories.setdefault(category, {
            "category": category, "threshold": item["threshold"],
            "custom": category in custom, "products": 0, "units": 0,
        })
        entry["products"] += 1
        entry["units"] += item["stock"]

    return jsonify({
        "products": products,
        "categories": sorted(categories.values(), key=lambda c: c["category"].lower()),
        "default_threshold": default,
        "summary": {
            "product_count": len(products),
            "units_in_stock": sum(p["stock"] for p in products),
            "stock_value": round(sum((p["stock"] or 0) * (p["price"] or 0) for p in products), 2),
            "levels": counts,
        },
    })


@reports.put("/api/admin/reports/thresholds")
@admin_only
def set_threshold():
    data = request.get_json(silent=True) or {}
    category, value = data.get("category"), data.get("threshold")

    if not isinstance(category, str) or not category.strip():
        return _error("invalid_category", "Category is required.")
    if isinstance(value, bool) or not isinstance(value, int) or not 0 <= value <= 100000:
        return _error("invalid_threshold", "Threshold must be a whole number from 0 to 100000.")

    connection = _db()
    try:
        if category != DEFAULT_KEY and not connection.execute(
                "SELECT 1 FROM products WHERE category = ?", (category,)).fetchone():
            return _error("category_not_found", "Unknown category.", 404)
        connection.execute(
            "INSERT INTO category_thresholds (category, threshold) VALUES (?, ?) "
            "ON CONFLICT(category) DO UPDATE SET threshold = excluded.threshold",
            (category, value),
        )
        connection.commit()
    finally:
        connection.close()
    return jsonify({"ok": True})


# ---------- 2.2 sales ----------

def _top_bottom(rows):
    sold = [r for r in rows if r["quantity"] > 0]
    if not sold:
        return {"quantity": 0, "products": []}, {"quantity": 0, "products": []}
    high = max(r["quantity"] for r in sold)
    low = min(r["quantity"] for r in sold)
    return (
        {"quantity": high, "products": [r["name"] for r in sold if r["quantity"] == high]},
        {"quantity": low, "products": [r["name"] for r in sold if r["quantity"] == low]},
    )


@reports.get("/api/admin/reports/sales")
@admin_only
def sales_report():
    period, error = _period()
    if error:
        return error
    start, end = period
    category = request.args.get("category", "").strip()

    connection = _db()
    try:
        categories = [r[0] for r in connection.execute(
            "SELECT DISTINCT category FROM products WHERE category IS NOT NULL "
            "ORDER BY category COLLATE NOCASE")]

        category_sql, category_args = ("AND p.category = ?", [category]) if category else ("", [])

        # sold quantity + revenue per product (products with no sale are listed with 0)
        product_rows = connection.execute(f"""
            SELECT p.product_id, p.name, p.category,
                   COALESCE(s.quantity, 0) AS quantity,
                   COALESCE(s.revenue, 0)  AS revenue
            FROM products p
            LEFT JOIN (
                SELECT pi.product_id, SUM(pi.quantity) AS quantity,
                       SUM(pi.quantity * pi.price) AS revenue
                FROM purchase_items pi
                JOIN "transaction" t ON t.transaction_id = pi.transaction_id
                WHERE {LOCAL_DAY} BETWEEN ? AND ?
                GROUP BY pi.product_id
            ) s ON s.product_id = p.product_id
            WHERE 1 = 1 {category_sql}
            ORDER BY quantity DESC, p.name COLLATE NOCASE
        """, [start, end] + category_args).fetchall()

        daily_rows = connection.execute(f"""
            SELECT {LOCAL_DAY} AS day,
                   SUM(pi.quantity * pi.price)       AS revenue,
                   SUM(pi.quantity)                  AS items,
                   COUNT(DISTINCT t.transaction_id)  AS orders
            FROM purchase_items pi
            JOIN "transaction" t ON t.transaction_id = pi.transaction_id
            JOIN products p ON p.product_id = pi.product_id
            WHERE {LOCAL_DAY} BETWEEN ? AND ? {category_sql}
            GROUP BY day
        """, [start, end] + category_args).fetchall()

        total_with_tax = None
        if not category:   # the transaction total cannot be split by category
            total_with_tax = connection.execute(
                f'SELECT COALESCE(SUM(total), 0) FROM "transaction" t WHERE {LOCAL_DAY} BETWEEN ? AND ?',
                (start, end)).fetchone()[0]
    finally:
        connection.close()

    products = [{**dict(r), "revenue": round(r["revenue"], 2)} for r in product_rows]
    by_day = {r["day"]: r for r in daily_rows}
    daily = []
    for day in _every_day(start, end):
        row = by_day.get(day)
        daily.append({
            "date": day,
            "revenue": round(row["revenue"], 2) if row else 0,
            "items": row["items"] if row else 0,
            "orders": row["orders"] if row else 0,
        })

    most, least = _top_bottom(products)
    orders = sum(d["orders"] for d in daily)
    revenue = round(sum(d["revenue"] for d in daily), 2)
    return jsonify({
        "start_date": start, "end_date": end, "category": category or None,
        "categories": categories,
        "summary": {
            "revenue": revenue,
            "total_with_tax": None if total_with_tax is None else round(total_with_tax, 2),
            "items_sold": sum(d["items"] for d in daily),
            "orders": orders,
            "average_order": round(revenue / orders, 2) if orders else 0,
        },
        "most_sold": most, "least_sold": least,
        "products": products, "daily": daily,
    })


# ---------- 2.3 customer activity ----------

@reports.get("/api/admin/reports/customers")
@admin_only
def customer_report():
    period, error = _period()
    if error:
        return error
    start, end = period

    connection = _db()
    try:
        rows = connection.execute(f"""
            SELECT t.user_id, {LOCAL_DAY} AS day
            FROM "transaction" t
            WHERE {LOCAL_DAY} BETWEEN ? AND ?
        """, (start, end)).fetchall()

        # A customer is "new" on the day of their very first purchase ever.
        first_purchase = {r[0]: r[1] for r in connection.execute(f"""
            SELECT t.user_id, MIN({LOCAL_DAY}) FROM "transaction" t
            WHERE t.user_id IS NOT NULL GROUP BY t.user_id
        """)}
    finally:
        connection.close()

    per_day = {day: {"users": set(), "guests": 0} for day in _every_day(start, end)}
    for row in rows:
        if row["user_id"] is None:
            per_day[row["day"]]["guests"] += 1          # a guest checkout counts as one customer
        else:
            per_day[row["day"]]["users"].add(row["user_id"])

    daily, period_users = [], set()
    for day, entry in per_day.items():
        new = sum(1 for u in entry["users"] if first_purchase[u] == day)
        returning = len(entry["users"]) - new
        period_users |= entry["users"]
        daily.append({
            "date": day, "new": new, "returning": returning, "guests": entry["guests"],
            "total": new + returning + entry["guests"],
        })

    new_total = sum(1 for u in period_users if first_purchase[u] >= start)
    guests = sum(d["guests"] for d in daily)
    active = [d for d in daily if d["total"] > 0]

    def days_with(count):
        return [d["date"] for d in active if d["total"] == count]

    busiest = max((d["total"] for d in active), default=0)
    quietest = min((d["total"] for d in active), default=0)
    return jsonify({
        "start_date": start, "end_date": end,
        "summary": {
            "total": len(period_users) + guests,
            "registered": len(period_users),
            "new": new_total,
            "returning": len(period_users) - new_total,
            "guests": guests,
            "days_without_customers": len(daily) - len(active),
        },
        "busiest_day": {"customers": busiest, "dates": days_with(busiest) if active else []},
        "quietest_day": {"customers": quietest, "dates": days_with(quietest) if active else []},
        "daily": daily,
    })