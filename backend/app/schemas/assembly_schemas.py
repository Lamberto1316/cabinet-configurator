"""
Схемы Pydantic для работы со сборками
"""
from pydantic import BaseModel, Field, ConfigDict, model_validator
from typing import Optional, List, Dict, Any
from uuid import UUID
from datetime import datetime

# Импортируем Enum из models
from app.models import ShellTypeEnum


class AssemblyBase(BaseModel):
    """Базовая схема сборки"""
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    shell_type: ShellTypeEnum
    layout_width: int = Field(5000, ge=1000, le=10000)
    layout_height: int = Field(3000, ge=1000, le=10000)
    project_id: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)

class AssemblyCreate(AssemblyBase):
    """Схема для создания сборки"""
    pass

class AssemblyUpdate(BaseModel):
    """Схема для обновления сборки"""
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    layout_width: Optional[int] = Field(None, ge=1000, le=10000)
    layout_height: Optional[int] = Field(None, ge=1000, le=10000)
    project_id: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)

class CabinetPosition(BaseModel):
    """Позиция шкафа в сборке"""
    x: int = Field(0, ge=0, description="X координата (мм)")
    y: int = Field(0, ge=0, description="Y координата (мм)")
    rotation: int = Field(0, ge=0, le=360, description="Поворот (градусы)")

class AssemblyOut(AssemblyBase):
    """Схема для вывода сборки"""
    id: UUID
    total_price: float = 0.0
    cabinet_count: int = 0
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

class AssemblyWithCabinets(AssemblyOut):
    """Сборка с информацией о шкафах"""
    cabinet_configurations: List[Dict[str, Any]] = Field(default_factory=list)
    cabinets_list: Optional[List[Dict[str, Any]]] = None
    
    @classmethod
    def from_orm_with_cabinets(cls, assembly):
        """Создает схему с подсчетом шкафов"""
        data = {
            **assembly.__dict__,
            'cabinet_count': len(assembly.cabinet_configurations) if assembly.cabinet_configurations else 0,
            'cabinet_configurations': [
                {
                    'id': cab.id,
                    'name': cab.name,
                    'shell_type': cab.shell_type if cab.shell_type else None,
                    'width': cab.width,
                    'height': cab.height,
                    'depth': cab.depth
                }
                for cab in (assembly.cabinet_configurations or [])
            ]
        }
        return cls(**data)

# ИЗМЕНЯЕМ ЭТУ СХЕМУ:
class AddCabinetToAssemblyRequest(BaseModel):
    """Запрос на добавление шкафа в сборку"""
    cabinet_id: Optional[UUID] = None  # ID существующей конфигурации
    component_id: Optional[UUID] = None  # ID компонента для создания новой конфигурации
    position: CabinetPosition
    
    @model_validator(mode='before')
    @classmethod
    def validate_either_id(cls, data):
        """Проверяем, что передан один из ID"""
        if isinstance(data, dict):
            cabinet_id = data.get('cabinet_id')
            component_id = data.get('component_id')
            
            if not cabinet_id and not component_id:
                raise ValueError('Требуется cabinet_id или component_id')
            
            if cabinet_id and component_id:
                raise ValueError('Можно указать только cabinet_id ИЛИ component_id')
        
        return data
    
    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {
                    "component_id": "123e4567-e89b-12d3-a456-426614174000",
                    "position": {
                        "x": 0,
                        "y": 0,
                        "rotation": 0
                    }
                },
                {
                    "cabinet_id": "223e4567-e89b-12d3-a456-426614174000",
                    "position": {
                        "x": 100,
                        "y": 0,
                        "rotation": 0
                    }
                }
            ]
        }
    )

# ДОБАВЛЯЕМ НОВУЮ СХЕМУ:
class AddCabinetToAssemblyResponse(BaseModel):
    """Ответ при добавлении шкафа в сборку"""
    message: str
    assembly_id: UUID
    cabinet_config_id: UUID
    cabinet_id: UUID
    component_id: Optional[UUID] = None
    name: str
    shell_type: Optional[str] = None
    position: Dict[str, Any]
    total_cabinets: int