# backend/app/schemas/position.py
from pydantic import BaseModel, Field
from typing import Optional

class PositionUpdate(BaseModel):
    x: float = Field(..., ge=0, description="Координата X в мм")
    y: float = Field(..., ge=0, description="Координата Y в мм")
    rotation: float = Field(0, ge=0, lt=360, description="Угол поворота в градусах")

class PositionResponse(PositionUpdate):
    pass