"""
API для работы со сборками (установками) шкафов
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID
import logging

from app.core.database import get_db
from app.models import CabinetAssembly, CabinetConfiguration, CabinetComponent  # ИЗМЕНИЛИ ИМПОРТ!
from app.rules.engine import get_rule_engine
from app.schemas.assembly_schemas import (
    AssemblyCreate, AssemblyUpdate, AssemblyOut,
    AssemblyWithCabinets, CabinetPosition, AddCabinetToAssemblyRequest,
    AddCabinetToAssemblyResponse
)
from app.schemas.position_schemas import PositionUpdate, PositionResponse

router = APIRouter(prefix="/assemblies", tags=["assemblies"])
logger = logging.getLogger(__name__)

@router.get("/", response_model=List[AssemblyOut])
async def get_assemblies(
    skip: int = 0,
    limit: int = 100,
    shell_type: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Получить список сборок"""
    query = db.query(CabinetAssembly)
    
    if shell_type:
        # Фильтрация по типу оболочки
        query = query.filter(CabinetAssembly.shell_type == shell_type)
    
    assemblies = query.offset(skip).limit(limit).all()
    
    # Преобразуем в схему с подсчетом шкафов
    result = []
    for assembly in assemblies:
        assembly_out = AssemblyOut.from_orm(assembly)
        assembly_out.cabinet_count = len(assembly.cabinet_configurations) if assembly.cabinet_configurations else 0
        result.append(assembly_out)
    
    return result

@router.get("/{assembly_id}", response_model=AssemblyWithCabinets)
async def get_assembly(assembly_id: UUID, db: Session = Depends(get_db)):
    """Получить сборку по ID с вложенными шкафами"""
    assembly = db.query(CabinetAssembly).filter(CabinetAssembly.id == assembly_id).first()
    if not assembly:
        raise HTTPException(status_code=404, detail="Сборка не найдена")
    
    return AssemblyWithCabinets.from_orm_with_cabinets(assembly)

@router.post("/", response_model=AssemblyOut)
async def create_assembly(
    assembly_data: AssemblyCreate,
    db: Session = Depends(get_db)
):
    """Создать новую сборку"""
    # Проверяем уникальность имени
    existing = db.query(CabinetAssembly).filter(
        CabinetAssembly.name == assembly_data.name
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"Сборка с именем '{assembly_data.name}' уже существует"
        )
    
    assembly = CabinetAssembly(**assembly_data.dict())
    db.add(assembly)
    db.commit()
    db.refresh(assembly)
    
    return AssemblyOut.from_orm(assembly)

@router.post("/{assembly_id}/cabinets", response_model=AddCabinetToAssemblyResponse)
async def add_cabinet_to_assembly(
    assembly_id: UUID,
    request: AddCabinetToAssemblyRequest,
    db: Session = Depends(get_db)
):
    """
    Добавить шкаф в сборку с проверкой правил.
    
    Принимает:
    - cabinet_id: добавить существующую конфигурацию шкафа
    - component_id: создать новую конфигурацию из компонента-оболочки и добавить
    
    Ключевое правило: тип оболочки должен быть одинаковым
    """
    logger.info(f"Добавление шкафа в сборку {assembly_id}: {request.dict()}")
    
    # Получаем движок правил
    rule_engine = get_rule_engine(db)
    
    # Находим сборку
    assembly = db.query(CabinetAssembly).filter(CabinetAssembly.id == assembly_id).first()
    if not assembly:
        raise HTTPException(status_code=404, detail="Сборка не найдена")
    
    cabinet_config = None
    cabinet_id = None
    component = None
    
    # СЦЕНАРИЙ 1: Создание конфигурации из компонента
    if request.component_id:
        logger.info(f"Создание конфигурации из компонента {request.component_id}")
        
        # Находим компонент (должен быть оболочкой - base_cabinet)
        component = db.query(CabinetComponent).filter(
            CabinetComponent.id == request.component_id,
            CabinetComponent.category == "base_cabinet"  # Ищем базовые шкафы
        ).first()
        
        if not component:
            raise HTTPException(
                status_code=404, 
                detail="Базовый шкаф (оболочка) не найден. Компонент должен иметь category='base_cabinet'"
            )
        
        # Проверяем тип оболочки (если у сборки уже есть тип)
        if assembly.shell_type:
            # Получаем тип оболочки из компонента
            component_shell_type = component.shell_type
            if component_shell_type and component_shell_type != assembly.shell_type:
                raise HTTPException(
                    status_code=400,
                    detail=f"Тип оболочки '{component_shell_type}' не совпадает с типом сборки '{assembly.shell_type}'"
                )
        
        # Создаем конфигурацию шкафа на основе компонента
        cabinet_config = CabinetConfiguration(
            name=f"{component.name} Конфигурация",
            shell_type=component.shell_type,
            width=600,  # Стандартная ширина
            height=2000,  # Стандартная высота
            depth=400,  # Стандартная глубина
            total_price=component.price if component.price else 0
        )
        
        # Связываем компонент с конфигурацией через связующую таблицу
        db.add(cabinet_config)
        db.flush()  # Получаем ID, но не коммитим
        
        # Создаем связь в configuration_components
        from app.models import ConfigurationComponent
        config_component = ConfigurationComponent(
            configuration_id=cabinet_config.id,
            component_id=request.component_id,
            quantity=1
        )
        db.add(config_component)
        
        cabinet_id = cabinet_config.id
        logger.info(f"Создана конфигурация: {cabinet_id} из компонента {component.name}")
    
    # СЦЕНАРИЙ 2: Использование существующей конфигурации
    elif request.cabinet_id:
        cabinet_id = request.cabinet_id
        cabinet_config = db.query(CabinetConfiguration).filter(
            CabinetConfiguration.id == cabinet_id
        ).first()
        
        if not cabinet_config:
            raise HTTPException(status_code=404, detail="Конфигурация шкафа не найдена")
        
        logger.info(f"Использование существующей конфигурации: {cabinet_id}")
        
        # Проверяем тип оболочки
        if assembly.shell_type and cabinet_config.shell_type:
            if cabinet_config.shell_type != assembly.shell_type:
                raise HTTPException(
                    status_code=400,
                    detail=f"Тип оболочки шкафа '{cabinet_config.shell_type}' не совпадает с типом сборки '{assembly.shell_type}'"
                )
    
    # ВАЛИДАЦИЯ через движок правил
    validation_result = rule_engine.validate_assembly_addition(
        assembly_id=assembly_id,
        cabinet_id=cabinet_id,
        position=request.position.dict()
    )
    
    if not validation_result.is_valid:
        error_detail = validation_result.errors[0]["message"]
        logger.warning(f"Валидация не пройдена: {error_detail}")
        
        # Откатываем создание конфигурации если нужно
        if request.component_id and cabinet_config:
            db.rollback()
        
        raise HTTPException(
            status_code=400,
            detail=error_detail
        )
    
    try:
        # Настраиваем связь сборка-конфигурация
        cabinet_config.assembly_id = assembly_id
        cabinet_config.position_in_assembly = request.position.dict()
        
        # Если сборка пустая, устанавливаем её тип оболочки из первого шкафа
        if not assembly.shell_type and cabinet_config.shell_type:
            assembly.shell_type = cabinet_config.shell_type
        
        # Обновляем список шкафов в сборке
        if assembly.cabinets_list is None:
            assembly.cabinets_list = []
        
        assembly.cabinets_list.append({
            "cabinet_id": str(cabinet_id),
            "position": request.position.dict()
        })
        
        # Пересчитываем общую стоимость
        assembly.total_price = (assembly.total_price or 0) + (cabinet_config.total_price or 0)
        
        db.commit()
        db.refresh(assembly)
        db.refresh(cabinet_config)
        
        # Получаем имя для ответа
        if component:
            component_name = component.name
        else:
            # Пытаемся получить имя из связанного компонента
            config_components = db.query(ConfigurationComponent).filter(
                ConfigurationComponent.configuration_id == cabinet_id,
                ConfigurationComponent.component_id.isnot(None)
            ).first()
            
            if config_components:
                comp = db.query(CabinetComponent).filter(
                    CabinetComponent.id == config_components.component_id
                ).first()
                component_name = comp.name if comp else cabinet_config.name
            else:
                component_name = cabinet_config.name
        
        logger.info(f"Шкаф '{component_name}' успешно добавлен в сборку '{assembly.name}'")
        
        return AddCabinetToAssemblyResponse(
            message=f"Шкаф '{component_name}' добавлен в сборку '{assembly.name}'",
            assembly_id=assembly_id,
            cabinet_config_id=cabinet_id,
            cabinet_id=cabinet_id,
            component_id=request.component_id,
            name=cabinet_config.name,
            shell_type=cabinet_config.shell_type,
            position=request.position.dict(),
            total_cabinets=len(assembly.cabinets_list)
        )
        
    except Exception as e:
        db.rollback()
        logger.error(f"Ошибка добавления шкафа: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Ошибка при добавлении шкафа: {str(e)}"
        )

@router.put("/{assembly_id}/cabinets/{cabinet_id}/position", response_model=PositionResponse)
async def update_cabinet_position(
    assembly_id: UUID,
    cabinet_id: UUID,
    position: PositionUpdate,
    db: Session = Depends(get_db)
):
    """
    Обновить позицию шкафа в сборке (Drag&Drop)
    
    - **assembly_id**: ID сборки
    - **cabinet_id**: ID шкафа (CabinetConfiguration.id)
    - **position**: Новые координаты {x, y, rotation} в мм
    """
    logger.info(f"Обновление позиции шкафа {cabinet_id} в сборке {assembly_id}: {position.dict()}")
    
    # Находим сборку и шкаф
    assembly = db.query(CabinetAssembly).filter(CabinetAssembly.id == assembly_id).first()
    cabinet = db.query(CabinetConfiguration).filter(CabinetConfiguration.id == cabinet_id).first()
    
    if not assembly or not cabinet:
        raise HTTPException(status_code=404, detail="Сборка или шкаф не найдены")
    
    # Проверяем, что шкаф принадлежит этой сборке
    if cabinet.assembly_id != assembly_id:
        raise HTTPException(
            status_code=400,
            detail=f"Шкаф {cabinet_id} не принадлежит сборке {assembly_id}"
        )
    
    try:
        # Обновляем позицию шкафа в поле position_in_assembly
        cabinet.position_in_assembly = position.dict()
        
        # Также обновляем позицию в списке сборки (если используется)
        if assembly.cabinets_list:
            for item in assembly.cabinets_list:
                if item.get("cabinet_id") == str(cabinet_id):
                    item["position"] = position.dict()
                    break
        
        db.commit()
        db.refresh(cabinet)
        
        logger.info(f"Позиция шкафа '{cabinet.name}' обновлена: {position.dict()}")
        
        return PositionResponse(**position.dict())
        
    except Exception as e:
        db.rollback()
        logger.error(f"Ошибка обновления позиции: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Ошибка при обновлении позиции: {str(e)}"
        )

@router.delete("/{assembly_id}/cabinets/{cabinet_id}")
async def remove_cabinet_from_assembly(
    assembly_id: UUID,
    cabinet_id: UUID,
    db: Session = Depends(get_db)
):
    """Удалить шкаф из сборки"""
    assembly = db.query(CabinetAssembly).filter(CabinetAssembly.id == assembly_id).first()
    cabinet = db.query(CabinetConfiguration).filter(CabinetConfiguration.id == cabinet_id).first()
    
    if not assembly or not cabinet:
        raise HTTPException(status_code=404, detail="Сборка или шкаф не найдены")
    
    if cabinet.assembly_id != assembly_id:
        raise HTTPException(status_code=400, detail="Шкаф не принадлежит этой сборке")
    
    # Удаляем связь
    cabinet.assembly_id = None
    cabinet.position_in_assembly = None
    
    # Обновляем список в сборке
    if assembly.cabinets_list:
        assembly.cabinets_list = [
            item for item in assembly.cabinets_list 
            if item.get("cabinet_id") != str(cabinet_id)
        ]
    
    # Обновляем стоимость
    assembly.total_price = max(0, (assembly.total_price or 0) - (cabinet.total_price or 0))
    
    db.commit()
    
    return {"message": f"Шкаф удален из сборки"}

@router.get("/{assembly_id}/validate")
async def validate_assembly(
    assembly_id: UUID,
    db: Session = Depends(get_db)
):
    """Проверить сборку на соответствие бизнес-правилам"""
    rule_engine = get_rule_engine(db)
    
    # Полная проверка сборки
    assembly = db.query(CabinetAssembly).filter(CabinetAssembly.id == assembly_id).first()
    if not assembly:
        raise HTTPException(status_code=404, detail="Сборка не найдена")
    
    # Проверяем целостность (все шкафы одного типа)
    completeness_result = rule_engine.validate_assembly_completeness(assembly_id)
    
    return {
        "assembly_id": str(assembly_id),
        "assembly_name": assembly.name,
        "shell_type": assembly.shell_type if assembly.shell_type else None,
        "total_cabinets": len(assembly.cabinet_configurations or []),
        "validation": completeness_result,
        "total_price": assembly.total_price or 0
    }