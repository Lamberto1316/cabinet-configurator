from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Dict, Any, List
from uuid import UUID
from datetime import datetime

# Если нужны Enum, импортируйте (но в схеме используйте str)
# from app.models import ShellTypeEnum, ServiceTypeEnum, WizardStepEnum

class ConfigurationBase(BaseModel):
    """Базовая схема конфигурации"""
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    width: int = Field(600, ge=100, le=2000)
    height: int = Field(2000, ge=500, le=3000)
    depth: int = Field(400, ge=200, le=1000)
    ip_rating: Optional[str] = Field("IP54")
    material_type: Optional[str] = Field("steel")
    wizard_step: Optional[str] = None
    nominal_current: Optional[int] = Field(None, ge=10, le=5000)
    service_type: Optional[str] = None
    shell_type: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)

class ConfigurationCreate(ConfigurationBase):
    """Схема для создания конфигурации"""
    pass

class ConfigurationUpdate(BaseModel):
    """Схема для обновления конфигурации"""
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    width: Optional[int] = Field(None, ge=100, le=2000)
    height: Optional[int] = Field(None, ge=500, le=3000)
    depth: Optional[int] = Field(None, ge=200, le=1000)
    
    model_config = ConfigDict(from_attributes=True)

# ДОБАВЬТЕ ЭТОТ КЛАСС
class ConfigurationOut(ConfigurationBase):
    """Схема для вывода конфигурации"""
    id: UUID
    total_price: float = 0.0
    assembly_id: Optional[UUID] = None
    created_at: datetime
    updated_at: datetime
    
    # Эти поля уже есть в ConfigurationBase, но можно переопределить
    wizard_step: Optional[str] = None
    service_type: Optional[str] = None
    shell_type: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)

class WizardStepUpdate(BaseModel):
    """Схема для обновления шага мастера"""
    wizard_step: str
    
    model_config = ConfigDict(from_attributes=True)

# Схемы для 2D-компоновки шкафа
class LayoutComponentBase(BaseModel):
    """Базовая схема для компонента в компоновке"""
    component_id: int
    x: float  # Координата X (мм)
    y: float  # Координата Y (мм)
    width: float  # Ширина компонента (мм)
    height: float  # Высота компонента (мм)
    rotation: float = 0  # Поворот компонента (градусы)
    z_index: int = 0  # Слой отображения

class LayoutComponentCreate(LayoutComponentBase):
    """Схема для создания компонента в компоновке"""
    pass

class LayoutComponentOut(LayoutComponentBase):
    """Схема для возврата компонента из компоновки"""
    id: int
    
    class Config:
        from_attributes = True

class CabinetLayout(BaseModel):
    """Схема для получения всей компоновки шкафа"""
    cabinet_id: int
    components: List[LayoutComponentOut] = []

class CabinetLayoutUpdate(BaseModel):
    """Схема для обновления компоновки шкафа"""
    components: List[LayoutComponentCreate] = []

class OperationResponse(BaseModel):
    """Базовая схема для ответов об операциях"""
    success: bool
    message: str
    details: Optional[Dict[str, Any]] = None