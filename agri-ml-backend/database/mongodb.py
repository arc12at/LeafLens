import os
from datetime import datetime

from bson import ObjectId
from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.errors import PyMongoError

MONGO_URI = os.getenv("MONGO_URI") or os.getenv("MONGODB_URI")
MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "leaflens")

COLLECTIONS = {
    "users": "users",
    "detection_history": "detection_history",
    "alerts": "alerts",
    "plants": "plants",
    "sensor_history": "sensor_history",
    "notifications": "notifications",
}

client = None
db = None


def connect_mongodb():
    global client, db

    if db is not None:
        return db

    if not MONGO_URI:
        print("MONGO_URI is not set. MongoDB Atlas persistence is disabled until configured.")
        return None

    try:
        client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=3000)
        client.admin.command("ping")
        db = client[MONGO_DB_NAME]
        ensure_collections()
        ensure_indexes()
        print(f"Connected to MongoDB database: {MONGO_DB_NAME}")
        return db
    except PyMongoError as exc:
        print(f"MongoDB connection failed: {exc}")
        return None


def ensure_collections():
    database = db
    if database is None:
        return

    existing = set(database.list_collection_names())
    for collection in COLLECTIONS.values():
        if collection not in existing:
            database.create_collection(collection)


def ensure_indexes():
    database = db
    if database is None:
        return

    database.users.create_index("user_id", unique=True)
    database.detection_history.create_index([("timestamp", DESCENDING)])
    database.detection_history.create_index([("user_id", ASCENDING), ("timestamp", DESCENDING)])
    database.alerts.create_index([("timestamp", DESCENDING)])
    database.sensor_history.create_index([("timestamp", DESCENDING)])
    database.notifications.create_index([("timestamp", DESCENDING)])
    database.plants.create_index([("user_id", ASCENDING), ("crop_name", ASCENDING)])


def collection(name):
    database = connect_mongodb()
    if database is None:
        return None
    return database[COLLECTIONS[name]]


def serialize_document(document):
    if document is None:
        return None

    serialized = {}
    for key, value in document.items():
        if isinstance(value, ObjectId):
            serialized[key] = str(value)
        elif isinstance(value, datetime):
            serialized[key] = value.isoformat()
        elif isinstance(value, list):
            serialized[key] = [serialize_document(item) if isinstance(item, dict) else item for item in value]
        elif isinstance(value, dict):
            serialized[key] = serialize_document(value)
        else:
            serialized[key] = value
    return serialized


def object_id(record_id):
    if not ObjectId.is_valid(record_id):
        return None
    return ObjectId(record_id)
