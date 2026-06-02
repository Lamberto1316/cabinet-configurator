"""
Схемы для работы с позициями объектов
"""
from pydantic import BaseModel, Field
from typing import Optional

class PositionUpdate(BaseModel):
    """Схема для обновления позиции объекта"""
    x: float = Field(..., ge=0, description="Координата X в мм")
    y: float = Field(..., ge=0, description="Координата Y в мм")
    rotation: float = Field(0, ge=0, lt=360, description="Угол поворота в градусах")

class PositionResponse(PositionUpdate):
    """Схема ответа с позицией"""
    pass

class PositionInAssembly(BaseModel):
    """Позиция шкафа в сборке (вложенная схема)"""
    x: float = 0
    y: float = 0
    rotation: float = 0