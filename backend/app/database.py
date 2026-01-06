from motor.motor_asyncio import AsyncIOMotorClient
from typing import Optional
from .config import settings

client: Optional[AsyncIOMotorClient] = None
db = None


async def connect_to_mongo():
    """Connect to MongoDB"""
    global client, db
    client = AsyncIOMotorClient(settings.MONGODB_URL)
    db = client[settings.DATABASE_NAME]
    print(f"✅ Connected to MongoDB: {settings.DATABASE_NAME}")


async def close_mongo_connection():
    """Close MongoDB connection"""
    global client
    if client:
        client.close()
        print("❌ Closed MongoDB connection")


def get_database():
    """Get database instance"""
    return db


# Collection helpers
def get_users_collection():
    return db["users"]


def get_zones_collection():
    return db["zones"]


def get_crops_collection():
    return db["crops"]


def get_cycles_collection():
    return db["crop_cycles"]


def get_tasks_collection():
    return db["tasks"]


def get_inventory_collection():
    return db["inventory"]


def get_harvests_collection():
    return db["harvests"]
