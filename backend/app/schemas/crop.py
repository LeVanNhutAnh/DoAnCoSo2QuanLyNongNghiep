from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


class SOPTask(BaseModel):
    """Standard Operating Procedure Task"""

    day_offset: int = Field(..., ge=0, description="Ngày thứ mấy trong quy trình")
    title: str
    description: Optional[str] = None
    category: Optional[str] = None  # tưới, bón phân, phun thuốc, thu hoạch


class CropBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    variety: Optional[str] = None
    growth_duration: int = Field(..., ge=1, description="Thời gian sinh trưởng (ngày)")
    description: Optional[str] = None
    image_url: Optional[str] = None
    sop_tasks: List[SOPTask] = []


class CropCreate(CropBase):
    pass


class CropUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    variety: Optional[str] = None
    growth_duration: Optional[int] = Field(None, ge=1)
    description: Optional[str] = None
    image_url: Optional[str] = None
    sop_tasks: Optional[List[SOPTask]] = None


class CropResponse(CropBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
