from database.mongodb import collection, object_id, serialize_document
from models.schemas import alert_document

fallback_alerts = []


def create_alert(alert_type, message, severity, user_id="demo-user", source="LeafLens", metadata=None):
    document = alert_document(alert_type, message, severity, user_id, source, metadata)
    alerts = collection("alerts")
    notifications = collection("notifications")

    if alerts is None:
        document["_id"] = f"fallback-alert-{len(fallback_alerts) + 1}"
        fallback_alerts.append(document)
        return serialize_document(document)

    result = alerts.insert_one(document)
    document["_id"] = result.inserted_id
    notifications.insert_one({
        **document,
        "alert_id": result.inserted_id,
        "read": False,
    })
    return serialize_document(document)


def list_alerts(query=None, limit=100):
    alerts = collection("alerts")
    if alerts is None:
        return [serialize_document(item) for item in reversed(fallback_alerts[-limit:])]

    cursor = alerts.find(query or {}).sort("timestamp", -1).limit(limit)
    return [serialize_document(item) for item in cursor]


def delete_alert(record_id):
    alerts = collection("alerts")
    oid = object_id(record_id)
    if alerts is None or oid is None:
        return False
    return alerts.delete_one({"_id": oid}).deleted_count == 1


def create_sensor_alerts(data, user_id="demo-user"):
    created = []
    if data.get("mq2", 0) > 500:
        created.append(create_alert("environment", "High gas level detected", "critical", user_id, "MQ2", data))
    if data.get("soil", 999) < 330:
        created.append(create_alert("environment", "Low soil moisture warning", "critical", user_id, "Soil Sensor", data))
    if data.get("mq135", 0) > 650:
        created.append(create_alert("environment", "Air quality critical", "critical", user_id, "MQ135", data))
    return created
