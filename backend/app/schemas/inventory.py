from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum


class InventoryType(str, Enum):
    INPUT = "input"  # Vật tư đầu vào
    OUTPUT = "output"  # Sản phẩm đầu ra


class TransactionType(str, Enum):
    IMPORT = "import"  # Nhập kho
    EXPORT = "export"  # Xuất kho


class Transaction(BaseModel):
    type: TransactionType
    quantity: float
    unit_price: Optional[float] = None
    notes: Optional[str] = None
    date: datetime
    created_by: Optional[str] = None


class InventoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    inventory_type: InventoryType
    unit: str = Field(..., min_length=1, max_length=20)
    description: Optional[str] = None
    min_stock: Optional[float] = Field(None, ge=0)


class InventoryCreate(InventoryBase):
    current_stock: float = Field(0, ge=0)


class InventoryUpdate(BaseModel):
    name: Optional[str] = None
    unit: Optional[str] = None
    description: Optional[str] = None
    min_stock: Optional[float] = None


class StockTransaction(BaseModel):
    quantity: float = Field(..., gt=0)
    transaction_type: TransactionType
    unit_price: Optional[float] = Field(None, ge=0)
    notes: Optional[str] = None


class InventoryResponse(InventoryBase):
    id: str
    current_stock: float
    transactions: List[Transaction] = []
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Harvest schemas
class HarvestBase(BaseModel):
    cycle_id: str
    quantity: float = Field(..., gt=0)
    unit: str
    quality_grade: Optional[str] = None
    harvest_date: datetime
    notes: Optional[str] = None


class HarvestCreate(HarvestBase):
    pass


class HarvestResponse(HarvestBase):
    id: str
    cycle_name: Optional[str] = None
    qr_code_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
