"""
Seed data script for Smart Farm Management System
Run: python seed_data.py
"""

import asyncio
from datetime import datetime, date, timedelta
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
from bson import ObjectId

# MongoDB Atlas connection
MONGODB_URL = "mongodb+srv://smartfarm:smartfarm123@cluster0.4wsqjf2.mongodb.net/?appName=Cluster0"
DATABASE_NAME = "smart_farm"

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


async def seed_database():
    """Seed database with sample data"""
    client = AsyncIOMotorClient(MONGODB_URL)
    db = client[DATABASE_NAME]

    print("🌱 Bắt đầu tạo dữ liệu mẫu...")

    # Clear existing data
    await db.users.delete_many({})
    await db.zones.delete_many({})
    await db.crops.delete_many({})
    await db.crop_cycles.delete_many({})
    await db.tasks.delete_many({})
    await db.inventory.delete_many({})
    await db.harvests.delete_many({})
    print("🗑️ Đã xóa dữ liệu cũ")

    now = datetime.utcnow()

    # ============ USERS ============
    users_data = [
        {
            "email": "admin@farm.vn",
            "full_name": "Quản trị viên",
            "phone": "0901234567",
            "role": "admin",
            "hashed_password": pwd_context.hash("admin123"),
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        },
        {
            "email": "manager@farm.vn",
            "full_name": "Nguyễn Văn Quản Lý",
            "phone": "0901234568",
            "role": "manager",
            "hashed_password": pwd_context.hash("manager123"),
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        },
        {
            "email": "worker1@farm.vn",
            "full_name": "Trần Văn Công Nhân",
            "phone": "0901234569",
            "role": "worker",
            "hashed_password": pwd_context.hash("worker123"),
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        },
    ]

    user_result = await db.users.insert_many(users_data)
    user_ids = list(user_result.inserted_ids)
    print(f"👥 Đã tạo {len(user_ids)} người dùng")

    # ============ ZONES ============
    zones_data = [
        {
            "name": "Vườn A - Nhà kính 1",
            "area": 500,
            "soil_type": "Đất phù sa",
            "irrigation_system": "Tưới nhỏ giọt tự động",
            "notes": "Khu vực trồng dưa lưới chính",
            "created_at": now,
            "updated_at": now,
        },
        {
            "name": "Vườn B - Nhà kính 2",
            "area": 300,
            "soil_type": "Đất phù sa pha cát",
            "irrigation_system": "Tưới phun sương",
            "notes": "Khu vực trồng cà chua",
            "created_at": now,
            "updated_at": now,
        },
        {
            "name": "Vườn C - Ngoài trời",
            "area": 1000,
            "soil_type": "Đất thịt",
            "irrigation_system": "Tưới rãnh",
            "notes": "Khu vực trồng rau màu",
            "created_at": now,
            "updated_at": now,
        },
    ]

    zone_result = await db.zones.insert_many(zones_data)
    zone_ids = list(zone_result.inserted_ids)
    print(f"🌿 Đã tạo {len(zone_ids)} khu vực")

    # ============ CROPS ============
    crops_data = [
        {
            "name": "Dưa lưới",
            "variety": "Giống Taki",
            "growth_duration": 75,
            "description": "Dưa lưới Nhật Bản, quả ngọt thơm",
            "sop_tasks": [
                {
                    "day_offset": 0,
                    "title": "Gieo hạt",
                    "category": "other",
                    "description": "Gieo hạt vào khay ươm",
                },
                {
                    "day_offset": 7,
                    "title": "Tưới nước + Bón phân lần 1",
                    "category": "fertilizing",
                    "description": "NPK 20-20-15",
                },
                {
                    "day_offset": 15,
                    "title": "Chuyển cây ra luống",
                    "category": "other",
                    "description": "Trồng cây con ra vườn",
                },
                {
                    "day_offset": 20,
                    "title": "Bón phân lần 2",
                    "category": "fertilizing",
                    "description": "NPK + vi lượng",
                },
                {
                    "day_offset": 30,
                    "title": "Làm giàn",
                    "category": "maintenance",
                    "description": "Cắm cọc và căng dây",
                },
                {
                    "day_offset": 35,
                    "title": "Thụ phấn",
                    "category": "other",
                    "description": "Thụ phấn thủ công",
                },
                {
                    "day_offset": 45,
                    "title": "Bón phân lần 3",
                    "category": "fertilizing",
                    "description": "Phân Kali cao",
                },
                {
                    "day_offset": 50,
                    "title": "Phun phòng bệnh",
                    "category": "pesticide",
                    "description": "Phun thuốc phòng nấm",
                },
                {
                    "day_offset": 70,
                    "title": "Kiểm tra độ chín",
                    "category": "harvesting",
                    "description": "Đo độ Brix",
                },
                {
                    "day_offset": 75,
                    "title": "Thu hoạch",
                    "category": "harvesting",
                    "description": "Thu hoạch và đóng gói",
                },
            ],
            "created_at": now,
            "updated_at": now,
        },
        {
            "name": "Cà chua",
            "variety": "Beef",
            "growth_duration": 90,
            "description": "Cà chua size lớn, thịt dày",
            "sop_tasks": [
                {"day_offset": 0, "title": "Gieo hạt", "category": "other"},
                {
                    "day_offset": 10,
                    "title": "Bón phân lần 1",
                    "category": "fertilizing",
                },
                {"day_offset": 25, "title": "Chuyển cây ra luống", "category": "other"},
                {"day_offset": 35, "title": "Làm giàn", "category": "maintenance"},
                {
                    "day_offset": 45,
                    "title": "Bón phân lần 2",
                    "category": "fertilizing",
                },
                {"day_offset": 60, "title": "Tỉa lá già", "category": "maintenance"},
                {"day_offset": 75, "title": "Phun phòng bệnh", "category": "pesticide"},
                {
                    "day_offset": 90,
                    "title": "Thu hoạch đợt 1",
                    "category": "harvesting",
                },
            ],
            "created_at": now,
            "updated_at": now,
        },
        {
            "name": "Rau muống",
            "variety": "Rau muống nước",
            "growth_duration": 25,
            "description": "Rau ăn lá ngắn ngày",
            "sop_tasks": [
                {"day_offset": 0, "title": "Gieo hạt/Cắm hom", "category": "other"},
                {
                    "day_offset": 5,
                    "title": "Tưới nước + Bón phân",
                    "category": "fertilizing",
                },
                {"day_offset": 15, "title": "Tưới nước", "category": "watering"},
                {"day_offset": 25, "title": "Thu hoạch", "category": "harvesting"},
            ],
            "created_at": now,
            "updated_at": now,
        },
        {
            "name": "Xà lách",
            "variety": "Xà lách búp",
            "growth_duration": 45,
            "description": "Xà lách ăn salad",
            "sop_tasks": [
                {"day_offset": 0, "title": "Gieo hạt", "category": "other"},
                {"day_offset": 10, "title": "Bón phân", "category": "fertilizing"},
                {"day_offset": 20, "title": "Tưới nước", "category": "watering"},
                {"day_offset": 30, "title": "Phun phòng bệnh", "category": "pesticide"},
                {"day_offset": 45, "title": "Thu hoạch", "category": "harvesting"},
            ],
            "created_at": now,
            "updated_at": now,
        },
        {
            "name": "Dưa hấu",
            "variety": "Dưa hấu không hạt",
            "growth_duration": 70,
            "description": "Dưa hấu ruột đỏ, ngọt mát",
            "sop_tasks": [
                {"day_offset": 0, "title": "Gieo hạt", "category": "other"},
                {"day_offset": 7, "title": "Bón phân lót", "category": "fertilizing"},
                {"day_offset": 20, "title": "Chuyển cây ra ruộng", "category": "other"},
                {"day_offset": 35, "title": "Bón phân thúc", "category": "fertilizing"},
                {"day_offset": 40, "title": "Thụ phấn", "category": "other"},
                {"day_offset": 55, "title": "Phun phòng bệnh", "category": "pesticide"},
                {"day_offset": 70, "title": "Thu hoạch", "category": "harvesting"},
            ],
            "created_at": now,
            "updated_at": now,
        },
    ]

    crop_result = await db.crops.insert_many(crops_data)
    crop_ids = list(crop_result.inserted_ids)
    print(f"🌾 Đã tạo {len(crop_ids)} loại cây trồng")

    # ============ CROP CYCLES ============
    # Use datetime instead of date for MongoDB compatibility
    today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)

    cycles_data = [
        {
            "zone_id": str(zone_ids[0]),
            "crop_id": str(crop_ids[0]),  # Dưa lưới
            "name": "Vụ Dưa lưới - Tháng 1/2026",
            "start_date": today - timedelta(days=30),
            "expected_end_date": today + timedelta(days=45),
            "status": "active",
            "progress": 40,
            "notes": "Vụ đầu năm 2026",
            "created_at": now,
            "updated_at": now,
        },
        {
            "zone_id": str(zone_ids[1]),
            "crop_id": str(crop_ids[1]),  # Cà chua
            "name": "Vụ Cà chua - Đông 2025",
            "start_date": today - timedelta(days=60),
            "expected_end_date": today + timedelta(days=30),
            "status": "active",
            "progress": 65,
            "notes": "Vụ đông xuân",
            "created_at": now,
            "updated_at": now,
        },
    ]

    cycle_result = await db.crop_cycles.insert_many(cycles_data)
    cycle_ids = list(cycle_result.inserted_ids)
    print(f"📅 Đã tạo {len(cycle_ids)} mùa vụ")

    # ============ TASKS ============
    tasks_data = [
        # Tasks for Dưa lưới cycle
        {
            "cycle_id": str(cycle_ids[0]),
            "title": "Gieo hạt dưa lưới",
            "description": "Gieo hạt vào khay ươm 72 lỗ",
            "category": "other",
            "scheduled_date": today - timedelta(days=30),
            "assigned_to": str(user_ids[2]),
            "status": "completed",
            "completed_at": now - timedelta(days=30),
            "photos": [],
            "created_at": now,
            "updated_at": now,
        },
        {
            "cycle_id": str(cycle_ids[0]),
            "title": "Bón phân lần 1",
            "description": "NPK 20-20-15, 200g/cây",
            "category": "fertilizing",
            "scheduled_date": today - timedelta(days=23),
            "assigned_to": str(user_ids[2]),
            "status": "completed",
            "completed_at": now - timedelta(days=23),
            "photos": [],
            "created_at": now,
            "updated_at": now,
        },
        {
            "cycle_id": str(cycle_ids[0]),
            "title": "Chuyển cây ra luống",
            "description": "Trồng cây con cách nhau 60cm",
            "category": "other",
            "scheduled_date": today - timedelta(days=15),
            "assigned_to": str(user_ids[2]),
            "status": "completed",
            "completed_at": now - timedelta(days=14),
            "photos": [],
            "created_at": now,
            "updated_at": now,
        },
        {
            "cycle_id": str(cycle_ids[0]),
            "title": "Bón phân lần 2",
            "description": "NPK + vi lượng",
            "category": "fertilizing",
            "scheduled_date": today - timedelta(days=10),
            "status": "completed",
            "completed_at": now - timedelta(days=10),
            "photos": [],
            "created_at": now,
            "updated_at": now,
        },
        {
            "cycle_id": str(cycle_ids[0]),
            "title": "Làm giàn cho dưa",
            "description": "Cắm cọc và căng dây nylon",
            "category": "maintenance",
            "scheduled_date": today,
            "status": "pending",
            "photos": [],
            "created_at": now,
            "updated_at": now,
        },
        {
            "cycle_id": str(cycle_ids[0]),
            "title": "Thụ phấn dưa lưới",
            "description": "Thụ phấn thủ công vào sáng sớm",
            "category": "other",
            "scheduled_date": today + timedelta(days=5),
            "status": "pending",
            "photos": [],
            "created_at": now,
            "updated_at": now,
        },
        {
            "cycle_id": str(cycle_ids[0]),
            "title": "Kiểm tra sâu bệnh",
            "description": "Kiểm tra hàng ngày",
            "category": "pesticide",
            "scheduled_date": today - timedelta(days=2),
            "status": "overdue",
            "photos": [],
            "created_at": now,
            "updated_at": now,
        },
        # Tasks for Cà chua cycle
        {
            "cycle_id": str(cycle_ids[1]),
            "title": "Tỉa lá già cà chua",
            "description": "Bỏ lá vàng dưới gốc",
            "category": "maintenance",
            "scheduled_date": today + timedelta(days=2),
            "status": "pending",
            "photos": [],
            "created_at": now,
            "updated_at": now,
        },
    ]

    await db.tasks.insert_many(tasks_data)
    print(f"📋 Đã tạo {len(tasks_data)} công việc")

    # ============ INVENTORY ============
    inventory_data = [
        {
            "name": "Phân NPK 20-20-15",
            "inventory_type": "input",
            "unit": "kg",
            "description": "Phân bón tổng hợp",
            "min_stock": 50,
            "current_stock": 120,
            "transactions": [
                {
                    "type": "import",
                    "quantity": 200,
                    "unit_price": 15000,
                    "notes": "Nhập kho đầu vụ",
                    "date": now - timedelta(days=30),
                },
                {
                    "type": "export",
                    "quantity": 80,
                    "notes": "Bón phân vườn A, B",
                    "date": now - timedelta(days=10),
                },
            ],
            "created_at": now,
            "updated_at": now,
        },
        {
            "name": "Thuốc trừ sâu sinh học",
            "inventory_type": "input",
            "unit": "lít",
            "description": "Thuốc an toàn cho rau sạch",
            "min_stock": 10,
            "current_stock": 8,
            "transactions": [
                {
                    "type": "import",
                    "quantity": 20,
                    "unit_price": 150000,
                    "notes": "Nhập kho",
                    "date": now - timedelta(days=45),
                },
                {
                    "type": "export",
                    "quantity": 12,
                    "notes": "Phun phòng bệnh",
                    "date": now - timedelta(days=5),
                },
            ],
            "created_at": now,
            "updated_at": now,
        },
        {
            "name": "Phân bón lá vi lượng",
            "inventory_type": "input",
            "unit": "lít",
            "description": "Bo, Kẽm, Canxi",
            "min_stock": 5,
            "current_stock": 15,
            "transactions": [
                {
                    "type": "import",
                    "quantity": 20,
                    "unit_price": 80000,
                    "notes": "Nhập kho",
                    "date": now - timedelta(days=20),
                },
                {
                    "type": "export",
                    "quantity": 5,
                    "notes": "Phun bổ sung",
                    "date": now - timedelta(days=3),
                },
            ],
            "created_at": now,
            "updated_at": now,
        },
        {
            "name": "Hạt giống dưa lưới",
            "inventory_type": "input",
            "unit": "hạt",
            "description": "Giống Taki Nhật Bản",
            "min_stock": 100,
            "current_stock": 250,
            "transactions": [
                {
                    "type": "import",
                    "quantity": 500,
                    "unit_price": 5000,
                    "notes": "Nhập hạt giống",
                    "date": now - timedelta(days=60),
                }
            ],
            "created_at": now,
            "updated_at": now,
        },
        {
            "name": "Màng phủ nông nghiệp",
            "inventory_type": "input",
            "unit": "cuộn",
            "description": "Màng nilon 1.2m",
            "min_stock": 5,
            "current_stock": 3,
            "transactions": [
                {
                    "type": "import",
                    "quantity": 10,
                    "unit_price": 200000,
                    "notes": "Nhập kho",
                    "date": now - timedelta(days=90),
                },
                {
                    "type": "export",
                    "quantity": 7,
                    "notes": "Phủ luống",
                    "date": now - timedelta(days=40),
                },
            ],
            "created_at": now,
            "updated_at": now,
        },
    ]

    await db.inventory.insert_many(inventory_data)
    print(f"📦 Đã tạo {len(inventory_data)} vật tư")

    # ============ HARVESTS ============
    harvests_data = [
        {
            "cycle_id": str(cycle_ids[1]),
            "quantity": 150,
            "unit": "kg",
            "quality_grade": "A",
            "harvest_date": now - timedelta(days=5),
            "notes": "Thu hoạch đợt 1 cà chua",
            "created_at": now,
        }
    ]

    await db.harvests.insert_many(harvests_data)
    print(f"🍅 Đã tạo {len(harvests_data)} đợt thu hoạch")

    print("\n✅ Hoàn thành tạo dữ liệu mẫu!")
    print("\n📌 Thông tin đăng nhập:")
    print("   Admin:   admin@farm.vn / admin123")
    print("   Manager: manager@farm.vn / manager123")
    print("   Worker:  worker1@farm.vn / worker123")

    client.close()


if __name__ == "__main__":
    asyncio.run(seed_database())
