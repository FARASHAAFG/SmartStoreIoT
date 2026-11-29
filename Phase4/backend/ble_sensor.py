"""
Minew MSP01 BLE sensor (Phase 4): store temperature, humidity, light and motion.

How the data gets here:
    MSP01 --Bluetooth--> Pi's radio --barnowl-hci--> Pareto Anywhere (port 3001)
          --> this module (asks Pareto Anywhere every 2 s) --> GET /api/ble/msp01 --> sensor.html

The MSP01 sends its readings in separate packets (temperature/humidity, light, motion),
so each value is remembered as it arrives instead of only keeping the last packet.

Settings you might change (or set as environment variables before running app.py):
    MSP01_ID      ID under the QR code on the sensor, lowercase, no colons
    PARETO_URL    where Pareto Anywhere runs (same Pi = http://localhost:3001)
    BLE_SIMULATE  set to 1 to show fake readings (testing at home without the sensor)
"""

import json
import os
import random
import sqlite3
import threading
import time
import urllib.error
import urllib.request
from datetime import datetime

from flask import Blueprint, jsonify, session

from database import DATABASE_PATH

PARETO_URL = os.environ.get("PARETO_URL", "http://localhost:3001")
DEVICE_ID = os.environ.get("MSP01_ID", "c30000455da6")   # "C3:00:00:45:5D:A6" on the sensor
SIMULATE = os.environ.get("BLE_SIMULATE") == "1"

ID_TYPES = (3, 2)            # 3 = random address (ours starts with C3), 2 = public. Both are tried.
POLL_SECONDS = 2
MOTION_HOLD_SECONDS = 10     # "Motion detected" stays on screen this long after the last detection
OFFLINE_AFTER_SECONDS = 60   # no packet for this long -> sensor shown as offline

ble_sensor = Blueprint("ble_sensor", __name__)

lock = threading.Lock()
state = {
    "temperature": None,
    "humidity": None,
    "light": None,
    "battery": None,
    "last_seen": None,          # time of the newest packet (seconds since 1970)
    "last_motion": None,        # time of the last motion detection
    "motion_events_today": 0,
    "motion_day": None,         # the day the counter belongs to (resets at midnight)
    "device": None,             # e.g. "c30000455da6/3" once found
    "error": None,              # "pareto_unreachable" / "not_found" / None
}

found_id_type = None            # remembers whether the sensor answers as /3 or /2
last_dynamb_time = None         # avoids counting the same motion packet twice
motion_was_on = False


# ---------------- Reading from Pareto Anywhere ----------------

def get_json(path):
    with urllib.request.urlopen(PARETO_URL + path, timeout=3) as response:
        return json.load(response)


def find_device():
    """Returns (device key, device data) from Pareto Anywhere, or (None, None) if not heard."""
    global found_id_type

    id_types = (found_id_type,) + ID_TYPES if found_id_type else ID_TYPES

    for id_type in id_types:
        # /context is the documented API; /devices gives the same data
        for path in (f"/context/device/{DEVICE_ID}/{id_type}", f"/devices/{DEVICE_ID}/{id_type}"):
            try:
                data = get_json(path)
            except urllib.error.HTTPError as error:
                if error.code == 404:
                    continue   # not heard under this type: try the next one
                raise

            for key, device in (data.get("devices") or {}).items():
                if key.lower().startswith(DEVICE_ID):
                    found_id_type = id_type
                    return key, device

    return None, None


def save_dynamb(key, dynamb):
    """Keeps every reading the packet contains (a packet only has some of them)."""
    global last_dynamb_time, motion_was_on

    now = time.time()
    packet_time = dynamb.get("timestamp", now * 1000) / 1000
    is_new_packet = packet_time != last_dynamb_time
    last_dynamb_time = packet_time

    with lock:
        state["device"] = key
        state["error"] = None
        state["last_seen"] = packet_time

        if "temperature" in dynamb:
            state["temperature"] = dynamb["temperature"]
        if "relativeHumidity" in dynamb:
            state["humidity"] = dynamb["relativeHumidity"]
        if "illuminance" in dynamb:
            state["light"] = dynamb["illuminance"]
        if "batteryPercentage" in dynamb:
            state["battery"] = dynamb["batteryPercentage"]

        # isMotionDetected is a list, e.g. [ true ]
        if "isMotionDetected" in dynamb and is_new_packet:
            motion = any(dynamb["isMotionDetected"])

            if motion:
                state["last_motion"] = packet_time

                # Count a new detection only when motion starts (not every packet during it)
                if not motion_was_on:
                    reset_counter_if_new_day()
                    state["motion_events_today"] += 1

            motion_was_on = motion


def reset_counter_if_new_day():
    today = datetime.now().strftime("%Y-%m-%d")
    if state["motion_day"] != today:
        state["motion_day"] = today
        state["motion_events_today"] = 0


def poll_once():
    try:
        key, device = find_device()
    except (urllib.error.URLError, OSError, ValueError):
        with lock:
            state["error"] = "pareto_unreachable"
        return

    if device is None:
        with lock:
            state["error"] = "not_found"
        return

    dynamb = device.get("dynamb")
    if isinstance(dynamb, dict):
        save_dynamb(key, dynamb)
    else:
        # Heard, but no sensor readings yet (e.g. only its INFO packet)
        with lock:
            state["device"] = key
            state["error"] = None


def simulate_once():
    """Fake readings for testing the dashboard without the sensor (BLE_SIMULATE=1)."""
    motion = random.random() < 0.15
    save_dynamb(f"{DEVICE_ID}/3", {
        "timestamp": time.time() * 1000,
        "temperature": round(21 + random.uniform(-0.5, 0.5), 1),
        "relativeHumidity": round(40 + random.uniform(-2, 2)),
        "illuminance": round(320 + random.uniform(-30, 30)),
        "isMotionDetected": [motion],
        "batteryPercentage": 87,
    })


def poll_loop():
    while True:
        simulate_once() if SIMULATE else poll_once()
        time.sleep(POLL_SECONDS)


def start():
    """Start asking Pareto Anywhere for new readings in the background."""
    mode = "SIMULATED readings" if SIMULATE else f"{PARETO_URL}, sensor {DEVICE_ID}"
    print(f"BLE sensor: {mode}")
    threading.Thread(target=poll_loop, daemon=True).start()


# ---------------- Route for the dashboard ----------------

def is_admin():
    user_id = session.get("user_id")
    if user_id is None:
        return None

    connection = sqlite3.connect(DATABASE_PATH)
    try:
        row = connection.execute("SELECT role FROM users WHERE user_id = ?", (user_id,)).fetchone()
    finally:
        connection.close()

    return bool(row and row[0] == 1)


@ble_sensor.get("/api/ble/msp01")
def get_msp01():
    admin = is_admin()
    if admin is None:
        return jsonify({"message": "Login required."}), 401
    if not admin:
        return jsonify({"message": "Administrator access required."}), 403

    now = time.time()

    with lock:
        reset_counter_if_new_day()
        data = dict(state)

    seconds_since_seen = None if data["last_seen"] is None else round(now - data["last_seen"])

    if SIMULATE:
        status = "simulated"
    elif data["error"]:
        status = data["error"]                    # pareto_unreachable / not_found
    elif seconds_since_seen is None or seconds_since_seen > OFFLINE_AFTER_SECONDS:
        status = "offline"
    else:
        status = "online"

    last_motion = data["last_motion"]

    return jsonify({
        "status": status,
        "device": data["device"] or DEVICE_ID,
        "temperature": data["temperature"],
        "humidity": data["humidity"],
        "light": data["light"],
        "battery": data["battery"],
        "motion": last_motion is not None and now - last_motion <= MOTION_HOLD_SECONDS,
        "last_motion": None if last_motion is None
                       else datetime.fromtimestamp(last_motion).strftime("%H:%M:%S"),
        "motion_events_today": data["motion_events_today"],
        "seconds_since_seen": seconds_since_seen,
    })


def init_ble_sensor(app):
    """Register on the existing Flask app (same pattern as init_inventory)."""
    app.register_blueprint(ble_sensor)
