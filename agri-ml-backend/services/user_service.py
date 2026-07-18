from database.mongodb import collection, serialize_document
from models.schemas import plant_document, user_document


def upsert_user(user_id, profile=None):
    users = collection("users")
    document = user_document(user_id, profile)
    if users is None:
        return serialize_document(document)
    users.update_one({"user_id": user_id}, {"$set": document, "$setOnInsert": {"created_at": document["updated_at"]}}, upsert=True)
    return serialize_document(users.find_one({"user_id": user_id}))


def upsert_plant(user_id, crop_name, location="Pune"):
    plants = collection("plants")
    document = plant_document(user_id, crop_name, location)
    if plants is None:
        return serialize_document(document)
    plants.update_one(
        {"user_id": user_id, "crop_name": crop_name},
        {"$set": document, "$setOnInsert": {"created_at": document["updated_at"]}},
        upsert=True,
    )
    return serialize_document(plants.find_one({"user_id": user_id, "crop_name": crop_name}))


def add_detection_reference(user_id, detection_id):
    users = collection("users")
    if users is None:
        return
    users.update_one({"user_id": user_id}, {"$addToSet": {"detection_history_refs": detection_id}})
