from pydantic import BaseModel, Field
from typing import Optional, Union
from datetime import datetime, date
from enum import Enum


class CycleStatus(str, Enum):
    PLANNING = "planning"
    ACTIVE = "active"
    HARVESTING = "harvesting"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class CycleBase(BaseModel):
    zone_id: str
    crop_id: str
    name: str = Field(..., min_length=1, max_length=200)
    start_date: Union[date, datetime]
    expected_end_date: Optional[Union[date, datetime]] = None
    notes: Optional[str] = None


class CycleCreate(CycleBase):
    auto_generate_tasks: bool = True


class CycleUpdate(BaseModel):
    name: Optional[str] = None
    start_date: Optional[Union[date, datetime]] = None
    expected_end_date: Optional[Union[date, datetime]] = None
    status: Optional[CycleStatus] = None
    notes: Optional[str] = None
    progress: Optional[float] = Field(None, ge=0, le=100)


class CycleResponse(BaseModel):
    id: str
    zone_id: str
    crop_id: str
    name: str
    start_date: Union[date, datetime]
    expected_end_date: Optional[Union[date, datetime]] = None
    status: CycleStatus
    progress: float = 0
    notes: Optional[str] = None
    zone_name: Optional[str] = None
    crop_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
