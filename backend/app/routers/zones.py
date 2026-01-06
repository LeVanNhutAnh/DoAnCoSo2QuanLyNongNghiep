from fastapi import APIRouter, HTTPException, status, Depends
from typing import List
from datetime import datetime
from bson import ObjectId

from ..database import get_zones_collection
from ..schemas.zone import ZoneCreate, ZoneUpdate, ZoneResponse
from ..utils.security import get_current_user, get_current_admin

router = APIRouter()


def zone_helper(zone) -> dict:
    """Convert MongoDB document to response format"""
    return {
        "id": str(zone["_id"]),
        "name": zone["name"],
        "area": zone.get("area"),
        "soil_type": zone.get("soil_type"),
        "irrigation_system": zone.get("irrigation_system"),
        "notes": zone.get("notes"),
        "created_at": zone["created_at"],
        "updated_at": zone["updated_at"],
    }


@router.get("/", response_model=List[ZoneResponse])
async def get_zones(current_user=Depends(get_current_user)):
    """Lấy danh sách khu vực"""
    zones = get_zones_collection()
    cursor = zones.find().sort("name", 1)
    result = []
    async for zone in cursor:
        result.append(zone_helper(zone))
    return result


@router.get("/{zone_id}", response_model=ZoneResponse)
async def get_zone(zone_id: str, current_user=Depends(get_current_user)):
    """Lấy thông tin khu vực"""
    zones = get_zones_collection()

    try:
        zone = await zones.find_one({"_id": ObjectId(zone_id)})
    except:
        raise HTTPException(status_code=400, detail="ID không hợp lệ")

    if not zone:
        raise HTTPException(status_code=404, detail="Không tìm thấy khu vực")

    return zone_helper(zone)


@router.post("/", response_model=ZoneResponse)
async def create_zone(zone_data: ZoneCreate, current_user=Depends(get_current_admin)):
    """Tạo khu vực mới"""
    zones = get_zones_collection()

    now = datetime.utcnow()
    zone_dict = {**zone_data.model_dump(), "created_at": now, "updated_at": now}

    result = await zones.insert_one(zone_dict)
    zone_dict["_id"] = result.inserted_id

    return zone_helper(zone_dict)


@router.put("/{zone_id}", response_model=ZoneResponse)
async def update_zone(
    zone_id: str, zone_data: ZoneUpdate, current_user=Depends(get_current_admin)
):
    """Cập nhật khu vực"""
    zones = get_zones_collection()

    try:
        oid = ObjectId(zone_id)
    except:
        raise HTTPException(status_code=400, detail="ID không hợp lệ")

    update_data = {k: v for k, v in zone_data.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.utcnow()

    result = await zones.find_one_and_update(
        {"_id": oid}, {"$set": update_data}, return_document=True
    )

    if not result:
        raise HTTPException(status_code=404, detail="Không tìm thấy khu vực")

    return zone_helper(result)


@router.delete("/{zone_id}")
async def delete_zone(zone_id: str, current_user=Depends(get_current_admin)):
    """Xóa khu vực"""
    zones = get_zones_collection()

    try:
        result = await zones.delete_one({"_id": ObjectId(zone_id)})
    except:
        raise HTTPException(status_code=400, detail="ID không hợp lệ")

    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Không tìm thấy khu vực")

    return {"message": "Đã xóa khu vực thành công"}
