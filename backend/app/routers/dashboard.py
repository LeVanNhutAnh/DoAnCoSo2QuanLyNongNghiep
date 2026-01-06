from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime, date, timedelta
from typing import Optional
import httpx

from ..database import (
    get_cycles_collection,
    get_tasks_collection,
    get_inventory_collection,
    get_zones_collection,
)
from ..config import settings
from ..utils.security import get_current_user

router = APIRouter()


@router.get("/stats")
async def get_dashboard_stats(current_user=Depends(get_current_user)):
    """Lấy thống kê tổng quan"""
    zones = get_zones_collection()
    cycles = get_cycles_collection()
    tasks = get_tasks_collection()
    inventory = get_inventory_collection()

    today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)

    # Count zones
    total_zones = await zones.count_documents({})

    # Count active cycles
    active_cycles = await cycles.count_documents({"status": "active"})

    # Count tasks
    total_tasks = await tasks.count_documents({})
    completed_tasks = await tasks.count_documents({"status": "completed"})
    pending_tasks = await tasks.count_documents({"status": "pending"})
    overdue_tasks = await tasks.count_documents(
        {
            "status": {"$in": ["pending", "in_progress"]},
            "scheduled_date": {"$lt": today},
        }
    )

    # Today's tasks
    today_tasks = await tasks.count_documents({"scheduled_date": today})

    # Low stock items
    low_stock_count = await inventory.count_documents(
        {
            "min_stock": {"$exists": True, "$ne": None},
            "$expr": {"$lte": ["$current_stock", "$min_stock"]},
        }
    )

    return {
        "total_zones": total_zones,
        "active_cycles": active_cycles,
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "pending_tasks": pending_tasks,
        "overdue_tasks": overdue_tasks,
        "today_tasks": today_tasks,
        "low_stock_items": low_stock_count,
    }


@router.get("/alerts")
async def get_alerts(current_user=Depends(get_current_user)):
    """Lấy danh sách cảnh báo"""
    tasks = get_tasks_collection()
    inventory = get_inventory_collection()

    today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    alerts = []

    # Overdue tasks
    overdue_cursor = tasks.find(
        {
            "status": {"$in": ["pending", "in_progress"]},
            "scheduled_date": {"$lt": today},
        }
    ).limit(5)

    async for task in overdue_cursor:
        alerts.append(
            {
                "type": "overdue_task",
                "severity": "high",
                "message": f"Công việc '{task['title']}' đã quá hạn",
                "date": task["scheduled_date"],
                "link": f"/tasks/{str(task['_id'])}",
            }
        )

    # Low stock
    low_stock_cursor = inventory.find(
        {
            "min_stock": {"$exists": True, "$ne": None},
            "$expr": {"$lte": ["$current_stock", "$min_stock"]},
        }
    ).limit(5)

    async for item in low_stock_cursor:
        alerts.append(
            {
                "type": "low_stock",
                "severity": "medium",
                "message": f"Vật tư '{item['name']}' sắp hết (Còn: {item['current_stock']} {item['unit']})",
                "link": f"/inventory/{str(item['_id'])}",
            }
        )

    # Sort by severity
    severity_order = {"high": 0, "medium": 1, "low": 2}
    alerts.sort(key=lambda x: severity_order.get(x["severity"], 3))

    return alerts


@router.get("/cycles-progress")
async def get_cycles_progress(current_user=Depends(get_current_user)):
    """Lấy tiến độ các mùa vụ đang chạy"""
    cycles = get_cycles_collection()
    zones = get_zones_collection()

    cursor = cycles.find({"status": "active"}).limit(10)
    result = []

    async for cycle in cursor:
        zone_name = None
        if cycle.get("zone_id"):
            try:
                from bson import ObjectId

                zone = await zones.find_one({"_id": ObjectId(cycle["zone_id"])})
                zone_name = zone["name"] if zone else None
            except:
                pass

        result.append(
            {
                "id": str(cycle["_id"]),
                "name": cycle["name"],
                "zone_name": zone_name,
                "progress": cycle.get("progress", 0),
                "start_date": cycle["start_date"],
                "expected_end_date": cycle.get("expected_end_date"),
            }
        )

    return result


@router.get("/weather")
async def get_weather(
    lat: float = 10.762622,  # Default: Ho Chi Minh City
    lon: float = 106.660172,
    current_user=Depends(get_current_user),
):
    """Lấy thông tin thời tiết"""
    if not settings.WEATHER_API_KEY:
        return {"available": False, "message": "API key chưa được cấu hình"}

    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                settings.WEATHER_API_URL,
                params={
                    "lat": lat,
                    "lon": lon,
                    "appid": settings.WEATHER_API_KEY,
                    "units": "metric",
                    "lang": "vi",
                },
                timeout=10.0,
            )

            if response.status_code == 200:
                data = response.json()
                return {
                    "available": True,
                    "location": data.get("name"),
                    "temperature": data["main"]["temp"],
                    "feels_like": data["main"]["feels_like"],
                    "humidity": data["main"]["humidity"],
                    "description": data["weather"][0]["description"],
                    "icon": data["weather"][0]["icon"],
                    "wind_speed": data["wind"]["speed"],
                }
            else:
                return {
                    "available": False,
                    "message": "Không thể lấy dữ liệu thời tiết",
                }
    except Exception as e:
        return {"available": False, "message": str(e)}


@router.get("/upcoming-tasks")
async def get_upcoming_tasks(days: int = 7, current_user=Depends(get_current_user)):
    """Lấy công việc sắp tới"""
    tasks = get_tasks_collection()
    cycles = get_cycles_collection()

    today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    end_date = today + timedelta(days=days)

    cursor = (
        tasks.find(
            {
                "scheduled_date": {"$gte": today, "$lte": end_date},
                "status": {"$ne": "completed"},
            }
        )
        .sort("scheduled_date", 1)
        .limit(10)
    )

    result = []
    async for task in cursor:
        cycle_name = None
        if task.get("cycle_id"):
            try:
                from bson import ObjectId

                cycle = await cycles.find_one({"_id": ObjectId(task["cycle_id"])})
                cycle_name = cycle["name"] if cycle else None
            except:
                pass

        result.append(
            {
                "id": str(task["_id"]),
                "title": task["title"],
                "scheduled_date": task["scheduled_date"],
                "category": task.get("category", "other"),
                "cycle_name": cycle_name,
                "status": task.get("status", "pending"),
            }
        )

    return result
