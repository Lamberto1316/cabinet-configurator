"""
Движок выполнения бизнес-правил валидации
"""
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from uuid import UUID
import logging

from app.models import CabinetAssembly, CabinetConfiguration, ValidationRule
from app.models import ShellTypeEnum  # Импорт Enum
from app.schemas.rule_schemas import ValidationResult, ValidationRequest

logger = logging.getLogger(__name__)

class RuleEngine:
    """Движок для выполнения бизнес-правил"""
    
    def __init__(self, db: Session):
        self.db = db
        self._rules_cache = None
    
    def get_active_rules(self, category: str = None) -> List[ValidationRule]:
        """Получить активные правила (с кэшированием)"""
        if self._rules_cache is None:
            query = self.db.query(ValidationRule).filter(ValidationRule.is_active == True)
            if category:
                query = query.filter(ValidationRule.category == category)
            self._rules_cache = query.order_by(ValidationRule.priority).all()
        return self._rules_cache
    
    def validate_assembly_addition(
        self, 
        assembly_id: UUID, 
        cabinet_id: UUID,
        position: Optional[Dict[str, Any]] = None
    ) -> ValidationResult:
        """
        Валидация при добавлении шкафа в установку
        Основное правило: тип оболочки должен быть одинаковым
        """
        logger.info(f"Валидация добавления шкафа {cabinet_id} в сборку {assembly_id}")
        
        # Получаем данные
        assembly = self.db.query(CabinetAssembly).filter(CabinetAssembly.id == assembly_id).first()
        cabinet = self.db.query(CabinetConfiguration).filter(CabinetConfiguration.id == cabinet_id).first()
        
        if not assembly:
            return ValidationResult(
                is_valid=False,
                errors=[{"rule_code": "ASSM001", "message": "Сборка не найдена"}]
            )
        
        if not cabinet:
            return ValidationResult(
                is_valid=False,
                errors=[{"rule_code": "ASSM001", "message": "Шкаф не найден"}]
            )
        
        # Проверяем, что у шкафа указан тип оболочки
        if cabinet.shell_type is None:
            return ValidationResult(
                is_valid=False,
                errors=[{
                    "rule_code": "ASSM001", 
                    "message": f"У шкафа '{cabinet.name}' не указан тип оболочки"
                }]
            )
        
        # Получаем все шкафы в сборке
        existing_cabinets = assembly.cabinet_configurations
        
        # ПРАВИЛО 1: Если сборка пустая, проверяем соответствие типу сборки
        if not existing_cabinets:
            if assembly.shell_type and cabinet.shell_type != assembly.shell_type:
                return ValidationResult(
                    is_valid=False,
                    errors=[{
                        "rule_code": "ASSM001",
                        "message": f"Тип оболочки шкафа '{cabinet.shell_type}' не соответствует типу сборки '{assembly.shell_type}'",
                        "details": {
                            "expected_shell_type": assembly.shell_type,
                            "actual_shell_type": cabinet.shell_type,
                            "assembly_id": str(assembly_id),
                            "cabinet_id": str(cabinet_id)
                        }
                    }]
                )
            
            # Если у сборки не задан тип, устанавливаем его из первого шкафа
            if not assembly.shell_type:
                assembly.shell_type = cabinet.shell_type
                self.db.commit()
            
            return ValidationResult(is_valid=True)
        
        # ПРАВИЛО 2: Если в сборке уже есть шкафы, проверяем соответствие первому шкафу
        first_cabinet_shell_type = existing_cabinets[0].shell_type
        
        if cabinet.shell_type != first_cabinet_shell_type:
            return ValidationResult(
                is_valid=False,
                errors=[{
                    "rule_code": "ASSM001",
                    "message": f"Тип оболочки шкафа '{cabinet.shell_type}' не соответствует типу сборки '{first_cabinet_shell_type}'",
                    "details": {
                        "expected_shell_type": first_cabinet_shell_type,
                        "actual_shell_type": cabinet.shell_type,
                        "assembly_name": assembly.name,
                        "cabinet_name": cabinet.name,
                        "existing_shell_types": [cab.shell_type for cab in existing_cabinets]
                    }
                }]
            )
        
        return ValidationResult(is_valid=True)
    
    def validate_assembly_completeness(self, assembly_id: UUID) -> ValidationResult:
        """Проверка целостности сборки (все шкафы одного типа)"""
        assembly = self.db.query(CabinetAssembly).filter(CabinetAssembly.id == assembly_id).first()
        if not assembly:
            return ValidationResult(is_valid=False, errors=[{"message": "Сборка не найдена"}])
        
        cabinets = assembly.cabinet_configurations
        if not cabinets:
            return ValidationResult(is_valid=True)
        
        # Проверяем, что все типы оболочек одинаковы
        shell_types = set(cab.shell_type for cab in cabinets if cab.shell_type)
        
        if len(shell_types) > 1:
            shell_type_values = [st.value for st in shell_types]
            return ValidationResult(
                is_valid=False,
                errors=[{
                    "rule_code": "ASSM002",
                    "message": f"В сборке обнаружены разные типы оболочек: {', '.join(shell_type_values)}",
                    "details": {
                        "assembly_name": assembly.name,
                        "detected_shell_types": shell_type_values,
                        "cabinet_count": len(cabinets)
                    }
                }]
            )
        
        return ValidationResult(is_valid=True)
    
    def validate_configuration(self, request: ValidationRequest) -> ValidationResult:
        """Общая валидация конфигурации"""
        # Здесь можно добавить другие проверки
        return ValidationResult(is_valid=True)

# Синглтон для быстрого доступа
_rule_engine_instance = None

def get_rule_engine(db: Session) -> RuleEngine:
    """Фабрика для получения движка правил"""
    global _rule_engine_instance
    if _rule_engine_instance is None:
        _rule_engine_instance = RuleEngine(db)
    return _rule_engine_instance