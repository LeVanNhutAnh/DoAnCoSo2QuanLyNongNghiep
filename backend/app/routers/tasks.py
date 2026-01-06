from fastapi import APIRouter, HTTPException, status, Depends, UploadFile, File
from typing import List, Optional
from datetime import datetime, date
from bson import ObjectId
import os
import uuid

from ..database import get_tasks_collection, get_cycles_collection, get_users_collection
from ..schemas.task import TaskCreate, TaskUpdate, TaskResponse, TaskStatus
from ..utils.security import get_current_user, get_current_admin

router = APIRouter()


async def task_helper(task) -> dict:
    """Convert MongoDB document to response format"""
    cycles = get_cycles_collection()
    users = get_users_collection()

    cycle_name = None
    assigned_name = None

    if task.get("cycle_id"):
        try:
            cycle = await cycles.find_one({"_id": ObjectId(task["cycle_id"])})
            cycle_name = cycle["name"] if cycle else None
        except:
            pass

    if task.get("assigned_to"):
        try:
            user = await users.find_one({"_id": ObjectId(task["assigned_to"])})
            assigned_name = user["full_name"] if user else None
        except:
            pass

    return {
        "id": str(task["_id"]),
        "cycle_id": task["cycle_id"],
        "title": task["title"],
        "description": task.get("description"),
        "category": task.get("category", "other"),
        "scheduled_date": task["scheduled_date"],
        "assigned_to": task.get("assigned_to"),
        "assigned_name": assigned_name,
        "status": task.get("status", "pending"),
        "completed_at": task.get("completed_at"),
        "notes": task.get("notes"),
        "photos": task.get("photos", []),
        "cycle_name": cycle_name,
        "created_at": task["created_at"],
        "updated_at": task["updated_at"],
    }


@router.get("/", response_model=List[TaskResponse])
async def get_tasks(
    cycle_id: Optional[str] = None,
    status: Optional[TaskStatus] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    assigned_to: Optional[str] = None,
    current_user=Depends(get_current_user),
):
    """Lấy danh sách công việc với filters"""
    tasks = get_tasks_collection()

    query = {}
    if cycle_id:
        query["cycle_id"] = cycle_id
    if status:
        query["status"] = status.value
    if assigned_to:
        query["assigned_to"] = assigned_to
    if date_from:
        query["scheduled_date"] = {"$gte": date_from}
    if date_to:
        if "scheduled_date" in query:
            query["scheduled_date"]["$lte"] = date_to
        else:
            query["scheduled_date"] = {"$lte": date_to}

    cursor = tasks.find(query).sort("scheduled_date", 1)
    result = []
    async for task in cursor:
        result.append(await task_helper(task))
    return result


@router.get("/calendar")
async def get_calendar_tasks(
    month: int, year: int, current_user=Depends(get_current_user)
):
    """Lấy công việc theo tháng cho Calendar view"""
    tasks = get_tasks_collection()

    import calendar

    _, last_day = calendar.monthrange(year, month)
    start_date = datetime(year, month, 1, 0, 0, 0)
    end_date = datetime(year, month, last_day, 23, 59, 59)

    cursor = tasks.find(
        {"scheduled_date": {"$gte": start_date, "$lte": end_date}}
    ).sort("scheduled_date", 1)

    result = []
    async for task in cursor:
        result.append(await task_helper(task))
    return result


@router.get("/{task_id}", response_model=TaskResponse)
async def get_task(task_id: str, current_user=Depends(get_current_user)):
    """Lấy thông tin công việc"""
    tasks = get_tasks_collection()

    try:
        task = await tasks.find_one({"_id": ObjectId(task_id)})
    except:
        raise HTTPException(status_code=400, detail="ID không hợp lệ")

    if not task:
        raise HTTPException(status_code=404, detail="Không tìm thấy công việc")

    return await task_helper(task)


@router.post("/", response_model=TaskResponse)
async def create_task(task_data: TaskCreate, current_user=Depends(get_current_admin)):
    """Tạo công việc mới"""
    tasks = get_tasks_collection()

    now = datetime.utcnow()
    task_dict = {
        **task_data.model_dump(),
        "category": task_data.category.value,
        "status": "pending",
        "photos": [],
        "created_at": now,
        "updated_at": now,
    }

    result = await tasks.insert_one(task_dict)
    task_dict["_id"] = result.inserted_id

    return await task_helper(task_dict)


@router.put("/{task_id}", response_model=TaskResponse)
async def update_task(
    task_id: str, task_data: TaskUpdate, current_user=Depends(get_current_user)
):
    """Cập nhật công việc"""
    tasks = get_tasks_collection()
    cycles = get_cycles_collection()

    try:
        oid = ObjectId(task_id)
    except:
        raise HTTPException(status_code=400, detail="ID không hợp lệ")

    update_data = {k: v for k, v in task_data.model_dump().items() if v is not None}

    if "category" in update_data and hasattr(update_data["category"], "value"):
        update_data["category"] = update_data["category"].value
    if "status" in update_data:
        if hasattr(update_data["status"], "value"):
            update_data["status"] = update_data["status"].value
        # Set completed_at when status changes to completed
        if update_data["status"] == "completed":
            update_data["completed_at"] = datetime.utcnow()

    update_data["updated_at"] = datetime.utcnow()

    result = await tasks.find_one_and_update(
        {"_id": oid}, {"$set": update_data}, return_document=True
    )

    if not result:
        raise HTTPException(status_code=404, detail="Không tìm thấy công việc")

    # Update cycle progress
    if result.get("cycle_id"):
        await update_cycle_progress(result["cycle_id"])

    return await task_helper(result)


async def update_cycle_progress(cycle_id: str):
    """Update cycle progress based on completed tasks"""
    tasks = get_tasks_collection()
    cycles = get_cycles_collection()

    total = await tasks.count_documents({"cycle_id": cycle_id})
    if total == 0:
        return

    completed = await tasks.count_documents(
        {"cycle_id": cycle_id, "status": "completed"}
    )

    progress = (completed / total) * 100

    await cycles.update_one(
        {"_id": ObjectId(cycle_id)}, {"$set": {"progress": round(progress, 1)}}
    )


@router.post("/{task_id}/photos")
async def upload_task_photo(
    task_id: str, file: UploadFile = File(...), current_user=Depends(get_current_user)
):
    """Upload ảnh cho công việc"""
    tasks = get_tasks_collection()

    try:
        oid = ObjectId(task_id)
    except:
        raise HTTPException(status_code=400, detail="ID không hợp lệ")

    task = await tasks.find_one({"_id": oid})
    if not task:
        raise HTTPException(status_code=404, detail="Không tìm thấy công việc")

    # Save file
    ext = file.filename.split(".")[-1] if "." in file.filename else "jpg"
    filename = f"{uuid.uuid4()}.{ext}"
    filepath = f"uploads/tasks/{filename}"

    os.makedirs("uploads/tasks", exist_ok=True)

    with open(filepath, "wb") as f:
        content = await file.read()
        f.write(content)

    # Update task
    await tasks.update_one({"_id": oid}, {"$push": {"photos": f"/{filepath}"}})

    return {"url": f"/{filepath}"}


@router.delete("/{task_id}")
async def delete_task(task_id: str, current_user=Depends(get_current_admin)):
    """Xóa công việc"""
    tasks = get_tasks_collection()

    try:
        result = await tasks.delete_one({"_id": ObjectId(task_id)})
    except:
        raise HTTPException(status_code=400, detail="ID không hợp lệ")

    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Không tìm thấy công việc")

    return {"message": "Đã xóa công việc thành công"}
