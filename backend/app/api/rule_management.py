# backend/app/api/rule_management.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID

from app.core.database import get_db
from app.models import ValidationRule
from app.schemas.rule_schemas import (
    RuleCreate, RuleRead, RuleUpdate, RuleOut
)

router = APIRouter(prefix="/rules", tags=["rule_management"])

@router.get("/", response_model=List[RuleOut])
async def get_rules(
    category: Optional[str] = None,
    is_active: Optional[bool] = True,
    db: Session = Depends(get_db)
):
    """
    Получить список всех правил с фильтрацией
    """
    query = db.query(ValidationRule)
    
    if is_active is not None:
        query = query.filter(ValidationRule.is_active == is_active)
    
    if category:
        query = query.filter(ValidationRule.category == category)
    
    rules = query.order_by(ValidationRule.priority, ValidationRule.rule_code).all()
    return rules

@router.get("/{rule_id}", response_model=RuleOut)
async def get_rule(rule_id: UUID, db: Session = Depends(get_db)):
    """
    Получить правило по ID
    """
    rule = db.query(ValidationRule).filter(ValidationRule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Правило не найдено")
    return rule

@router.post("/", response_model=RuleOut)
async def create_rule(rule_data: RuleCreate, db: Session = Depends(get_db)):
    """
    Создать новое правило валидации
    """
    # Проверяем уникальность кода правила
    existing = db.query(ValidationRule).filter(
        ValidationRule.rule_code == rule_data.rule_code
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"Правило с кодом {rule_data.rule_code} уже существует"
        )
    
    rule = ValidationRule(**rule_data.dict())
    db.add(rule)
    db.commit()
    db.refresh(rule)
    return rule

@router.put("/{rule_id}", response_model=RuleOut)
async def update_rule(
    rule_id: UUID,
    rule_data: RuleUpdate,
    db: Session = Depends(get_db)
):
    """
    Обновить правило валидации
    """
    rule = db.query(ValidationRule).filter(ValidationRule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Правило не найдено")
    
    update_data = rule_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(rule, field, value)
    
    db.commit()
    db.refresh(rule)
    return rule

@router.delete("/{rule_id}")
async def delete_rule(rule_id: UUID, db: Session = Depends(get_db)):
    """
    Удалить правило (мягкое удаление - деактивация)
    """
    rule = db.query(ValidationRule).filter(ValidationRule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Правило не найдено")
    
    rule.is_active = False
    db.commit()
    return {"message": f"Правило {rule.rule_code} деактивировано"}

@router.post("/{rule_id}/activate")
async def activate_rule(rule_id: UUID, db: Session = Depends(get_db)):
    """
    Активировать правило
    """
    rule = db.query(ValidationRule).filter(ValidationRule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Правило не найдено")
    
    rule.is_active = True
    db.commit()
    return {"message": f"Правило {rule.rule_code} активировано"}

@router.get("/categories/list", response_model=List[str])
async def get_rule_categories(db: Session = Depends(get_db)):
    """
    Получить список всех категорий правил
    """
    categories = db.query(ValidationRule.category).distinct().all()
    return [category[0] for category in categories if category[0]]