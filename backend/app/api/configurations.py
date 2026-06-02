# backend/app/api/configurations.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Dict, Any
import uuid


from app.core.database import get_db
from app import models, schemas
from app.models import CabinetConfiguration
from app.schemas.configuration_schemas import (
    ConfigurationCreate, WizardStepUpdate,
    ConfigurationUpdate, ConfigurationOut
) 

router = APIRouter(prefix="/configurations", tags=["configurations"])

@router.get("/", response_model=List[ConfigurationOut])
async def get_configurations(db: Session = Depends(get_db)):
    """
    Получить список всех конфигураций
    """
    configurations = db.query(CabinetConfiguration).all()
    return configurations

@router.get("/{config_id}", response_model=ConfigurationOut)
async def get_configuration(config_id: str, db: Session = Depends(get_db)):
    """ Получить конфигурацию по ID """
    try:
        config_uuid = uuid.UUID(config_id)  
    except ValueError:
        raise HTTPException(status_code=400, detail="Неверный формат ID")
    
    config = db.query(CabinetConfiguration).filter(
        CabinetConfiguration.id == config_uuid   
    ).first()
    
    if not config:
        raise HTTPException(status_code=404, detail="Конфигурация не найдена")
    
    return config

@router.post("/", response_model=ConfigurationOut)
async def create_configuration(
    config_data: ConfigurationCreate,
    db: Session = Depends(get_db)
):
    """
    Создать новую конфигурацию
    """
    config = CabinetConfiguration(**config_data.dict())
    db.add(config)
    db.commit()
    db.refresh(config)
    return config

@router.put("/{config_id}", response_model=ConfigurationOut)
async def update_configuration(
    config_id: str,  # Исправлено на str
    config_data: ConfigurationUpdate,
    db: Session = Depends(get_db)
):
    """ Обновить конфигурацию """
    try:
        config_uuid = uuid.UUID(config_id)   
    except ValueError:
        raise HTTPException(status_code=400, detail="Неверный формат ID")
    
    config = db.query(CabinetConfiguration).filter(
        CabinetConfiguration.id == config_uuid  
    ).first()
    
    if not config:
        raise HTTPException(status_code=404, detail="Конфигурация не найдена")
    
    update_data = config_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(config, field, value)
    
    db.commit()
    db.refresh(config)
    return config

@router.delete("/{config_id}")
async def delete_configuration(config_id: str, db: Session = Depends(get_db)):  # str

    """ Удалить конфигурацию """
    try:
        config_uuid = uuid.UUID(config_id)  
    except ValueError:
        raise HTTPException(status_code=400, detail="Неверный формат ID")
    
    config = db.query(CabinetConfiguration).filter(
        CabinetConfiguration.id == config_uuid  
    ).first()
    
    if not config:
        raise HTTPException(status_code=404, detail="Конфигурация не найдена")
    
    db.delete(config)
    db.commit()
    return {"message": "Конфигурация удалена"}

@router.put("/{config_id}/wizard-step", response_model=ConfigurationOut)
async def update_wizard_step(
    config_id: str,  # str
    step_data: WizardStepUpdate,
    db: Session = Depends(get_db)
):
    """Обновить шаг мастера конфигурации"""
    try:
        config_uuid = uuid.UUID(config_id)   
    except ValueError:
        raise HTTPException(status_code=400, detail="Неверный формат ID")
    
    config = db.query(CabinetConfiguration).filter(
        CabinetConfiguration.id == config_uuid 
    ).first()
    
    if not config:
        raise HTTPException(status_code=404, detail="Конфигурация не найдена")
    
    config.wizard_step = step_data.wizard_step
    db.commit()
    db.refresh(config)
    return config

# Эндпоинты для работы с 2D-компоновкой шкафа
@router.get("/{cabinet_id}/layout")
async def get_cabinet_layout(
    cabinet_id: str,
    db: Session = Depends(get_db)
):
    """
    Получить текущую 2D-компоновку шкафа.
    """
    try:
        # Используем UUID() напрямую, так как он импортирован
        cabinet_uuid = uuid.UUID(cabinet_id)
    except ValueError:
        raise HTTPException(
            status_code=400, 
            detail="Неверный формат ID. Ожидается UUID в формате 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx'."
        )
    
    cabinet = db.query(models.CabinetConfiguration).filter(
        models.CabinetConfiguration.id == cabinet_uuid
    ).first()
    
    if not cabinet:
        raise HTTPException(status_code=404, detail="Конфигурация шкафа не найдена")
    
    # Если компоновки нет, возвращаем пустую структуру
    if cabinet.internal_layout is None:
        return {"cabinet_id": cabinet_id, "components": []}
    
    return {"cabinet_id": cabinet_id, "components": cabinet.internal_layout}


@router.post("/{cabinet_id}/layout")
async def save_cabinet_layout(
    cabinet_id: str,
    layout_data: dict,
    db: Session = Depends(get_db)
):
    """
    Сохранить новую компоновку шкафа.
    """
    try:
        cabinet_uuid = uuid.UUID(cabinet_id)
    except ValueError:
        raise HTTPException(
            status_code=400, 
            detail="Неверный формат ID. Ожидается UUID."
        )
    
    cabinet = db.query(models.CabinetConfiguration).filter(
        models.CabinetConfiguration.id == cabinet_uuid
    ).first()
    
    if not cabinet:
        raise HTTPException(status_code=404, detail="Конфигурация шкафа не найдена")
    
    # Базовая валидация
    if "components" not in layout_data:
        raise HTTPException(
            status_code=400,
            detail="Отсутствует поле 'components' в данных"
        )
    
    # Сохраняем компоновку в БД
    cabinet.internal_layout = layout_data.get("components", [])
    db.commit()
    
    return {"success": True, "message": "Компоновка успешно сохранена"}