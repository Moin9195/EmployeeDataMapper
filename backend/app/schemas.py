
from pydantic import BaseModel, Field
from typing import Any
from datetime import datetime


class MappingCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    mapping: dict[str, Any]


class MappingResponse(BaseModel):
    id: int
    name: str
    mapping: dict[str, Any]
    created_at: datetime

    class Config:
        from_attributes = True
