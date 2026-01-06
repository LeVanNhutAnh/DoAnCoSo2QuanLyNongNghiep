from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class ZoneBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    area: Optional[float] = Field(None, ge=0, description="Diện tích (m²)")
    soil_type: Optional[str] = None
    irrigation_system: Optional[str] = None
    notes: Optional[str] = None


class ZoneCreate(ZoneBase):
    pass


class ZoneUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    area: Optional[float] = Field(None, ge=0)
    soil_type: Optional[str] = None
    irrigation_system: Optional[str] = None
    notes: Optional[str] = None


class ZoneResponse(ZoneBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
