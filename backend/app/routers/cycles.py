from fastapi import APIRouter, HTTPException, status, Depends
from typing import List, Optional
from datetime import datetime, timedelta
from bson import ObjectId

from ..database import (
    get_cycles_collection,
    get_zones_collection,
    get_crops_collection,
    get_tasks_collection,
)
from ..schemas.cycle import CycleCreate, CycleUpdate, CycleResponse, CycleStatus
from ..utils.security import get_current_user, get_current_admin

router = APIRouter()


async def cycle_helper(cycle) -> dict:
    """Convert MongoDB document to response format with zone/crop names"""
    zones = get_zones_collection()
    crops = get_crops_collection()

    zone_name = None
    crop_name = None

    if cycle.get("zone_id"):
        try:
            zone = await zones.find_one({"_id": ObjectId(cycle["zone_id"])})
            zone_name = zone["name"] if zone else None
        except:
            pass

    if cycle.get("crop_id"):
        try:
            crop = await crops.find_one({"_id": ObjectId(cycle["crop_id"])})
            crop_name = crop["name"] if crop else None
        except:
            pass

    return {
        "id": str(cycle["_id"]),
        "zone_id": cycle["zone_id"],
        "crop_id": cycle["crop_id"],
        "name": cycle["name"],
        "start_date": cycle["start_date"],
        "expected_end_date": cycle.get("expected_end_date"),
        "status": cycle.get("status", CycleStatus.PLANNING.value),
        "progress": cycle.get("progress", 0),
        "notes": cycle.get("notes"),
        "zone_name": zone_name,
        "crop_name": crop_name,
        "created_at": cycle["created_at"],
        "updated_at": cycle["updated_at"],
    }


@router.get("/", response_model=List[CycleResponse])
async def get_cycles(
    status: Optional[CycleStatus] = None, current_user=Depends(get_current_user)
):
    """Lấy danh sách mùa vụ"""
    cycles = get_cycles_collection()

    query = {}
    if status:
        query["status"] = status.value

    cursor = cycles.find(query).sort("created_at", -1)
    result = []
    async for cycle in cursor:
        result.append(await cycle_helper(cycle))
    return result


@router.get("/{cycle_id}", response_model=CycleResponse)
async def get_cycle(cycle_id: str, current_user=Depends(get_current_user)):
    """Lấy thông tin mùa vụ"""
    cycles = get_cycles_collection()

    try:
        cycle = await cycles.find_one({"_id": ObjectId(cycle_id)})
    except:
        raise HTTPException(status_code=400, detail="ID không hợp lệ")

    if not cycle:
        raise HTTPException(status_code=404, detail="Không tìm thấy mùa vụ")

    return await cycle_helper(cycle)


@router.post("/", response_model=CycleResponse)
async def create_cycle(
    cycle_data: CycleCreate, current_user=Depends(get_current_admin)
):
    """Tạo mùa vụ mới và tự động sinh tasks từ SOP"""
    cycles = get_cycles_collection()
    crops = get_crops_collection()
    tasks = get_tasks_collection()

    # Get crop to calculate end date and SOP tasks
    try:
        crop = await crops.find_one({"_id": ObjectId(cycle_data.crop_id)})
    except:
        raise HTTPException(status_code=400, detail="crop_id không hợp lệ")

    if not crop:
        raise HTTPException(status_code=404, detail="Không tìm thấy cây trồng")

    now = datetime.utcnow()
    expected_end = cycle_data.start_date + timedelta(days=crop["growth_duration"])

    cycle_dict = {
        "zone_id": cycle_data.zone_id,
        "crop_id": cycle_data.crop_id,
        "name": cycle_data.name,
        "start_date": cycle_data.start_date,
        "expected_end_date": expected_end,
        "status": CycleStatus.ACTIVE.value,
        "progress": 0,
        "notes": cycle_data.notes,
        "created_at": now,
        "updated_at": now,
    }

    result = await cycles.insert_one(cycle_dict)
    cycle_id = str(result.inserted_id)

    # Auto-generate tasks from SOP if enabled
    if cycle_data.auto_generate_tasks and crop.get("sop_tasks"):
        task_docs = []
        for sop_task in crop["sop_tasks"]:
            task_date = cycle_data.start_date + timedelta(days=sop_task["day_offset"])
            task_docs.append(
                {
                    "cycle_id": cycle_id,
                    "title": sop_task["title"],
                    "description": sop_task.get("description"),
                    "category": sop_task.get("category", "other"),
                    "scheduled_date": task_date,
                    "status": "pending",
                    "photos": [],
                    "created_at": now,
                    "updated_at": now,
                }
            )

        if task_docs:
            await tasks.insert_many(task_docs)

    cycle_dict["_id"] = result.inserted_id
    return await cycle_helper(cycle_dict)


@router.put("/{cycle_id}", response_model=CycleResponse)
async def update_cycle(
    cycle_id: str, cycle_data: CycleUpdate, current_user=Depends(get_current_admin)
):
    """Cập nhật mùa vụ"""
    cycles = get_cycles_collection()

    try:
        oid = ObjectId(cycle_id)
    except:
        raise HTTPException(status_code=400, detail="ID không hợp lệ")

    update_data = {k: v for k, v in cycle_data.model_dump().items() if v is not None}
    if "status" in update_data:
        update_data["status"] = (
            update_data["status"].value
            if hasattr(update_data["status"], "value")
            else update_data["status"]
        )
    update_data["updated_at"] = datetime.utcnow()

    result = await cycles.find_one_and_update(
        {"_id": oid}, {"$set": update_data}, return_document=True
    )

    if not result:
        raise HTTPException(status_code=404, detail="Không tìm thấy mùa vụ")

    return await cycle_helper(result)


@router.delete("/{cycle_id}")
async def delete_cycle(cycle_id: str, current_user=Depends(get_current_admin)):
    """Xóa mùa vụ và các tasks liên quan"""
    cycles = get_cycles_collection()
    tasks = get_tasks_collection()

    try:
        oid = ObjectId(cycle_id)
    except:
        raise HTTPException(status_code=400, detail="ID không hợp lệ")

    # Delete related tasks
    await tasks.delete_many({"cycle_id": cycle_id})

    result = await cycles.delete_one({"_id": oid})

    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Không tìm thấy mùa vụ")

    return {"message": "Đã xóa mùa vụ và các công việc liên quan"}
