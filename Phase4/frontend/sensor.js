"use strict";

// The fridge app (Phase 2) runs on the same Pi, port 5000.
// Using the page's own address works with localhost, raspberrypi.local or any hotspot IP.
const BACKEND_URL = `${window.location.protocol}//${window.location.hostname}:5000`;
const REFRESH_EVERY_MS = 3000;
const THERMOMETER_MIN_C = -10;
const THERMOMETER_MAX_C = 40;
const fridges = [
    { id: "Frig1", nameKey: "sensor_fridge_one" },
    { id: "Frig2", nameKey: "sensor_fridge_two" },
];

let currentThresholds = {};
let fanIsOn = false;
let lastAlertSeen = "";
let isFirstRefresh = true;

async function callBackend(path, options) {
    const response = await fetch(BACKEND_URL + path, {
        headers: { "Content-Type": "application/json" },
        method: options.method,
        body: options.body,
        credentials: "include",
    });
    if (response.status === 401) {
        window.location.replace("login.html");
        throw new Error("Login required.");
    }
    if (response.status === 403) {
        window.location.replace("account.html");
        throw new Error("Administrator access required.");
    }
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.message || data.error || "Request failed.");
    }
    return data;
}

function formatSensorNumber(value, fractionDigits) {
    const locale = SmartStore.lang === "fr" ? "fr-CA" : "en-CA";
    return Number(value).toLocaleString(locale, {
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: fractionDigits,
    });
}

function getStatusFromBackend() {
    return callBackend("/status", { method: "GET" });
}

function sendNewThreshold(fridgeId, newThreshold) {
    return callBackend("/thresholds/" + fridgeId, {
        method: "PUT",
        body: JSON.stringify({ threshold: newThreshold }),
    });
}

function sendFanCommand(turnOn) {
    return callBackend("/fan", {
        method: "POST",
        body: JSON.stringify({ state: turnOn ? "ON" : "OFF" }),
    });
}

function createThermometerHtml() {
    return `
        <svg class="sensor-thermometer" viewBox="0 0 70 228" role="img"
             aria-label="Temperature gauge" data-i18n-aria-label="sensor_temperature_gauge">
            <path class="sensor-thermometer-tube" d="M22 176V18a8 8 0 0 1 16 0V176a24 24 0 1 1-16 0Z"/>
            <rect class="sensor-thermometer-liquid sensor-reading-normal"
                  x="25" y="170" width="10" height="0" rx="5"/>
            <circle class="sensor-thermometer-bulb sensor-reading-normal" cx="30" cy="198" r="16"/>
            <line class="sensor-thermometer-tick" x1="38" x2="52" y1="170" y2="170"/>
            <line class="sensor-thermometer-tick" x1="38" x2="46" y1="130" y2="130"/>
            <line class="sensor-thermometer-tick" x1="38" x2="52" y1="90" y2="90"/>
            <line class="sensor-thermometer-tick" x1="38" x2="46" y1="50" y2="50"/>
            <line class="sensor-thermometer-tick" x1="38" x2="52" y1="10" y2="10"/>
            <line class="sensor-thermometer-limit" x1="14" x2="60" y1="100" y2="100"/>
        </svg>`;
}

function createHumidityGaugeHtml() {
    return `
        <svg class="sensor-humidity-gauge" viewBox="0 0 200 120" role="img"
             aria-label="Humidity gauge" data-i18n-aria-label="sensor_humidity_gauge">
            <path class="sensor-humidity-track" d="M20 100A80 80 0 0 1 180 100" pathLength="100"/>
            <path class="sensor-humidity-arc" d="M20 100A80 80 0 0 1 180 100"
                  pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/>
            <text class="sensor-humidity-end" x="20" y="118" text-anchor="middle">0</text>
            <text class="sensor-humidity-end" x="180" y="118" text-anchor="middle">100</text>
            <text class="sensor-humidity-number" x="100" y="92" text-anchor="middle">–</text>
            <text class="sensor-humidity-unit" x="100" y="110" text-anchor="middle"
                  data-i18n="sensor_percent">percent</text>
        </svg>`;
}

function createFridgeCardHtml(fridge) {
    return `
        <section class="sensor-fridge-card" id="card-${fridge.id}">
            <header class="sensor-fridge-heading">
                <h2><span class="sensor-fridge-number" aria-hidden="true">${fridge.id === "Frig1" ? "01" : "02"}</span>
                    <span data-i18n="${fridge.nameKey}"></span>
                </h2>
                <span class="sensor-badge sensor-fridge-status sensor-status-waiting"
                      data-i18n="sensor_waiting">Waiting for data</span>
            </header>

            <div class="sensor-metrics-grid">
                <section class="sensor-metric-card">
                    <h3 data-i18n="sensor_temperature">Temperature</h3>
                    <div class="sensor-meter-layout">
                        ${createThermometerHtml()}
                        <p class="sensor-reading sensor-temperature-reading">–</p>
                    </div>
                </section>

                <section class="sensor-metric-card">
                    <h3 data-i18n="sensor_humidity">Humidity</h3>
                    ${createHumidityGaugeHtml()}
                </section>
            </div>

            <section class="sensor-threshold">
                <div>
                    <h3>
                        <span data-i18n="sensor_threshold_for">Temperature threshold</span>
                        <span class="sensor-threshold-fridge" data-i18n="${fridge.nameKey}"></span>
                    </h3>
                    <p class="sensor-threshold-value">–</p>
                </div>
                <form class="sensor-threshold-form hidden">
                    <label>
                        <span data-i18n="sensor_threshold_input">Set threshold (°C)</span>
                        <input class="sensor-threshold-input" type="number" step="0.5"
                               min="-30" max="60" required
                               data-i18n-aria-label="sensor_threshold_input">
                    </label>
                    <button class="sensor-button" type="submit" data-i18n="sensor_save">Save</button>
                    <button class="sensor-button sensor-button-secondary cancel-button" type="button"
                            data-i18n="sensor_cancel">Cancel</button>
                </form>
                <button class="sensor-button sensor-button-secondary sensor-edit-button" type="button"
                        data-i18n="sensor_edit">Edit threshold</button>
            </section>
        </section>`;
}

function showThresholdForm(card, fridgeId) {
    card.querySelector(".sensor-threshold-input").value = currentThresholds[fridgeId];
    card.querySelector(".sensor-threshold-form").classList.remove("hidden");
    card.querySelector(".sensor-edit-button").classList.add("hidden");
    card.querySelector(".sensor-threshold-input").focus();
}

function hideThresholdForm(card) {
    card.querySelector(".sensor-threshold-form").classList.add("hidden");
    card.querySelector(".sensor-edit-button").classList.remove("hidden");
}

async function saveThreshold(card, fridge) {
    const input = card.querySelector(".sensor-threshold-input");
    const newThreshold = Number(input.value);
    if (!Number.isFinite(newThreshold)) {
        SmartStore.notify("sensor_threshold_invalid", undefined, true);
        return;
    }

    try {
        await sendNewThreshold(fridge.id, newThreshold);
        currentThresholds[fridge.id] = newThreshold;
        hideThresholdForm(card);
        showThreshold(card, fridge.id, newThreshold);
        SmartStore.notify("sensor_threshold_saved", {
            fridge: SmartStore.t(fridge.nameKey),
            value: formatSensorNumber(newThreshold, 1),
        });
        refreshDashboard();
    } catch (error) {
        SmartStore.notify("sensor_threshold_save_error", undefined, true);
    }
}

async function toggleFan() {
    try {
        const result = await sendFanCommand(!fanIsOn);
        showFanState(result.fan === "ON");
    } catch (error) {
        SmartStore.notify("sensor_fan_error", undefined, true);
    }
}

function buildDashboard() {
    const container = document.querySelector("#fridges");
    container.innerHTML = fridges.map(createFridgeCardHtml).join("");

    for (const fridge of fridges) {
        const card = document.querySelector("#card-" + fridge.id);
        currentThresholds[fridge.id] = "";
        card.querySelector(".sensor-edit-button").addEventListener("click", () => {
            showThresholdForm(card, fridge.id);
        });
        card.querySelector(".cancel-button").addEventListener("click", () => {
            hideThresholdForm(card);
        });
        card.querySelector(".sensor-threshold-form").addEventListener("submit", event => {
            event.preventDefault();
            saveThreshold(card, fridge);
        });
    }

    document.querySelector("#fanBtn").addEventListener("click", toggleFan);
}

function temperatureToPercent(temperature) {
    const percent = (temperature - THERMOMETER_MIN_C) /
        (THERMOMETER_MAX_C - THERMOMETER_MIN_C);
    return Math.max(0, Math.min(1, percent));
}

function showThermometer(card, temperature, threshold, isTooWarm) {
    const liquidHeight = temperatureToPercent(temperature) * 160;
    const liquid = card.querySelector(".sensor-thermometer-liquid");
    const bulb = card.querySelector(".sensor-thermometer-bulb");
    let readingClass = "sensor-reading-normal";
    if (isTooWarm) {
        readingClass = "sensor-reading-warm";
    } else if (temperature < 0) {
        readingClass = "sensor-reading-cold";
    }

    liquid.setAttribute("y", 170 - liquidHeight);
    liquid.setAttribute("height", liquidHeight + 10);
    liquid.setAttribute("class", "sensor-thermometer-liquid " + readingClass);
    bulb.setAttribute("class", "sensor-thermometer-bulb " + readingClass);

    const thresholdLine = card.querySelector(".sensor-thermometer-limit");
    if (threshold !== null && threshold !== undefined) {
        const lineY = 170 - temperatureToPercent(threshold) * 160;
        thresholdLine.setAttribute("y1", lineY);
        thresholdLine.setAttribute("y2", lineY);
    }
    SmartStore.setText(card.querySelector(".sensor-temperature-reading"),
        "sensor_temperature_reading", { value: formatSensorNumber(temperature, 1) });
}

function showHumidity(card, humidity) {
    const percent = Math.max(0, Math.min(100, Number(humidity)));
    card.querySelector(".sensor-humidity-arc")
        .setAttribute("stroke-dashoffset", 100 - percent);
    card.querySelector(".sensor-humidity-number").textContent =
        formatSensorNumber(humidity, 2);
}

function showFridgeStatus(card, isTooWarm) {
    const badge = card.querySelector(".sensor-fridge-status");
    badge.classList.remove("sensor-status-waiting");
    badge.classList.toggle("sensor-status-warm", isTooWarm);
    badge.classList.toggle("sensor-status-normal", !isTooWarm);
    card.classList.toggle("sensor-fridge-alert", isTooWarm);
    SmartStore.setText(badge, isTooWarm ? "sensor_over_threshold" : "sensor_normal");
}

function showThreshold(card, fridgeId, threshold) {
    currentThresholds[fridgeId] = threshold;
    const formIsOpen = !card.querySelector(".sensor-threshold-form").classList.contains("hidden");
    if (!formIsOpen) {
        SmartStore.setText(card.querySelector(".sensor-threshold-value"),
            "sensor_threshold_value", { value: formatSensorNumber(threshold, 1) });
    }
}

function showFridge(fridge, reading, threshold) {
    const card = document.querySelector("#card-" + fridge.id);
    if (threshold !== null && threshold !== undefined) {
        showThreshold(card, fridge.id, threshold);
    }
    if (!reading || reading.temperature === null || reading.temperature === undefined) {
        const badge = card.querySelector(".sensor-fridge-status");
        badge.classList.remove("sensor-status-normal", "sensor-status-warm");
        badge.classList.add("sensor-status-waiting");
        card.classList.remove("sensor-fridge-alert");
        SmartStore.setText(badge, "sensor_waiting");
        return;
    }

    const isTooWarm = threshold !== null && threshold !== undefined &&
        reading.temperature > threshold;
    showThermometer(card, reading.temperature, threshold, isTooWarm);
    showHumidity(card, reading.humidity);
    showFridgeStatus(card, isTooWarm);
}

function showFanState(isOn) {
    fanIsOn = isOn;
    const badge = document.querySelector("#fanState");
    badge.classList.toggle("sensor-fan-on", isOn);
    badge.classList.toggle("sensor-fan-off", !isOn);
    SmartStore.setText(badge, isOn ? "sensor_fan_on" : "sensor_fan_off");
    SmartStore.setText(document.querySelector("#fanBtn"),
        isOn ? "sensor_fan_turn_off" : "sensor_fan_turn_on");
}

function showAlertIfNew(alert, status) {
    if (!alert) return;
    const alertId = alert.fridge + alert.time + alert.message;
    if (alertId === lastAlertSeen) return;
    lastAlertSeen = alertId;
    if (isFirstRefresh) return;

    const fridge = fridges.find(item => item.id === alert.fridge);
    if (!fridge) return;
    const temperature = status[alert.fridge].temperature;
    const threshold = status.thresholds[alert.fridge];
    const values = {
        fridge: SmartStore.t(fridge.nameKey),
        temperature: formatSensorNumber(temperature, 1),
        threshold: formatSensorNumber(threshold, 1),
        time: alert.time,
    };
    SmartStore.notify("sensor_alert_notification", values, true);
    if ("Notification" in window && Notification.permission === "granted") {
        new Notification(SmartStore.t("sensor_alert_title", values), {
            body: SmartStore.t("sensor_alert_body", values),
        });
    }
}

async function refreshDashboard() {
    const statusText = document.querySelector("#status");
    try {
        const status = await getStatusFromBackend();
        for (const fridge of fridges) {
            showFridge(fridge, status[fridge.id], status.thresholds[fridge.id]);
        }
        showFanState(status.fan === "ON");
        showAlertIfNew(status.alert, status);
        isFirstRefresh = false;
        statusText.classList.remove("sensor-connection-error");
        SmartStore.setText(statusText, "sensor_live", {
            time: new Date().toLocaleTimeString(
                SmartStore.lang === "fr" ? "fr-CA" : "en-CA"
            ),
        });
    } catch (error) {
        statusText.classList.add("sensor-connection-error");
        SmartStore.setText(statusText, "sensor_connection_error");
    }
}

buildDashboard();
document.addEventListener("smartstore:languagechange", refreshDashboard);
if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
}
refreshDashboard();
setInterval(refreshDashboard, REFRESH_EVERY_MS);


// ========== Phase 4: Minew MSP01 BLE sensor (store environment) ==========
// Data comes from the main app (same address as this page), which reads it from Pareto Anywhere.

const BLE_REFRESH_MS = 2000;
let lastBleMotionCount = null;   // detections counted so far today (null = first refresh)

function bleLightLevel(lux) {
    if (lux < 10) return "ble_light_dark";
    if (lux < 200) return "ble_light_dim";
    return "ble_light_bright";
}

function showBleStatus(status) {
    const badge = document.querySelector("#bleStatus");
    const keys = {
        online: "ble_status_online",
        simulated: "ble_status_simulated",
        offline: "ble_status_offline",
        not_found: "ble_status_not_found",
        pareto_unreachable: "ble_status_pareto",
    };
    badge.classList.toggle("sensor-status-normal", status === "online" || status === "simulated");
    badge.classList.toggle("sensor-status-warm", status !== "online" && status !== "simulated");
    badge.classList.remove("sensor-status-waiting");
    SmartStore.setText(badge, keys[status] || "ble_status_connecting");
}

function showBleReadings(data) {
    const set = (id, text) => SmartStore.setRaw(document.querySelector(id), text);

    set("#bleTemperature", data.temperature === null ? "–" : formatSensorNumber(data.temperature, 1) + " °C");
    set("#bleHumidity", data.humidity === null ? "–" : formatSensorNumber(data.humidity, 0) + " %");

    if (data.light === null) {
        set("#bleLight", "–");
        set("#bleLightLevel", "");
    } else {
        set("#bleLight", formatSensorNumber(data.light, 0) + " lux");
        SmartStore.setText(document.querySelector("#bleLightLevel"), bleLightLevel(data.light));
    }

    const motionCard = document.querySelector("#bleMotionCard");
    motionCard.classList.toggle("sensor-ble-motion-active", data.motion);
    SmartStore.setText(document.querySelector("#bleMotion"), data.motion ? "ble_motion_yes" : "ble_motion_no");

    const motionDetail = document.querySelector("#bleMotionDetail");
    if (data.last_motion) {
        SmartStore.setText(motionDetail, "ble_last_motion", {
            time: data.last_motion,
            count: data.motion_events_today,
        });
    } else {
        SmartStore.setText(motionDetail, "ble_no_motion_yet");
    }

    // Notification once per new detection (not every refresh while motion continues)
    if (lastBleMotionCount !== null && data.motion_events_today > lastBleMotionCount) {
        SmartStore.notify("ble_motion_notification", { time: data.last_motion });
    }
    lastBleMotionCount = data.motion_events_today;
}

function showBleFooter(data) {
    const footer = document.querySelector("#bleSeen");
    if (!footer) {
        return; // the footer line is optional (it can be removed from sensor.html)
    }

    if (data.status === "not_found") {
        SmartStore.setText(footer, "ble_help_not_found", { device: data.device });
    } else if (data.status === "pareto_unreachable") {
        SmartStore.setText(footer, "ble_help_pareto");
    } else if (data.seconds_since_seen !== null) {
        let text = SmartStore.t("ble_seen", { device: data.device, seconds: data.seconds_since_seen });
        if (data.battery !== null) {
            text += " · " + SmartStore.t("ble_battery", { battery: data.battery });
        }
        SmartStore.setRaw(footer, text);
    }
}

async function refreshBleSensor() {
    try {
        const response = await fetch("/api/ble/msp01", { credentials: "same-origin", cache: "no-store" });

        if (response.status === 401) {
            window.location.replace("login.html");
            return;
        }
        if (!response.ok) {
            throw new Error("BLE request failed");
        }

        const data = await response.json();
        showBleStatus(data.status);
        showBleReadings(data);
        showBleFooter(data);
    } catch (error) {
        showBleStatus("offline");
    }
}

document.addEventListener("smartstore:languagechange", refreshBleSensor);
refreshBleSensor();
setInterval(refreshBleSensor, BLE_REFRESH_MS);
