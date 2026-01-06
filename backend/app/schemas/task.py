from pydantic import BaseModel, Field
from typing import Optional, List, Union
from datetime import datetime, date
from enum import Enum


class TaskStatus(str, Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    OVERDUE = "overdue"
    CANCELLED = "cancelled"


class TaskCategory(str, Enum):
    WATERING = "watering"
    FERTILIZING = "fertilizing"
    PESTICIDE = "pesticide"
    HARVESTING = "harvesting"
    MAINTENANCE = "maintenance"
    OTHER = "other"


class TaskBase(BaseModel):
    cycle_id: str
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    category: TaskCategory = TaskCategory.OTHER
    scheduled_date: Union[date, datetime]
    assigned_to: Optional[str] = None


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[TaskCategory] = None
    scheduled_date: Optional[Union[date, datetime]] = None
    assigned_to: Optional[str] = None
    status: Optional[TaskStatus] = None
    completed_at: Optional[datetime] = None
    notes: Optional[str] = None
    photos: Optional[List[str]] = None


class TaskResponse(BaseModel):
    id: str
    cycle_id: str
    title: str
    description: Optional[str] = None
    category: str
    scheduled_date: Union[date, datetime]
    assigned_to: Optional[str] = None
    assigned_name: Optional[str] = None
    status: str
    completed_at: Optional[datetime] = None
    notes: Optional[str] = None
    photos: List[str] = []
    cycle_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
