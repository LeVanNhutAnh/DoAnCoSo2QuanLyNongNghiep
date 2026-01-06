from fastapi import APIRouter, HTTPException, status, Depends
from typing import List
from datetime import datetime
from bson import ObjectId

from ..database import get_crops_collection
from ..schemas.crop import CropCreate, CropUpdate, CropResponse
from ..utils.security import get_current_user, get_current_admin

router = APIRouter()


def crop_helper(crop) -> dict:
    """Convert MongoDB document to response format"""
    return {
        "id": str(crop["_id"]),
        "name": crop["name"],
        "variety": crop.get("variety"),
        "growth_duration": crop["growth_duration"],
        "description": crop.get("description"),
        "image_url": crop.get("image_url"),
        "sop_tasks": crop.get("sop_tasks", []),
        "created_at": crop["created_at"],
        "updated_at": crop["updated_at"],
    }


@router.get("/", response_model=List[CropResponse])
async def get_crops(current_user=Depends(get_current_user)):
    """Lấy danh sách cây trồng"""
    crops = get_crops_collection()
    cursor = crops.find().sort("name", 1)
    result = []
    async for crop in cursor:
        result.append(crop_helper(crop))
    return result


@router.get("/{crop_id}", response_model=CropResponse)
async def get_crop(crop_id: str, current_user=Depends(get_current_user)):
    """Lấy thông tin cây trồng"""
    crops = get_crops_collection()

    try:
        crop = await crops.find_one({"_id": ObjectId(crop_id)})
    except:
        raise HTTPException(status_code=400, detail="ID không hợp lệ")

    if not crop:
        raise HTTPException(status_code=404, detail="Không tìm thấy cây trồng")

    return crop_helper(crop)


@router.post("/", response_model=CropResponse)
async def create_crop(crop_data: CropCreate, current_user=Depends(get_current_admin)):
    """Tạo cây trồng mới"""
    crops = get_crops_collection()

    now = datetime.utcnow()
    crop_dict = crop_data.model_dump()
    crop_dict["sop_tasks"] = [
        task.model_dump() if hasattr(task, "model_dump") else task
        for task in crop_dict.get("sop_tasks", [])
    ]
    crop_dict["created_at"] = now
    crop_dict["updated_at"] = now

    result = await crops.insert_one(crop_dict)
    crop_dict["_id"] = result.inserted_id

    return crop_helper(crop_dict)


@router.put("/{crop_id}", response_model=CropResponse)
async def update_crop(
    crop_id: str, crop_data: CropUpdate, current_user=Depends(get_current_admin)
):
    """Cập nhật cây trồng"""
    crops = get_crops_collection()

    try:
        oid = ObjectId(crop_id)
    except:
        raise HTTPException(status_code=400, detail="ID không hợp lệ")

    update_data = {k: v for k, v in crop_data.model_dump().items() if v is not None}
    if "sop_tasks" in update_data:
        update_data["sop_tasks"] = [
            task.model_dump() if hasattr(task, "model_dump") else task
            for task in update_data["sop_tasks"]
        ]
    update_data["updated_at"] = datetime.utcnow()

    result = await crops.find_one_and_update(
        {"_id": oid}, {"$set": update_data}, return_document=True
    )

    if not result:
        raise HTTPException(status_code=404, detail="Không tìm thấy cây trồng")

    return crop_helper(result)


@router.delete("/{crop_id}")
async def delete_crop(crop_id: str, current_user=Depends(get_current_admin)):
    """Xóa cây trồng"""
    crops = get_crops_collection()

    try:
        result = await crops.delete_one({"_id": ObjectId(crop_id)})
    except:
        raise HTTPException(status_code=400, detail="ID không hợp lệ")

    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Không tìm thấy cây trồng")

    return {"message": "Đã xóa cây trồng thành công"}
