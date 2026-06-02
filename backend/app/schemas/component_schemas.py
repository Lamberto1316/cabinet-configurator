# backend/app/schemas/component_schemas.py
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Dict, Any
from uuid import UUID
from datetime import datetime


class ComponentBase(BaseModel):
    """Базовая схема компонента"""
    article: str = Field(..., min_length=1, max_length=50)
    name: str = Field(..., min_length=1, max_length=200)
    category: str = Field(..., min_length=1, max_length=50)
    subcategory: Optional[str] = Field(None, max_length=50)
    description: Optional[str] = None
    shell_type: Optional[str] = None
    
    # 3D модель
    model_3d_path: Optional[str] = None
    model_format: Optional[str] = 'glb'
    bounding_box: Optional[Dict[str, Any]] = None
    
    # Технические характеристики
    specifications: Optional[Dict[str, Any]] = None
    
    # Материал и отделка
    material: Optional[str] = None
    color: Optional[str] = None
    finish: Optional[str] = None
    
    # Правила совместимости
    compatible_with: Optional[List[str]] = None
    requires: Optional[List[str]] = None
    excludes: Optional[List[str]] = None
    
    # Цена
    price: float = Field(0.0, ge=0)
    currency: str = Field('RUB', pattern='^[A-Z]{3}$')
    
    # Статус
    is_active: bool = True
    
    model_config = ConfigDict(from_attributes=True)

class ComponentCreate(ComponentBase):
    """Схема для создания компонента"""
    pass

class ComponentUpdate(BaseModel):
    """Схема для обновления компонента"""
    article: Optional[str] = Field(None, min_length=1, max_length=50)
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    category: Optional[str] = Field(None, min_length=1, max_length=50)
    subcategory: Optional[str] = Field(None, max_length=50)
    description: Optional[str] = None
    shell_type: Optional[str] = None
    price: Optional[float] = Field(None, ge=0)
    is_active: Optional[bool] = None
    specifications: Optional[Dict[str, Any]] = None
    
    model_config = ConfigDict(from_attributes=True)

class ComponentRead(ComponentBase):
    """Схема для чтения компонента"""
    id: UUID
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

class ComponentOut(ComponentRead):
    """Схема для вывода компонента (может быть расширена)"""
    pass

class ComponentFilter(BaseModel):
    """Схема для фильтрации компонентов"""
    category: Optional[str] = None
    subcategory: Optional[str] = None
    shell_type: Optional[str] = None
    material: Optional[str] = None
    min_price: Optional[float] = None
    max_price: Optional[float] = None
    is_active: Optional[bool] = True
    search: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)