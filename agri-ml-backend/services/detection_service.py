from database.mongodb import collection, object_id, serialize_document
from models.schemas import detection_history_document
from services.alert_service import create_alert
from services.user_service import add_detection_reference, upsert_plant, upsert_user

fallback_detection_history = []


def save_detection(payload):
    user_id = payload.get("user_id", "demo-user")
    crop_name = payload.get("crop_name") or payload.get("crop") or "Unknown crop"
    document = detection_history_document(payload)
    detections = collection("detection_history")

    upsert_user(user_id, {
        "preferred_language": payload.get("preferred_language", "en"),
        "location": payload.get("location", "Pune"),
        "crops_monitored": [crop_name],
    })
    upsert_plant(user_id, crop_name, payload.get("location", "Pune"))

    if detections is None:
        document["_id"] = f"fallback-detection-{len(fallback_detection_history) + 1}"
        fallback_detection_history.append(document)
        saved = document
    else:
        result = detections.insert_one(document)
        add_detection_reference(user_id, result.inserted_id)
        saved = detections.find_one({"_id": result.inserted_id})

    severity = str(document.get("severity", "")).lower()
    if severity in ["high", "critical", "severe"]:
        create_alert(
            "disease",
            f"Disease severity critical: {document.get('disease')}",
            "critical",
            user_id,
            "AI Disease Model",
            {"detection_id": str(saved["_id"]), "crop_name": crop_name},
        )

    return serialize_document(saved)


def list_history(user_id=None, search=None, limit=100):
    query = {}
    if user_id:
        query["user_id"] = user_id
    if search:
        query["$or"] = [
            {"crop_name": {"$regex": search, "$options": "i"}},
            {"disease": {"$regex": search, "$options": "i"}},
            {"severity": {"$regex": search, "$options": "i"}},
            {"location": {"$regex": search, "$options": "i"}},
        ]

    detections = collection("detection_history")
    if detections is None:
        items = fallback_detection_history
        if search:
            needle = search.lower()
            items = [
                item for item in items
                if needle in str(item.get("crop_name", "")).lower()
                or needle in str(item.get("disease", "")).lower()
                or needle in str(item.get("severity", "")).lower()
                or needle in str(item.get("location", "")).lower()
            ]
        return [serialize_document(item) for item in reversed(items[-limit:])]

    cursor = detections.find(query).sort("timestamp", -1).limit(limit)
    return [serialize_document(item) for item in cursor]


def get_history(record_id):
    detections = collection("detection_history")
    oid = object_id(record_id)
    if detections is None:
        return next((serialize_document(item) for item in fallback_detection_history if str(item.get("_id")) == record_id), None)
    if oid is None:
        return None
    return serialize_document(detections.find_one({"_id": oid}))


def delete_history(record_id):
    detections = collection("detection_history")
    oid = object_id(record_id)
    if detections is None:
        before = len(fallback_detection_history)
        fallback_detection_history[:] = [item for item in fallback_detection_history if str(item.get("_id")) != record_id]
        return len(fallback_detection_history) < before
    if oid is None:
        return False
    return detections.delete_one({"_id": oid}).deleted_count == 1
