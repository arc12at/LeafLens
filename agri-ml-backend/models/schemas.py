from datetime import datetime


def timestamp_now():
    return datetime.utcnow()


def user_document(user_id, profile=None):
    profile = profile or {}
    return {
        "user_id": user_id,
        "name": profile.get("name", "LeafLens Farmer"),
        "email": profile.get("email", ""),
        "preferred_language": profile.get("preferred_language", "en"),
        "location": profile.get("location", "Pune"),
        "crops_monitored": profile.get("crops_monitored", []),
        "detection_history_refs": profile.get("detection_history_refs", []),
        "updated_at": timestamp_now(),
    }


def plant_document(user_id, crop_name, location="Pune"):
    return {
        "user_id": user_id,
        "crop_name": crop_name,
        "location": location,
        "status": "monitored",
        "updated_at": timestamp_now(),
    }


def alert_document(alert_type, message, severity, user_id="demo-user", source="LeafLens", metadata=None):
    return {
        "user_id": user_id,
        "type": alert_type,
        "message": message,
        "severity": severity,
        "source": source,
        "metadata": metadata or {},
        "acknowledged": False,
        "timestamp": timestamp_now(),
    }


def sensor_history_document(data, user_id="demo-user", source="Arduino"):
    return {
        "user_id": user_id,
        "source": source,
        "temperature": data.get("temperature"),
        "humidity": data.get("humidity"),
        "soil": data.get("soil"),
        "rain": data.get("rain"),
        "mq135": data.get("mq135"),
        "mq2": data.get("mq2"),
        "timestamp": timestamp_now(),
    }


def detection_history_document(payload):
    return {
        "user_id": payload.get("user_id", "demo-user"),
        "crop_name": payload.get("crop_name") or payload.get("crop") or "Unknown crop",
        "disease": payload.get("disease"),
        "confidence": payload.get("confidence"),
        "severity": payload.get("severity"),
        "timestamp": timestamp_now(),
        "location": payload.get("location", "Pune"),
        "original_image": payload.get("original_image", ""),
        "grayscale_image": payload.get("grayscale_image", ""),
        "segmented_image": payload.get("segmented_image", ""),
        "prediction_json": payload.get("prediction_json", {}),
        "dynamic_disease_analysis": payload.get("dynamic_disease_analysis", {}),
        "medicines": payload.get("medicines", []),
        "precautions": payload.get("precautions", []),
        "mitigation_plan": payload.get("mitigation_plan", []),
        "environmental_data": payload.get("environmental_data", {}),
        "processed_ai_results": payload.get("processed_ai_results", {}),
    }
