# backend/app/schemas/rule_schemas.py
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Dict, Any
from uuid import UUID
from datetime import datetime


class RuleBase(BaseModel):
    """Базовая схема правила"""
    rule_code: str = Field(..., min_length=1, max_length=50)
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    category: str = Field(..., min_length=1, max_length=50)
    rule_type: str = Field(..., min_length=1, max_length=50)
    severity: str = Field('error', pattern='^(error|warning|info)$')
    
    # Логика правила
    condition: Dict[str, Any]
    action: Optional[Dict[str, Any]] = None
    error_message: str
    
    # Параметры
    parameters: Optional[Dict[str, Any]] = None
    applies_to: Optional[List[str]] = None
    dependencies: Optional[List[str]] = None
    
    # Версионирование
    version: int = Field(1, ge=1)
    is_active: bool = True
    priority: int = Field(100, ge=0)
    
    # Метаданные
    created_by: Optional[str] = None
    updated_by: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)

class RuleCreate(RuleBase):
    """Схема для создания правила"""
    pass

class RuleUpdate(BaseModel):
    """Схема для обновления правила"""
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    severity: Optional[str] = Field(None, pattern='^(error|warning|info)$')
    condition: Optional[Dict[str, Any]] = None
    error_message: Optional[str] = None
    is_active: Optional[bool] = None
    priority: Optional[int] = Field(None, ge=0)
    
    model_config = ConfigDict(from_attributes=True)

class RuleRead(RuleBase):
    """Схема для чтения правила"""
    id: UUID
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

class RuleOut(RuleRead):
    """Схема для вывода правила (может быть расширена)"""
    pass

class ValidationRequest(BaseModel):
    """Запрос на валидацию конфигурации"""
    configuration_id: Optional[UUID] = None
    configuration_data: Optional[Dict[str, Any]] = None
    
    model_config = ConfigDict(from_attributes=True)

class ValidationResult(BaseModel):
    """Результат валидации"""
    is_valid: bool
    errors: List[Dict[str, Any]] = []
    warnings: List[Dict[str, Any]] = []
    suggestions: List[Dict[str, Any]] = []
    total_price: float = 0.0
    total_weight: Optional[float] = None
    executed_rules: List[str] = []
    
    model_config = ConfigDict(from_attributes=True)