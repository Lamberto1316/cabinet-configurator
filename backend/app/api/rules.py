# backend/app/api/rules.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID

from app.core.database import get_db
from app.models import ValidationRule
from app.schemas.rule_schemas import (
    RuleCreate, RuleRead, RuleUpdate,
    ValidationRequest, ValidationResult
)

router = APIRouter(prefix="/rules", tags=["rules"])

@router.get("/", response_model=List[RuleRead])
async def get_rules(db: Session = Depends(get_db)):
    """
    Получить список всех правил валидации
    """
    rules = db.query(ValidationRule).filter(ValidationRule.is_active == True).all()
    return rules

@router.get("/{rule_id}", response_model=RuleRead)
async def get_rule(rule_id: UUID, db: Session = Depends(get_db)):
    """
    Получить правило по ID
    """
    rule = db.query(ValidationRule).filter(ValidationRule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Правило не найдено")
    return rule

@router.post("/", response_model=RuleRead)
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

@router.put("/{rule_id}", response_model=RuleRead)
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

@router.post("/validate", response_model=ValidationResult)
async def validate_configuration(request: ValidationRequest, db: Session = Depends(get_db)):
    """
    Валидировать конфигурацию
    """
    # Здесь будет логика валидации
    # Пока возвращаем заглушку
    
    return ValidationResult(
        is_valid=True,
        errors=[],
        warnings=[],
        suggestions=[],
        total_price=0.0,
        executed_rules=[]
    )