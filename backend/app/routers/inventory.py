from fastapi import APIRouter, HTTPException, status, Depends
from typing import List, Optional
from datetime import datetime
from bson import ObjectId

from ..database import (
    get_inventory_collection,
    get_harvests_collection,
    get_cycles_collection,
)
from ..schemas.inventory import (
    InventoryCreate,
    InventoryUpdate,
    InventoryResponse,
    StockTransaction,
    InventoryType,
    TransactionType,
    HarvestCreate,
    HarvestResponse,
)
from ..utils.security import get_current_user, get_current_admin

router = APIRouter()


def inventory_helper(item) -> dict:
    """Convert MongoDB document to response format"""
    return {
        "id": str(item["_id"]),
        "name": item["name"],
        "inventory_type": item["inventory_type"],
        "unit": item["unit"],
        "description": item.get("description"),
        "min_stock": item.get("min_stock"),
        "current_stock": item.get("current_stock", 0),
        "transactions": item.get("transactions", []),
        "created_at": item["created_at"],
        "updated_at": item["updated_at"],
    }


@router.get("/", response_model=List[InventoryResponse])
async def get_inventory(
    inventory_type: Optional[InventoryType] = None,
    current_user=Depends(get_current_user),
):
    """Lấy danh sách kho"""
    inventory = get_inventory_collection()

    query = {}
    if inventory_type:
        query["inventory_type"] = inventory_type.value

    cursor = inventory.find(query).sort("name", 1)
    result = []
    async for item in cursor:
        result.append(inventory_helper(item))
    return result


@router.get("/low-stock")
async def get_low_stock(current_user=Depends(get_current_user)):
    """Lấy danh sách vật tư sắp hết"""
    inventory = get_inventory_collection()

    cursor = inventory.find(
        {
            "min_stock": {"$exists": True, "$ne": None},
            "$expr": {"$lte": ["$current_stock", "$min_stock"]},
        }
    )

    result = []
    async for item in cursor:
        result.append(inventory_helper(item))
    return result


@router.get("/{item_id}", response_model=InventoryResponse)
async def get_inventory_item(item_id: str, current_user=Depends(get_current_user)):
    """Lấy thông tin vật tư"""
    inventory = get_inventory_collection()

    try:
        item = await inventory.find_one({"_id": ObjectId(item_id)})
    except:
        raise HTTPException(status_code=400, detail="ID không hợp lệ")

    if not item:
        raise HTTPException(status_code=404, detail="Không tìm thấy vật tư")

    return inventory_helper(item)


@router.post("/", response_model=InventoryResponse)
async def create_inventory(
    item_data: InventoryCreate, current_user=Depends(get_current_admin)
):
    """Tạo vật tư mới"""
    inventory = get_inventory_collection()

    now = datetime.utcnow()
    item_dict = {
        **item_data.model_dump(),
        "inventory_type": item_data.inventory_type.value,
        "transactions": [],
        "created_at": now,
        "updated_at": now,
    }

    # Add initial stock transaction if > 0
    if item_data.current_stock > 0:
        item_dict["transactions"].append(
            {
                "type": "import",
                "quantity": item_data.current_stock,
                "notes": "Tồn kho ban đầu",
                "date": now,
            }
        )

    result = await inventory.insert_one(item_dict)
    item_dict["_id"] = result.inserted_id

    return inventory_helper(item_dict)


@router.put("/{item_id}", response_model=InventoryResponse)
async def update_inventory(
    item_id: str, item_data: InventoryUpdate, current_user=Depends(get_current_admin)
):
    """Cập nhật vật tư"""
    inventory = get_inventory_collection()

    try:
        oid = ObjectId(item_id)
    except:
        raise HTTPException(status_code=400, detail="ID không hợp lệ")

    update_data = {k: v for k, v in item_data.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.utcnow()

    result = await inventory.find_one_and_update(
        {"_id": oid}, {"$set": update_data}, return_document=True
    )

    if not result:
        raise HTTPException(status_code=404, detail="Không tìm thấy vật tư")

    return inventory_helper(result)


@router.post("/{item_id}/transaction", response_model=InventoryResponse)
async def add_transaction(
    item_id: str, transaction: StockTransaction, current_user=Depends(get_current_user)
):
    """Nhập/Xuất kho"""
    inventory = get_inventory_collection()

    try:
        oid = ObjectId(item_id)
    except:
        raise HTTPException(status_code=400, detail="ID không hợp lệ")

    item = await inventory.find_one({"_id": oid})
    if not item:
        raise HTTPException(status_code=404, detail="Không tìm thấy vật tư")

    current_stock = item.get("current_stock", 0)

    if transaction.transaction_type == TransactionType.EXPORT:
        if current_stock < transaction.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Không đủ số lượng trong kho. Hiện có: {current_stock}",
            )
        new_stock = current_stock - transaction.quantity
    else:
        new_stock = current_stock + transaction.quantity

    now = datetime.utcnow()
    transaction_doc = {
        "type": transaction.transaction_type.value,
        "quantity": transaction.quantity,
        "unit_price": transaction.unit_price,
        "notes": transaction.notes,
        "date": now,
        "created_by": str(current_user["_id"]),
    }

    result = await inventory.find_one_and_update(
        {"_id": oid},
        {
            "$set": {"current_stock": new_stock, "updated_at": now},
            "$push": {"transactions": transaction_doc},
        },
        return_document=True,
    )

    return inventory_helper(result)


@router.delete("/{item_id}")
async def delete_inventory(item_id: str, current_user=Depends(get_current_admin)):
    """Xóa vật tư"""
    inventory = get_inventory_collection()

    try:
        result = await inventory.delete_one({"_id": ObjectId(item_id)})
    except:
        raise HTTPException(status_code=400, detail="ID không hợp lệ")

    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Không tìm thấy vật tư")

    return {"message": "Đã xóa vật tư thành công"}


# Harvest endpoints
@router.get("/harvests/", response_model=List[HarvestResponse])
async def get_harvests(
    cycle_id: Optional[str] = None, current_user=Depends(get_current_user)
):
    """Lấy danh sách thu hoạch"""
    harvests = get_harvests_collection()
    cycles = get_cycles_collection()

    query = {}
    if cycle_id:
        query["cycle_id"] = cycle_id

    cursor = harvests.find(query).sort("harvest_date", -1)
    result = []
    async for harvest in cursor:
        cycle_name = None
        if harvest.get("cycle_id"):
            try:
                cycle = await cycles.find_one({"_id": ObjectId(harvest["cycle_id"])})
                cycle_name = cycle["name"] if cycle else None
            except:
                pass

        result.append(
            {
                "id": str(harvest["_id"]),
                "cycle_id": harvest["cycle_id"],
                "quantity": harvest["quantity"],
                "unit": harvest["unit"],
                "quality_grade": harvest.get("quality_grade"),
                "harvest_date": harvest["harvest_date"],
                "notes": harvest.get("notes"),
                "cycle_name": cycle_name,
                "qr_code_url": harvest.get("qr_code_url"),
                "created_at": harvest["created_at"],
            }
        )
    return result


@router.post("/harvests/", response_model=HarvestResponse)
async def create_harvest(
    harvest_data: HarvestCreate, current_user=Depends(get_current_user)
):
    """Ghi nhận thu hoạch"""
    harvests = get_harvests_collection()
    cycles = get_cycles_collection()

    now = datetime.utcnow()
    harvest_dict = {**harvest_data.model_dump(), "created_at": now}

    result = await harvests.insert_one(harvest_dict)

    # Get cycle name
    cycle_name = None
    try:
        cycle = await cycles.find_one({"_id": ObjectId(harvest_data.cycle_id)})
        cycle_name = cycle["name"] if cycle else None
    except:
        pass

    return {
        "id": str(result.inserted_id),
        **harvest_data.model_dump(),
        "cycle_name": cycle_name,
        "qr_code_url": None,
        "created_at": now,
    }
