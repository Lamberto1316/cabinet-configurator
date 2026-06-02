"""
Схемы Pydantic для работы со слоями шкафов
"""
from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Dict, Any
from uuid import UUID
from datetime import datetime


class LayerBase(BaseModel):
    """Базовая схема слоя"""
    layer_type: str = Field(..., description="Тип слоя: base, door, component, functional_block, mmc_module")
    element_id: Optional[str] = Field(None, description="Идентификатор элемента")
    name: Optional[str] = Field(None, description="Название слоя")
    position_x: int = Field(0, description="X координата (мм)")
    position_y: int = Field(0, description="Y координата (мм)")
    width: int = Field(..., description="Ширина (мм)")
    height: int = Field(..., description="Высота (мм)")
    rotation: int = Field(0, description="Поворот (градусы)")
    svg_path: Optional[str] = Field(None, description="Путь к SVG файлу")
    component_id: Optional[UUID] = Field(None, description="ID компонента (если слой является компонентом)")
    mmc_module_id: Optional[UUID] = Field(None, description="ID MMC модуля")
    z_index: int = Field(10, description="Z-индекс для порядка отрисовки")
    is_visible: bool = Field(True, description="Видимость слоя")
    is_locked: bool = Field(False, description="Заблокирован ли слой (нельзя перемещать)")
    is_selectable: bool = Field(True, description="Можно ли выделить слой")
    properties: Optional[Dict[str, Any]] = Field(None, description="Дополнительные свойства")
    border_color: Optional[str] = Field(None, description="Цвет рамки (для отладка)")


class LayerCreate(LayerBase):
    """Создание нового слоя"""
    cabinet_config_id: UUID = Field(..., description="ID конфигурации шкафа")


class LayerUpdate(BaseModel):
    """Обновление слоя"""
    position_x: Optional[int] = None
    position_y: Optional[int] = None
    rotation: Optional[int] = None
    width: Optional[int] = None
    height: Optional[int] = None
    z_index: Optional[int] = None
    is_visible: Optional[bool] = None
    is_locked: Optional[bool] = None
    is_selectable: Optional[bool] = None
    properties: Optional[Dict[str, Any]] = None
    svg_path: Optional[str] = None
    name: Optional[str] = None
    
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "position_x": 100,
                "position_y": 200,
                "is_visible": True,
                "is_locked": False
            }
        }
    )


class LayerResponse(LayerBase):
    """Ответ с данными слоя"""
    id: UUID
    cabinet_config_id: UUID
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class LayerWithRelations(LayerResponse):
    """Слой со связанными данными"""
    component: Optional[Dict[str, Any]] = None
    mmc_module: Optional[Dict[str, Any]] = None
    configurable: Optional[Dict[str, Any]] = None


class TemplateBase(BaseModel):
    """Базовая схема шаблона компонента"""
    name: str = Field(..., description="Название шаблона")
    component_type: str = Field(..., description="Тип компонента: circuit_breaker, mmc_module, functional_block")
    category: Optional[str] = Field(None, description="Категория для группировки")
    description: Optional[str] = Field(None, description="Описание")
    config_schema: Dict[str, Any] = Field(..., description="JSON Schema для настройки")
    ui_schema: Optional[Dict[str, Any]] = Field(None, description="UI Schema для формы")
    available_options: Optional[Dict[str, Any]] = Field(None, description="Доступные опции")
    validation_rules: Optional[Dict[str, Any]] = Field(None, description="Правила валидации")
    base_svg_path: Optional[str] = Field(None, description="Путь к базовому SVG")
    preview_image: Optional[str] = Field(None, description="Путь к изображению превью")
    default_width: int = Field(50, description="Ширина по умолчанию (мм)")
    default_height: int = Field(50, description="Высота по умолчанию (мм)")
    is_active: bool = Field(True, description="Активен ли шаблон")
    version: int = Field(1, description="Версия шаблона")
    created_by: Optional[str] = Field(None, description="Кем создан")


class TemplateCreate(TemplateBase):
    """Создание нового шаблона"""
    pass


class TemplateResponse(TemplateBase):
    """Ответ с данными шаблона"""
    id: UUID
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class ConfigurableLayerBase(BaseModel):
    """Базовая схема настраиваемого слоя"""
    configuration: Dict[str, Any] = Field(default_factory=dict, description="Текущая конфигурация")
    generated_svg: Optional[str] = Field(None, description="Сгенерированный SVG")
    child_components: Optional[List[Dict[str, Any]]] = Field(None, description="Дочерние компоненты")
    bill_of_materials: Optional[List[Dict[str, Any]]] = Field(None, description="Спецификация")
    calculated_params: Optional[Dict[str, Any]] = Field(None, description="Расчетные параметры")


class ConfigurableLayerCreate(ConfigurableLayerBase):
    """Создание настраиваемого слоя"""
    layer_id: UUID
    template_id: UUID


class ConfigurableLayerUpdate(BaseModel):
    """Обновление настраиваемого слоя"""
    configuration: Optional[Dict[str, Any]] = None
    generated_svg: Optional[str] = None
    child_components: Optional[List[Dict[str, Any]]] = None
    bill_of_materials: Optional[List[Dict[str, Any]]] = None
    calculated_params: Optional[Dict[str, Any]] = None


class ConfigurableLayerResponse(ConfigurableLayerBase):
    """Ответ с данными настраиваемого слоя"""
    id: UUID
    layer_id: UUID
    template_id: UUID
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class ConfigurationPreviewRequest(BaseModel):
    """Запрос на предпросмотр конфигурации"""
    template_id: UUID
    configuration: Dict[str, Any]


class ConfigurationPreviewResponse(BaseModel):
    """Ответ с предпросмотром конфигурации"""
    preview_svg: str
    calculated_params: Optional[Dict[str, Any]] = None
    bill_of_materials: Optional[List[Dict[str, Any]]] = None