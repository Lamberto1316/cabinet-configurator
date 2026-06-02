"""
API для работы со сборками (установками) шкафов
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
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
    Добавить шкаф в сборку.
    
    Принимает:
    - component_id: ID компонента из таблицы components (для палитры)
    - cabinet_id: ID существующей конфигурации (для обратной совместимости)
    """
    logger.info(f"Добавление шкафа в сборку {assembly_id}: {request.dict()}")
    
    # Проверяем, что передан хотя бы один ID
    if not request.cabinet_id and not request.component_id:
        raise HTTPException(
            status_code=400,
            detail="Требуется cabinet_id или component_id"
        )
    
    # Находим сборку
    assembly = db.query(CabinetAssembly).filter(CabinetAssembly.id == assembly_id).first()
    if not assembly:
        raise HTTPException(status_code=404, detail="Сборка не найдена")
    
    cabinet_config = None
    cabinet_id = None
    component_name = "Шкаф"
    
    # СЦЕНАРИЙ 1: Создание конфигурации из компонента (из таблицы components)
    if request.component_id:
        logger.info(f"Поиск компонента в таблице components: {request.component_id}")
        
        # Ищем в таблице components - УБИРАЕМ depth_mm!
        result = db.execute(
            text("""
                SELECT id, name, component_type, category, 
                       width_mm, height_mm, price,
                       svg_file
                FROM components 
                WHERE id = :id AND component_type = 'enclosure'
            """),
            {"id": request.component_id}
        )
        row = result.fetchone()
        
        if not row:
            # Проверяем, может быть это cabinet_components?
            logger.warning(f"Компонент не найден в components, пробуем cabinet_components...")
            
            result2 = db.execute(
                text("""
                    SELECT id, name, category, 
                           (bounding_box->>'width')::int as width_mm,
                           (bounding_box->>'height')::int as height_mm,
                           (bounding_box->>'depth')::int as depth_mm,
                           price, model_3d_path as svg_file
                    FROM cabinet_components 
                    WHERE id = :id AND category = 'base_cabinet'
                """),
                {"id": request.component_id}
            )
            row = result2.fetchone()
            
            if not row:
                raise HTTPException(
                    status_code=404, 
                    detail=f"Компонент-оболочка с ID {request.component_id} не найден ни в components, ни в cabinet_components"
                )
        
        row_dict = dict(row._mapping)
        logger.info(f"✅ Найден компонент: {row_dict.get('name')}")
        
        # Получаем размеры - для components может не быть depth_mm
        width_mm = row_dict.get('width_mm', 800)
        height_mm = row_dict.get('height_mm', 2000)
        depth_mm = row_dict.get('depth_mm', 400)  # Если нет, используем 400
        price = float(row_dict.get('price', 0))
        
        # Определяем тип оболочки из имени
        name = row_dict.get('name', '')
        shell_type = None
        if 'ЩО-70' in name or 'ЩО70' in name or 'SHCH70' in name.upper():
            shell_type = 'scho70'
        elif 'ВРУ-1' in name or 'VRU-1' in name.upper():
            shell_type = 'vru1'
        elif 'АМПЕР-С' in name.upper():
            shell_type = 'amper_s'
        elif 'АМПЕР-К' in name.upper():
            shell_type = 'amper_k'
        elif 'АМПЕР-MMC' in name.upper():
            shell_type = 'amper_mmc'
        
        # Создаем конфигурацию шкафа
        cabinet_config = CabinetConfiguration(
            name=f"{row_dict.get('name', 'Шкаф')}",
            shell_type=shell_type,
            width=width_mm,
            height=height_mm,
            depth=depth_mm,
            total_price=price,
            assembly_id=assembly_id,
            position_in_assembly=request.position.dict()
        )
        
        db.add(cabinet_config)
        db.flush()
        
        cabinet_id = cabinet_config.id
        component_name = row_dict.get('name', 'Шкаф')
        
        logger.info(f"✅ Создана конфигурация: {cabinet_id}")
    
    # СЦЕНАРИЙ 2: Использование существующей конфигурации
    elif request.cabinet_id:
        cabinet_id = request.cabinet_id
        cabinet_config = db.query(CabinetConfiguration).filter(
            CabinetConfiguration.id == cabinet_id
        ).first()
        
        if not cabinet_config:
            raise HTTPException(status_code=404, detail="Конфигурация шкафа не найдена")
        
        cabinet_config.assembly_id = assembly_id
        cabinet_config.position_in_assembly = request.position.dict()
        
        component_name = cabinet_config.name
        logger.info(f"✅ Использование существующей конфигурации: {cabinet_id}")
    
    # Обновляем список шкафов в сборке
    if assembly.cabinets_list is None:
        assembly.cabinets_list = []
    
    # Проверяем, нет ли уже такого шкафа
    existing = [c for c in assembly.cabinets_list if c.get("cabinet_id") == str(cabinet_id)]
    if not existing:
        assembly.cabinets_list.append({
            "cabinet_id": str(cabinet_id),
            "position": request.position.dict()
        })
    
    # Пересчитываем общую стоимость
    assembly.total_price = (assembly.total_price or 0) + (cabinet_config.total_price or 0)
    
    db.commit()
    db.refresh(assembly)
    db.refresh(cabinet_config)
    
    logger.info(f"✅ Шкаф '{component_name}' успешно добавлен в сборку '{assembly.name}'")
    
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

@router.post("/{assembly_id}/add-from-palette")
async def add_enclosure_from_palette(
    assembly_id: UUID,
    request: dict,
    db: Session = Depends(get_db)
):
    """
    Добавить оболочку из палитры в сборку.
    Ожидает: {"component_id": "uuid", "position": {"x": 0, "y": 0, "rotation": 0}}
    """
    component_id = request.get("component_id")
    position = request.get("position", {"x": 0, "y": 0, "rotation": 0})
    
    if not component_id:
        raise HTTPException(status_code=400, detail="component_id обязателен")
    
    # Создаем объект запроса для переиспользования
    from app.schemas.assembly_schemas import AddCabinetToAssemblyRequest, CabinetPosition
    
    cabinet_request = AddCabinetToAssemblyRequest(
        component_id=component_id,
        position=CabinetPosition(**position)
    )
    
    return await add_cabinet_to_assembly(assembly_id, cabinet_request, db)