# backend/app/schemas/configuration_schemas.py
from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Dict, Any, Literal
from uuid import UUID
from datetime import datetime
from app.models import ShellTypeEnum, ServiceTypeEnum, WizardStepEnum



class ConfigurationBase(BaseModel):
    """Базовая схема конфигурации"""
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    
    # Основные параметры
    width: int = Field(600, ge=400, le=1200)
    height: int = Field(2000, ge=600, le=2400)
    depth: int = Field(400, ge=300, le=800)
    ip_rating: str = Field('IP54', pattern='^IP[0-9]{2}$')
    material_type: str = Field('steel')
    
    # Мастер конфигурации
    wizard_step: Optional[str] = None
    nominal_current: Optional[int] = Field(None, ge=1, le=6300)
    service_type: Optional[str] = None
    shell_type: ShellTypeEnum
    
    # JSON поля
    frame_components: Optional[Dict[str, Any]] = None
    internal_components: Optional[Dict[str, Any]] = None
    internal_layout: Optional[Dict[str, Any]] = None
    
    # Опции
    door_options: Optional[Dict[str, Any]] = None
    base_options: Optional[Dict[str, Any]] = None
    side_wall_options: Optional[Dict[str, Any]] = None
    lifting_lug_options: Optional[Dict[str, Any]] = None
    
    # Метаданные
    project_id: Optional[str] = None
    tags: Optional[List[str]] = None
    notes: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)

class ConfigurationCreate(ConfigurationBase):
    """Схема для создания конфигурации"""
    pass

class ConfigurationUpdate(BaseModel):
    """Схема для обновления конфигурации"""
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    width: Optional[int] = Field(None, ge=400, le=1200)
    height: Optional[int] = Field(None, ge=600, le=2400)
    depth: Optional[int] = Field(None, ge=300, le=800)
    ip_rating: Optional[str] = Field(None, pattern='^IP[0-9]{2}$')
    wizard_step: Optional[str] = None
    nominal_current: Optional[int] = Field(None, ge=1, le=6300)
    service_type: Optional[str] = None
    shell_type: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)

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

class ConfigurationRead(ConfigurationBase):
    """Схема для чтения конфигурации"""
    id: UUID
    total_price: float
    total_weight: Optional[float] = None
    created_at: datetime
    updated_at: datetime
    assembly_id: Optional[UUID] = None
    
    model_config = ConfigDict(from_attributes=True)

class CabinetWizardStep(BaseModel):
    """Схема для обновления шага мастера"""
    step_name: str = Field(..., description="Название текущего шага")
    selected_component_id: Optional[UUID] = None
    selected_components_list: Optional[List[UUID]] = None
    nominal_current: Optional[int] = None
    service_type: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)

class ComponentPosition(BaseModel):
    """Позиция компонента в 2D визуализации"""
    component_id: UUID
    x: int = Field(ge=0, description="Координата X в мм")
    y: int = Field(ge=0, description="Координата Y в мм")
    width: Optional[int] = None
    height: Optional[int] = None
    rotation: int = Field(default=0, ge=0, le=360)
    layer: int = Field(default=0, description="Слой отображения")

class InternalLayoutUpdate(BaseModel):
    """Обновление внутренней компоновки"""
    components: List[ComponentPosition]
    
    model_config = ConfigDict(from_attributes=True)

