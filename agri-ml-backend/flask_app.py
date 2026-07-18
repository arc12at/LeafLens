"""
LeafLens Flask backend with MongoDB Atlas as the primary persistence layer.

Collections:
- users
- detection_history
- alerts
- plants
- sensor_history
- notifications
"""

import io
import json
import os
import threading
import time

from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_socketio import SocketIO
from PIL import Image

from database.mongodb import connect_mongodb
from services.alert_service import create_alert, delete_alert, list_alerts
from services.detection_service import delete_history, get_history, list_history, save_detection
from services.image_processing import (
    bytes_to_data_url,
    create_grayscale_image,
    create_segmented_image,
    image_to_data_url,
)
from services.plant_disease_model import model_status, predict_plant_disease
from services.sensor_service import list_sensor_history, save_sensor_data

try:
    import serial
except ImportError:
    serial = None

load_dotenv()

app = Flask(__name__)
app.config["SECRET_KEY"] = os.getenv("SECRET_KEY", "leaflens-dev")
DEFAULT_CORS_ORIGINS = "http://localhost:3000,http://localhost:3001,http://127.0.0.1:3000,http://127.0.0.1:3001"
cors_origins = os.getenv("CORS_ORIGINS", DEFAULT_CORS_ORIGINS).split(",")
CORS(app, origins=cors_origins)
socketio = SocketIO(app, cors_allowed_origins=cors_origins, async_mode="threading")

SERIAL_PORT = os.getenv("ARDUINO_PORT", "/dev/tty.usbmodem1101")
SERIAL_BAUD = int(os.getenv("ARDUINO_BAUD", "9600"))

SENSOR_KEYS = ["temperature", "humidity", "mq135", "mq2", "rain", "soil"]
latest_sensor_data = None


def normalize_sensor_payload(payload):
    normalized = {}
    for key in SENSOR_KEYS:
        if key not in payload:
            raise ValueError(f"Missing sensor key: {key}")
        normalized[key] = float(payload[key])
    normalized["temperature"] = round(normalized["temperature"], 1)
    normalized["humidity"] = round(normalized["humidity"], 1)
    normalized["mq135"] = int(normalized["mq135"])
    normalized["mq2"] = int(normalized["mq2"])
    normalized["rain"] = int(normalized["rain"])
    normalized["soil"] = int(normalized["soil"])
    return normalized


def parse_sensor_line(line):
    line = line.strip()
    if not line:
        return None

    try:
        return normalize_sensor_payload(json.loads(line))
    except json.JSONDecodeError:
        parts = [part.strip() for part in line.split(",")]
        if len(parts) != 6:
            return None
        keys = ["temperature", "humidity", "mq135", "mq2", "rain", "soil"]
        try:
            return normalize_sensor_payload(dict(zip(keys, parts)))
        except ValueError:
            return None
    except ValueError:
        return None


def emit_notification(alert):
    socketio.emit("notification", alert)


def persist_sensor_update(data, user_id="demo-user", source="Arduino"):
    saved_sensor, alerts = save_sensor_data(data, user_id=user_id, source=source)
    socketio.emit("sensor_update", data)
    for alert in alerts:
        emit_notification(alert)
    return saved_sensor


def serial_worker():
    global latest_sensor_data

    if serial is None:
        print("PySerial not installed. Serial sensor feed is unavailable.")
        return

    while True:
        try:
            with serial.Serial(SERIAL_PORT, SERIAL_BAUD, timeout=2) as arduino:
                print(f"Reading Arduino serial feed on {SERIAL_PORT} at {SERIAL_BAUD}")
                while True:
                    raw = arduino.readline().decode("utf-8", errors="ignore")
                    data = parse_sensor_line(raw)
                    if data:
                        latest_sensor_data = data
                        persist_sensor_update(data)
        except Exception as exc:
            print(f"Serial read unavailable: {exc}")
            time.sleep(5)


def analyze_leaf_pixels(image):
    image = image.convert("RGB").resize((180, 180))
    pixels = list(image.getdata())
    green = 0
    diseased = 0

    for r, g, b in pixels:
        brightness = (r + g + b) / 3
        if brightness < 35 or brightness > 245:
            continue
        if g > 55 and g >= b * 0.85:
            green += 1
            brown = r > 85 and g > 40 and b < 95 and r > b * 1.5
            yellow = r > 125 and g > 105 and b < 105
            dark = brightness < 78 and r > b
            if brown or yellow or dark:
                diseased += 1

    infection = round((diseased / max(green, 1)) * 100, 1)
    if infection < 5:
        return "Healthy", "None", 91, infection
    if infection < 22:
        return "Septoria Leaf Spot", "Low", 84, infection
    if infection < 42:
        return "Early Blight", "Moderate", 96, infection
    return "Late Blight", "Critical", 94, infection


def build_prediction(image_file, request_form):
    image_bytes = image_file.read()
    image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    model_prediction = predict_plant_disease(image)
    disease, severity, confidence, infection = analyze_leaf_pixels(image)
    crop_name = request_form.get("crop_name", "Tomato")
    location = request_form.get("location", "Pune")
    user_id = request_form.get("user_id", "demo-user")

    grayscale = create_grayscale_image(image)
    segmented = create_segmented_image(image)

    response = {
        "user_id": user_id,
        "crop": crop_name,
        "crop_name": crop_name,
        "disease": disease,
        "confidence": confidence,
        "severity": severity,
        "location": location,
        "symptoms": ["Brown leaf spots", "Yellowing", "Reduced leaf vigor"],
        "cause": "Fungal or bacterial pressure supported by humidity, leaf wetness, and infected residue.",
        "spread_risk": "High" if severity in ["Critical", "Moderate"] else "Low",
        "medicines": ["Copper Fungicide", "Mancozeb"],
        "organic_treatments": ["Neem oil spray", "Remove infected leaves", "Improve canopy airflow"],
        "chemical_treatments": ["Mancozeb weekly", "Chlorothalonil as per label dosage"],
        "precautions": ["Avoid overwatering", "Sanitize pruning tools", "Do not compost infected leaves"],
        "irrigation": ["Water at soil level", "Irrigate early morning only"],
        "fertilizer": ["Use balanced NPK", "Avoid excessive nitrogen"],
        "mitigation_plan": [
            "Remove visibly infected leaves from the lower canopy.",
            "Apply recommended fungicide using label-safe dosage.",
            "Improve airflow by pruning dense plant sections.",
            "Monitor the plot daily for new lesions.",
            "Rotate crops and clear residue before the next cycle.",
        ],
    }

    if model_prediction:
        response.update({
            **model_prediction,
            "user_id": user_id,
            "location": location,
        })
        crop_name = response.get("crop_name", crop_name)
        disease = response.get("disease", disease)
        severity = response.get("severity", severity)
        confidence = response.get("confidence", confidence)

    sensor_snapshot = latest_sensor_data or {}
    environmental_data = {key: sensor_snapshot.get(key) for key in SENSOR_KEYS}

    original_mime = image_file.mimetype or "image/png"
    detection_payload = {
        **response,
        "confidence": confidence,
        "original_image": bytes_to_data_url(image_bytes, original_mime),
        "grayscale_image": image_to_data_url(grayscale),
        "segmented_image": image_to_data_url(segmented),
        "prediction_json": response,
        "dynamic_disease_analysis": {
            "infection_percentage": infection,
            "spread_risk": response["spread_risk"],
            "model_notes": "PlantVillage CNN inference." if model_prediction else "Pixel analysis fallback. Add plant_disease_model_1_latest.pt to enable CNN inference.",
        },
        "processed_ai_results": {
            "model": response.get("model", "LeafLens Pixel Analyzer"),
            "confidence": confidence,
            "infection_percentage": infection,
            "model_status": model_status(),
        },
        "environmental_data": environmental_data,
    }
    saved_detection = save_detection(detection_payload)
    response["history_id"] = saved_detection.get("_id")
    response["environmental_data"] = environmental_data
    response["grayscale_image"] = detection_payload["grayscale_image"]
    response["segmented_image"] = detection_payload["segmented_image"]
    return response


@app.get("/health")
def health():
    return jsonify({"status": "ok", "service": "LeafLens Flask API", "plant_model": model_status()})


@app.get("/api/sensors")
def get_sensors():
    if latest_sensor_data is None:
        return jsonify({"error": "Serial sensor data unavailable"}), 503
    return jsonify(latest_sensor_data)


@app.post("/api/detect-disease")
def detect_disease():
    if "file" not in request.files:
        return jsonify({"error": "Image file is required"}), 400

    prediction = build_prediction(request.files["file"], request.form)
    socketio.emit("notification", {"type": "disease", "message": "New AI prediction completed", "severity": "success"})
    if str(prediction.get("severity", "")).lower() in ["high", "critical", "severe"]:
        socketio.emit("notification", {"type": "disease", "message": "Disease severity critical", "severity": "critical"})
    return jsonify(prediction)


@app.get("/api/history")
def api_history():
    return jsonify({
        "history": list_history(
            user_id=request.args.get("user_id"),
            search=request.args.get("search"),
            limit=int(request.args.get("limit", 100)),
        )
    })


@app.get("/api/history/<record_id>")
def api_history_detail(record_id):
    record = get_history(record_id)
    if not record:
        return jsonify({"error": "History record not found"}), 404
    return jsonify(record)


@app.post("/api/save-detection")
def api_save_detection():
    saved = save_detection(request.get_json(force=True))
    return jsonify(saved), 201


@app.delete("/api/history/<record_id>")
def api_delete_history(record_id):
    if not delete_history(record_id):
        return jsonify({"error": "History record not found"}), 404
    return jsonify({"deleted": True})


@app.get("/api/alerts")
def api_alerts():
    return jsonify({"alerts": list_alerts(limit=int(request.args.get("limit", 100)))})


@app.post("/api/create-alert")
def api_create_alert():
    payload = request.get_json(force=True)
    saved = create_alert(
        payload.get("type", "general"),
        payload.get("message", "LeafLens alert"),
        payload.get("severity", "medium"),
        payload.get("user_id", "demo-user"),
        payload.get("source", "LeafLens"),
        payload.get("metadata", {}),
    )
    socketio.emit("notification", saved)
    return jsonify(saved), 201


@app.delete("/api/alerts/<record_id>")
def api_delete_alert(record_id):
    if not delete_alert(record_id):
        return jsonify({"error": "Alert not found"}), 404
    return jsonify({"deleted": True})


@app.get("/api/sensor-history")
def api_sensor_history():
    return jsonify({
        "sensor_history": list_sensor_history(
            user_id=request.args.get("user_id"),
            limit=int(request.args.get("limit", 200)),
        )
    })


@app.post("/api/save-sensor-data")
def api_save_sensor_data():
    payload = request.get_json(force=True)
    saved, alerts = save_sensor_data(
        payload,
        user_id=payload.get("user_id", "demo-user"),
        source=payload.get("source", "API"),
    )
    for alert in alerts:
        socketio.emit("notification", alert)
    return jsonify({"sensor_data": saved, "alerts": alerts}), 201


if __name__ == "__main__":
    connect_mongodb()
    threading.Thread(target=serial_worker, daemon=True).start()
    socketio.run(app, host="0.0.0.0", port=8000, debug=True, use_reloader=False, allow_unsafe_werkzeug=True)
