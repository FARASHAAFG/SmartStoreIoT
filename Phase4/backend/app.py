
from flask import Flask, request, jsonify, session
from flask_cors import CORS
from getpass import getpass
from functools import wraps
import os
import paho.mqtt.client as mqtt
import sqlite3
import threading
import time
import json

import database
import email_alert
import hardware as h

app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY")
if not app.config["SECRET_KEY"]:
    raise RuntimeError(
        "Set SECRET_KEY to the same value used by SelfCheckout so sensor requests "
        "can validate the administrator session."
    )

# The store pages (SelfCheckout app, port 5001) call this app from the browser.
# By default any address on port 5001 is accepted (localhost, raspberrypi.local, hotspot IP),
# so nothing has to change when the Pi's IP changes. Set SMARTSTORE_PORTAL_ORIGIN to lock it down.
portal_origin = os.environ.get("SMARTSTORE_PORTAL_ORIGIN")
CORS(
    app,
    origins=[portal_origin.rstrip("/")] if portal_origin else [r"^https?://[^/]+:5001$"],
    supports_credentials=True,
)

readings = {
    "Frig1": {"temperature": None, "humidity": None},
    "Frig2": {"temperature": None, "humidity": None},
}

alert_sent = {"Frig1": False, "Frig2": False}

waiting_for_reply = {}

last_alert = None


def admin_required(function):
    @wraps(function)
    def wrapper(*args, **kwargs):
        user_id = session.get("user_id")
        if user_id is None:
            return jsonify({"error": "Login required."}), 401

        connection = sqlite3.connect(database.DATABASE_PATH)
        try:
            user = connection.execute(
                "SELECT role FROM users WHERE user_id = ?", (user_id,)
            ).fetchone()
        finally:
            connection.close()

        if not user:
            return jsonify({"error": "Login required."}), 401
        if user[0] != 1:
            return jsonify({"error": "Administrator access required."}), 403
        return function(*args, **kwargs)

    return wrapper


# MQTT
def on_connect(client, userdata, flags, reason_code, properties=None):
    print("Connected to MQTT broker")
    client.subscribe("Frig1")
    client.subscribe("Frig2")


def on_message(client, userdata, msg):
    global last_alert

    try:
        fridge = msg.topic
        data = json.loads(msg.payload.decode())

        if fridge not in readings:
            return

        temperature = data["temperature"]
        humidity = data["humidity"]

        if not isinstance(temperature, (int, float)) or not isinstance(humidity, (int, float)):
            print("Invalid sensor reading:", data)
            return

        readings[fridge] = data
        threshold = database.get_threshold(fridge)

        if temperature > threshold and not alert_sent[fridge]:
            last_alert = {
                "fridge": fridge,
                "message": f"WARNING: {fridge} is at {temperature} C (threshold {threshold} C)",
                "time": time.strftime("%H:%M:%S"),
            }

            alert_sent[fridge] = True

            if email_alert.password:
                try:
                    waiting_for_reply[fridge] = list(email_alert.get_replies(fridge))
                    email_alert.send_alert(fridge, temperature)
                    last_alert["message"] += " - Email sent"
                except Exception as error:
                    waiting_for_reply.pop(fridge, None)
                    print("Email alert failed:", error)

        elif temperature < threshold - 1:
            alert_sent[fridge] = False

    except Exception as error:
        print("MQTT processing error:", error)


# Email replies
def check_replies():
    while True:
        time.sleep(10)

        if not email_alert.password:
            continue

        for fridge in list(waiting_for_reply):
            try:
                replies = email_alert.get_replies(fridge)
            except Exception as error:
                print("Email reply check failed:", error)
                continue

            new_replies = [
                i for i in replies
                if i not in waiting_for_reply[fridge]
            ]

            if new_replies:
                answer = replies[new_replies[-1]]
                del waiting_for_reply[fridge]

                if answer.upper().startswith("YES"):
                    print(f"{fridge}: user replied YES")
                    h.fan_on()
                else:
                    print(f"{fridge}: user replied '{answer}', no action")


# Routes for the dashboard
@app.route("/status", methods=["GET"])
@admin_required
def get_status():
    return jsonify({
        "Frig1": readings["Frig1"],
        "Frig2": readings["Frig2"],
        "thresholds": {
            "Frig1": database.get_threshold("Frig1"),
            "Frig2": database.get_threshold("Frig2"),
        },
        "fan": "ON" if h.fan_is_on else "OFF",
        "alert": last_alert,
    })


@app.route("/thresholds/<fridge>", methods=["PUT"])
@admin_required
def update_threshold(fridge):
    data = request.get_json(silent=True) or {}
    threshold = data.get("threshold")

    if fridge not in readings:
        return jsonify({
            "success": False,
            "message": "Unknown fridge."
        }), 404

    if (
        not isinstance(threshold, (int, float))
        or isinstance(threshold, bool)
    ):
        return jsonify({
            "success": False,
            "message": "Threshold must be a number."
        }), 400

    database.set_threshold(fridge, threshold)

    return jsonify({
        "success": True,
        "message": f"{fridge} threshold set to {threshold} °C."
    })


@app.route("/fan", methods=["POST"])
@admin_required
def set_fan():
    data = request.get_json(silent=True) or {}

    if data.get("state") == "ON":
        h.fan_on()
    else:
        h.fan_off()

    return jsonify({
        "success": True,
        "fan": "ON" if h.fan_is_on else "OFF"
    })


if __name__ == "__main__":
    database.create_database()

    # Ask for Gmail password when starting
    email_alert.password = getpass("Gmail app password: ")

    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
    client.on_connect = on_connect
    client.on_message = on_message

    # Mosquitto runs on this Raspberry Pi
    client.connect("localhost", 1883)
    client.loop_start()

    threading.Thread(
        target=check_replies,
        daemon=True
    ).start()

    try:
        app.run(
            host="0.0.0.0",
            debug=False,
            use_reloader=False
        )
    finally:
        client.loop_stop()
        client.disconnect()
        h.fan_off()
