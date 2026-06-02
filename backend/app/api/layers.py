# backend/app/api/layers.py
"""
API для работы со слоями шкафов
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID
import logging

from app.core.database import get_db
from app.models import CabinetLayer, CabinetConfiguration, CabinetComponent, MMCModuleConfig, ComponentTemplate, ConfigurableLayer
from app.schemas.layer_schemas import (
    LayerCreate, LayerUpdate, LayerResponse, LayerWithRelations,
    TemplateCreate, TemplateResponse,
    ConfigurableLayerCreate, ConfigurableLayerUpdate, ConfigurableLayerResponse,
    ConfigurationPreviewRequest, ConfigurationPreviewResponse
)

router = APIRouter(prefix="/layers", tags=["layers"])
logger = logging.getLogger(__name__)


# =========== ЭНДПОИНТЫ ДЛЯ ШАБЛОНОВ ===========
# ВСЕ эндпоинты с /templates должны быть ПЕРВЫМИ

@router.get("/templates", response_model=List[TemplateResponse])
async def get_templates(
    component_type: Optional[str] = Query(None, description="Фильтр по типу компонента"),
    category: Optional[str] = Query(None, description="Фильтр по категории"),
    active_only: bool = Query(True, description="Только активные шаблоны"),
    db: Session = Depends(get_db)
):
    """
    Получить все шаблоны настраиваемых компонентов
    """
    logger.info("Получение списка шаблонов")
    
    query = db.query(ComponentTemplate)
    
    if component_type:
        query = query.filter(ComponentTemplate.component_type == component_type)
    if category:
        query = query.filter(ComponentTemplate.category == category)
    if active_only:
        query = query.filter(ComponentTemplate.is_active == True)
    
    templates = query.order_by(ComponentTemplate.name).all()
    
    return templates


@router.post("/templates", response_model=TemplateResponse, status_code=201)
async def create_template(template_data: TemplateCreate, db: Session = Depends(get_db)):
    """
    Создать новый шаблон
    """
    logger.info(f"Создание нового шаблона: {template_data.name}")
    
    template = ComponentTemplate(**template_data.model_dump())
    db.add(template)
    db.commit()
    db.refresh(template)
    
    return template


@router.get("/templates/{template_id}", response_model=TemplateResponse)
async def get_template(template_id: UUID, db: Session = Depends(get_db)):
    """
    Получить шаблон по ID
    """
    logger.info(f"Получение шаблона {template_id}")
    
    template = db.query(ComponentTemplate).filter(ComponentTemplate.id == template_id).first()
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    return template


@router.put("/templates/{template_id}", response_model=TemplateResponse)
async def update_template(
    template_id: UUID,
    template_update: TemplateCreate,
    db: Session = Depends(get_db)
):
    """
    Обновить шаблон
    """
    logger.info(f"Обновление шаблона {template_id}")
    
    template = db.query(ComponentTemplate).filter(ComponentTemplate.id == template_id).first()
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    update_data = template_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(template, key, value)
    
    db.commit()
    db.refresh(template)
    
    return template


# =========== ЭНДПОИНТЫ ДЛЯ СЛОЕВ ===========
# Эти идут ПОСЛЕ шаблонов

@router.get("/cabinet/{cabinet_id}", response_model=List[LayerResponse])
async def get_cabinet_layers(
    cabinet_id: UUID,
    layer_type: Optional[str] = Query(None, description="Фильтр по типу слоя"),
    visible_only: bool = Query(False, description="Только видимые слои"),
    db: Session = Depends(get_db)
):
    """
    Получить все слои шкафа, отсортированные по z-index
    """
    logger.info(f"Получение слоев для шкафа {cabinet_id}")
    
    # Проверяем существование шкафа
    cabinet = db.query(CabinetConfiguration).filter(CabinetConfiguration.id == cabinet_id).first()
    if not cabinet:
        raise HTTPException(status_code=404, detail="Cabinet configuration not found")
    
    # Базовый запрос
    query = db.query(CabinetLayer).filter(CabinetLayer.cabinet_config_id == cabinet_id)
    
    # Фильтры
    if layer_type:
        query = query.filter(CabinetLayer.layer_type == layer_type)
    if visible_only:
        query = query.filter(CabinetLayer.is_visible == True)
    
    # Сортировка по z-index
    layers = query.order_by(CabinetLayer.z_index).all()
    
    return layers


@router.post("/", response_model=LayerResponse, status_code=201)
async def create_layer(layer_data: LayerCreate, db: Session = Depends(get_db)):
    """
    Создать новый слой
    """
    logger.info(f"Создание нового слоя для шкафа {layer_data.cabinet_config_id}")
    
    # Проверяем существование шкафа
    cabinet = db.query(CabinetConfiguration).filter(
        CabinetConfiguration.id == layer_data.cabinet_config_id
    ).first()
    if not cabinet:
        raise HTTPException(status_code=404, detail="Cabinet configuration not found")
    
    # Создаем слой
    layer = CabinetLayer(**layer_data.model_dump())
    db.add(layer)
    db.commit()
    db.refresh(layer)
    
    logger.info(f"Слой создан: {layer.id}")
    return layer


@router.get("/{layer_id}", response_model=LayerWithRelations)
async def get_layer(layer_id: UUID, db: Session = Depends(get_db)):
    """
    Получить конкретный слой по ID
    """
    logger.info(f"Получение слоя {layer_id}")
    
    layer = db.query(CabinetLayer).filter(CabinetLayer.id == layer_id).first()
    if not layer:
        raise HTTPException(status_code=404, detail="Layer not found")
    
    # Преобразуем в ответ со связями
    response = LayerWithRelations.model_validate(layer)
    
    # Добавляем связанные данные
    if layer.component_id:
        component = db.query(CabinetComponent).filter(CabinetComponent.id == layer.component_id).first()
        if component:
            response.component = {
                "id": str(component.id),
                "name": component.name,
                "article": component.article,
                "category": component.category
            }
    
    if layer.mmc_module_id:
        module = db.query(MMCModuleConfig).filter(MMCModuleConfig.id == layer.mmc_module_id).first()
        if module:
            response.mmc_module = {
                "id": str(module.id),
                "module_type": module.module_type,
                "rated_current": module.rated_current
            }
    
    if layer.configurable:
        response.configurable = {
            "id": str(layer.configurable.id),
            "configuration": layer.configurable.configuration,
            "template_id": str(layer.configurable.template_id) if layer.configurable.template_id else None
        }
    
    return response


@router.put("/{layer_id}", response_model=LayerResponse)
async def update_layer(
    layer_id: UUID,
    layer_update: LayerUpdate,
    db: Session = Depends(get_db)
):
    """
    Обновить слой (позицию, видимость, блокировку и т.д.)
    """
    logger.info(f"Обновление слоя {layer_id}")
    
    layer = db.query(CabinetLayer).filter(CabinetLayer.id == layer_id).first()
    if not layer:
        raise HTTPException(status_code=404, detail="Layer not found")
    
    # Обновляем только переданные поля
    update_data = layer_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(layer, key, value)
    
    db.commit()
    db.refresh(layer)
    
    return layer


@router.delete("/{layer_id}")
async def delete_layer(layer_id: UUID, db: Session = Depends(get_db)):
    """
    Удалить слой
    """
    logger.info(f"Удаление слоя {layer_id}")
    
    layer = db.query(CabinetLayer).filter(CabinetLayer.id == layer_id).first()
    if not layer:
        raise HTTPException(status_code=404, detail="Layer not found")
    
    db.delete(layer)
    db.commit()
    
    return {"message": "Layer deleted successfully"}


@router.post("/batch-update")
async def batch_update_layers(
    updates: List[LayerUpdate],
    cabinet_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Пакетное обновление слоев (например, после перетаскивания)
    """
    logger.info(f"Пакетное обновление слоев для шкафа {cabinet_id}")
    
    # Получаем все слои шкафа
    layers = db.query(CabinetLayer).filter(CabinetLayer.cabinet_config_id == cabinet_id).all()
    layers_dict = {str(layer.id): layer for layer in layers}
    
    updated_count = 0
    for update in updates:
        if update.id in layers_dict:
            layer = layers_dict[update.id]
            update_data = update.model_dump(exclude_unset=True, exclude={'id'})
            for key, value in update_data.items():
                setattr(layer, key, value)
            updated_count += 1
    
    db.commit()
    
    return {"message": f"Updated {updated_count} layers"}


# =========== ЭНДПОИНТЫ ДЛЯ НАСТРАИВАЕМЫХ СЛОЕВ ===========
# Эти используют /{layer_id}/... - они тоже после шаблонов

@router.post("/{layer_id}/configure", response_model=ConfigurableLayerResponse)
async def configure_layer(
    layer_id: UUID,
    config_data: ConfigurableLayerCreate,
    db: Session = Depends(get_db)
):
    """
    Настроить слой (создать конфигурацию для компонента)
    """
    logger.info(f"Настройка слоя {layer_id}")
    
    # Проверяем существование слоя
    layer = db.query(CabinetLayer).filter(CabinetLayer.id == layer_id).first()
    if not layer:
        raise HTTPException(status_code=404, detail="Layer not found")
    
    # Проверяем, что слой еще не настроен
    existing = db.query(ConfigurableLayer).filter(ConfigurableLayer.layer_id == layer_id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Layer already configured")
    
    # Создаем настраиваемый слой
    configurable = ConfigurableLayer(
        layer_id=layer_id,
        template_id=config_data.template_id,
        configuration=config_data.configuration,
        child_components=config_data.child_components,
        bill_of_materials=config_data.bill_of_materials,
        calculated_params=config_data.calculated_params
    )
    
    db.add(configurable)
    db.commit()
    db.refresh(configurable)
    
    return configurable


@router.put("/{layer_id}/configure", response_model=ConfigurableLayerResponse)
async def update_configuration(
    layer_id: UUID,
    config_update: ConfigurableLayerUpdate,
    db: Session = Depends(get_db)
):
    """
    Обновить конфигурацию слоя
    """
    logger.info(f"Обновление конфигурации слоя {layer_id}")
    
    configurable = db.query(ConfigurableLayer).filter(ConfigurableLayer.layer_id == layer_id).first()
    if not configurable:
        raise HTTPException(status_code=404, detail="Configurable layer not found")
    
    update_data = config_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(configurable, key, value)
    
    db.commit()
    db.refresh(configurable)
    
    return configurable


@router.get("/{layer_id}/configuration", response_model=ConfigurableLayerResponse)
async def get_configuration(layer_id: UUID, db: Session = Depends(get_db)):
    """
    Получить конфигурацию слоя
    """
    logger.info(f"Получение конфигурации слоя {layer_id}")
    
    configurable = db.query(ConfigurableLayer).filter(ConfigurableLayer.layer_id == layer_id).first()
    if not configurable:
        raise HTTPException(status_code=404, detail="Configurable layer not found")
    
    return configurable


@router.post("/preview", response_model=ConfigurationPreviewResponse)
async def preview_configuration(
    preview_request: ConfigurationPreviewRequest,
    db: Session = Depends(get_db)
):
    """
    Предпросмотр конфигурации без сохранения
    """
    logger.info(f"Предпросмотр конфигурации для шаблона {preview_request.template_id}")
    
    template = db.query(ComponentTemplate).filter(ComponentTemplate.id == preview_request.template_id).first()
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    # TODO: Здесь будет генерация SVG на основе конфигурации
    # Пока возвращаем заглушку
    preview_svg = f"""<svg width="200" height="200" viewBox="0 0 200 200">
        <rect width="200" height="200" fill="#f0f0f0" stroke="#ccc" stroke-width="2"/>
        <text x="100" y="100" font-family="Arial" font-size="14" text-anchor="middle">
            {template.name}
        </text>
        <text x="100" y="130" font-family="Arial" font-size="12" text-anchor="middle">
            Предпросмотр
        </text>
    </svg>"""
    
    return ConfigurationPreviewResponse(
        preview_svg=preview_svg,
        calculated_params={"width": template.default_width, "height": template.default_height},
        bill_of_materials=[]
    )