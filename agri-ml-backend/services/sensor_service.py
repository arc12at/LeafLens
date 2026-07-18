from database.mongodb import collection, serialize_document
from models.schemas import sensor_history_document
from services.alert_service import create_sensor_alerts

fallback_sensor_history = []


def save_sensor_data(data, user_id="demo-user", source="Arduino"):
    document = sensor_history_document(data, user_id, source)
    sensors = collection("sensor_history")

    if sensors is None:
        document["_id"] = f"fallback-sensor-{len(fallback_sensor_history) + 1}"
        fallback_sensor_history.append(document)
    else:
        result = sensors.insert_one(document)
        document["_id"] = result.inserted_id

    alerts = create_sensor_alerts(document, user_id)
    return serialize_document(document), alerts


def list_sensor_history(user_id=None, limit=200):
    sensors = collection("sensor_history")
    query = {"user_id": user_id} if user_id else {}
    if sensors is None:
        items = fallback_sensor_history[-limit:]
        return [serialize_document(item) for item in reversed(items)]
    return [serialize_document(item) for item in sensors.find(query).sort("timestamp", -1).limit(limit)]
