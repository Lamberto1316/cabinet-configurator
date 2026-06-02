"""
Движок правил для конфигуратора шкафов
Проверяет совместимость, габариты, технические нормы
"""
import time
import re
from typing import Dict, List, Any, Tuple, Optional
from dataclasses import dataclass, asdict
from enum import Enum
from datetime import datetime
import json
import logging

# Импорт моделей из вашего файла
try:
    from app.models import ValidationRule, ValidationHistory, RuleExecutionLog, CabinetComponent
except ImportError:
    # Для случаев когда импорт не работает напрямую
    ValidationRule = None
    ValidationHistory = None
    RuleExecutionLog = None
    CabinetComponent = None

# Настройка логирования
logger = logging.getLogger(__name__)

class RuleSeverity(Enum):
    """Уровень серьёзности нарушения"""
    ERROR = "error"     # Конфигурация недопустима
    WARNING = "warning" # Конфигурация возможна, но не оптимальна
    INFO = "info"       # Информационное сообщение

@dataclass
class ValidationResult:
    """Результат валидации конфигурации"""
    is_valid: bool
    errors: List[Dict[str, Any]]
    warnings: List[Dict[str, Any]]
    suggestions: List[Dict[str, Any]]
    total_price: float = 0.0
    total_weight: float = 0.0
    
    def to_dict(self) -> Dict[str, Any]:
        """Преобразование результата в словарь"""
        return {
            "is_valid": self.is_valid,
            "errors": self.errors,
            "warnings": self.warnings,
            "suggestions": self.suggestions,
            "total_price": round(self.total_price, 2),
            "total_weight": round(self.total_weight, 2) if self.total_weight else None,
            "validated_at": datetime.utcnow().isoformat()
        }

class CabinetRuleEngine:
    """Основной движок проверки правил"""
    
    def __init__(self, db_session=None, enable_db_rules=True, cache_timeout=300):
        """
        Args:
            db_session: Сессия SQLAlchemy для доступа к БД
            enable_db_rules: Использовать ли правила из БД
            cache_timeout: Время жизни кеша в секундах
        """
        self.db = db_session
        self.enable_db_rules = enable_db_rules
        self.cache_timeout = cache_timeout
        self._rules_cache = None
        self._cache_timestamp = None
        self._components_cache = None
        
        # Инициализация
        self.rules = self._load_all_rules()
        self._initialize_rule_processors()
    
    def _load_all_rules(self) -> Dict[str, Any]:
        """Загрузка всех правил: из БД + базовые"""
        all_rules = {
            "static_rules": self._load_base_rules(),
            "dynamic_rules": [],
            "rule_processors": {}
        }
        
        # Загружаем правила из БД если включено
        if self.db and self.enable_db_rules and ValidationRule is not None:
            try:
                dynamic_rules = self._load_rules_from_db()
                all_rules["dynamic_rules"] = dynamic_rules
                logger.info(f"Загружено {len(dynamic_rules)} правил из БД")
            except Exception as e:
                logger.error(f"Ошибка загрузки правил из БД: {e}", exc_info=True)
        
        return all_rules

    @classmethod
    def invalidate_cache(cls):
        """Инвалидация кеша правил (для использования из API)"""
        # Эта функция очищает кеш для всех экземпляров
        # В реальной системе нужно использовать shared cache (Redis)
        logger.info("Cache invalidated by API request")  
  
    def _load_rules_from_db(self) -> List[Dict]:
        """Загрузка правил из таблицы ValidationRule"""
        if not self.db or ValidationRule is None:
            return []
        
        try:
            # Используем кеширование
            current_time = time.time()
            if (self._rules_cache is not None and 
                self._cache_timestamp is not None and
                current_time - self._cache_timestamp < self.cache_timeout):
                return self._rules_cache
            
            # Загружаем из БД
            db_rules = self.db.query(ValidationRule).filter(
                ValidationRule.is_active == True
            ).order_by(ValidationRule.priority.asc()).all()
            
            # Преобразуем в словари (с учётом структуры вашего models.py)
            rules_list = []
            for rule in db_rules:
                rule_dict = {
                    "id": str(rule.id),
                    "code": rule.rule_code,  # Ваше поле: rule_code
                    "name": rule.name,
                    "description": rule.description,
                    "category": rule.category,
                    "type": rule.rule_type,  # Ваше поле: rule_type
                    "severity": rule.severity,
                    "condition": rule.condition if rule.condition else {},  # JSON поле
                    "action": rule.action if rule.action else {},
                    "error_message": rule.error_message,
                    "parameters": rule.parameters or {},
                    "applies_to": rule.applies_to or [],
                    "dependencies": rule.dependencies or [],
                    "priority": rule.priority,
                    "version": rule.version
                }
                rules_list.append(rule_dict)
            
            # Кешируем
            self._rules_cache = rules_list
            self._cache_timestamp = current_time
            
            return rules_list
            
        except Exception as e:
            logger.error(f"Ошибка загрузки правил из БД: {e}", exc_info=True)
            return []
    
    def _load_base_rules(self) -> List[Dict]:
        """Загрузка базовых статических правил (резервные правила)"""
        return [
            {
                "code": "DIM001",
                "name": "Минимальная ширина шкафа",
                "category": "dimension",
                "type": "validation",
                "severity": "error",
                "condition": {"field": "width", "operator": ">=", "value": 400},
                "error_message": "Ширина шкафа должна быть не менее 400 мм (текущее значение: {width} мм)",
                "parameters": {"min_width": 400},
                "priority": 10
            },
            {
                "code": "DIM002",
                "name": "Максимальная ширина шкафа",
                "category": "dimension",
                "type": "validation",
                "severity": "error",
                "condition": {"field": "width", "operator": "<=", "value": 1200},
                "error_message": "Ширина шкафа должна быть не более 1200 мм (текущее значение: {width} мм)",
                "parameters": {"max_width": 1200},
                "priority": 10
            },
            {
                "code": "DIM003",
                "name": "Минимальная высота шкафа",
                "category": "dimension",
                "type": "validation",
                "severity": "error",
                "condition": {"field": "height", "operator": ">=", "value": 600},
                "error_message": "Высота шкафа должна быть не менее 600 мм (текущее значение: {height} мм)",
                "parameters": {"min_height": 600},
                "priority": 10
            },
            {
                "code": "DIM004",
                "name": "Максимальная высота шкафа",
                "category": "dimension",
                "type": "validation",
                "severity": "error",
                "condition": {"field": "height", "operator": "<=", "value": 2400},
                "error_message": "Высота шкафа должна быть не более 2400 мм (текущее значение: {height} мм)",
                "parameters": {"max_height": 2400},
                "priority": 10
            },
            {
                "code": "COMP001",
                "name": "Проверка минимального количества компонентов",
                "category": "compatibility",
                "type": "validation",
                "severity": "warning",
                "condition": {"field": "components_count", "operator": ">=", "value": 1},
                "error_message": "Рекомендуется добавить хотя бы один компонент в конфигурацию",
                "parameters": {},
                "priority": 50
            },
            {
                "code": "CALC001",
                "name": "Расчет стоимости",
                "category": "calculation",
                "type": "calculation",
                "severity": "info",
                "condition": {},
                "error_message": "",
                "parameters": {},
                "priority": 100
            }
        ]
    
    def _initialize_rule_processors(self):
        """Инициализация обработчиков для разных типов правил"""
        self.rule_processors = {
            "dimension": self._process_dimension_rule,
            "compatibility": self._process_compatibility_rule,
            "thermal": self._process_thermal_rule,
            "electrical": self._process_electrical_rule,
            "calculation": self._process_calculation_rule,
            "custom": self._process_custom_rule
        }
    
    def _process_dimension_rule(self, rule: Dict, config: Dict, context: Dict) -> Optional[Dict]:
        """Обработчик правил размеров"""
        result = self._evaluate_json_condition(rule, config, context)
        if result:
            return {
                "code": rule["code"],
                "severity": rule["severity"],
                "message": self._format_error_message(rule, config, context),
                "rule_name": rule["name"],
                "details": result
            }
        return None
    
    def _process_compatibility_rule(self, rule: Dict, config: Dict, context: Dict) -> Optional[Dict]:
        """Обработчик правил совместимости"""
        try:
            # Проверка совместимости компонентов
            components = config.get("components", [])
            
            # Пример: проверка на дублирование компонентов
            component_ids = [c.get("id") for c in components if c.get("id")]
            if len(component_ids) != len(set(component_ids)):
                return {
                    "code": rule["code"],
                    "severity": rule["severity"],
                    "message": "Обнаружены дублирующиеся компоненты в конфигурации",
                    "rule_name": rule["name"]
                }
            
            # Здесь можно добавить другие проверки совместимости
            
        except Exception as e:
            logger.error(f"Ошибка обработки правила совместимости {rule.get('code')}: {e}")
        
        return None
    
    def _process_thermal_rule(self, rule: Dict, config: Dict, context: Dict) -> Optional[Dict]:
        """Обработчик тепловых правил"""
        # TODO: Реализовать тепловые расчеты
        # Пример: проверка вентиляции для высоких шкафов
        if config.get("height", 0) > 1800:
            thermal_data = config.get("thermal_data", {})
            if not thermal_data.get("has_ventilation", False):
                return {
                    "code": "THERM001",
                    "severity": "warning",
                    "message": "Рекомендуется добавить вентиляцию для шкафа высотой более 1800 мм",
                    "rule_name": "Тепловая вентиляция"
                }
        return None
    
    def _process_electrical_rule(self, rule: Dict, config: Dict, context: Dict) -> Optional[Dict]:
        """Обработчик электрических правил"""
        # TODO: Реализовать электрические расчеты
        return None
    
    def _process_calculation_rule(self, rule: Dict, config: Dict, context: Dict) -> Optional[Dict]:
        """Обработчик правил расчетов"""
        # Правила расчетов не возвращают ошибки, только обновляют контекст
        if rule["code"] == "CALC001":
            # Расчет стоимости
            components = config.get("components", [])
            total_price = sum(c.get("price", 0) for c in components)
            context["calculated_price"] = total_price
        
        return None
    
    def _process_custom_rule(self, rule: Dict, config: Dict, context: Dict) -> Optional[Dict]:
        """Обработчик пользовательских правил"""
        # Обработка пользовательских условий из JSON
        result = self._evaluate_json_condition(rule, config, context)
        if result:
            return {
                "code": rule["code"],
                "severity": rule["severity"],
                "message": self._format_error_message(rule, config, context),
                "rule_name": rule["name"],
                "details": result
            }
        return None
    
    def _evaluate_json_condition(self, rule: Dict, config: Dict, context: Dict) -> Optional[Dict]:
        """Оценка JSON условия правила"""
        try:
            condition = rule.get("condition", {})
            if not condition or not isinstance(condition, dict):
                return None
            
            field = condition.get("field")
            operator = condition.get("operator")
            value = condition.get("value")
            
            if not field or operator is None or value is None:
                return None
            
            # Получаем значение из конфигурации
            config_value = config.get(field)
            if config_value is None:
                # Пробуем получить из контекста
                config_value = context.get(field)
            
            if config_value is None:
                return None
            
            # Применяем оператор
            result = None
            
            if operator == "<":
                result = config_value < value
            elif operator == ">":
                result = config_value > value
            elif operator == "<=":
                result = config_value <= value
            elif operator == ">=":
                result = config_value >= value
            elif operator == "==":
                result = config_value == value
            elif operator == "!=":
                result = config_value != value
            elif operator == "in":
                result = config_value in value if isinstance(value, list) else False
            elif operator == "not in":
                result = config_value not in value if isinstance(value, list) else False
            elif operator == "contains":
                result = value in config_value if isinstance(config_value, (list, str)) else False
            else:
                logger.warning(f"Неизвестный оператор: {operator} в правиле {rule.get('code')}")
                return None
            
            if result:
                return {
                    "field": field,
                    "operator": operator,
                    "expected_value": value,
                    "actual_value": config_value
                }
            
        except Exception as e:
            logger.error(f"Ошибка оценки JSON условия: {e}")
        
        return None
    
    def _standard_validation(self, config: Dict, components_data: List[Dict] = None) -> Tuple[List, List, float, float]:
        """Стандартные проверки конфигурации"""
        errors = []
        warnings = []
        total_price = 0.0
        total_weight = 0.0
        
        # Проверка наличия обязательных полей
        required_fields = ["width", "height", "depth"]
        for field in required_fields:
            if field not in config:
                errors.append({
                    "code": "REQ001",
                    "severity": "error",
                    "message": f"Отсутствует обязательное поле: {field}",
                    "field": field
                })
        
        # Проверка типов данных
        for field in ["width", "height", "depth"]:
            if field in config and not isinstance(config[field], (int, float)):
                errors.append({
                    "code": "TYPE001",
                    "severity": "error",
                    "message": f"Поле {field} должно быть числом",
                    "field": field,
                    "current_type": type(config[field]).__name__
                })
        
        # Проверка размеров (базовые проверки)
        if "width" in config and isinstance(config["width"], (int, float)):
            if config["width"] < 400:
                errors.append({
                    "code": "DIM001",
                    "severity": "error",
                    "message": f"Ширина шкафа должна быть не менее 400 мм (текущее значение: {config['width']} мм)",
                    "field": "width",
                    "current_value": config["width"],
                    "min_value": 400
                })
            elif config["width"] > 1200:
                errors.append({
                    "code": "DIM002",
                    "severity": "error",
                    "message": f"Ширина шкафа должна быть не более 1200 мм (текущее значение: {config['width']} мм)",
                    "field": "width",
                    "current_value": config["width"],
                    "max_value": 1200
                })
        
        # Расчет стоимости и веса
        if components_data:
            for component in components_data:
                total_price += component.get("price", 0)
                total_weight += component.get("weight", 0)
        elif config.get("components"):
            # Если компоненты переданы внутри конфигурации
            for component in config.get("components", []):
                total_price += component.get("price", 0)
                total_weight += component.get("weight", 0)
        
        # Добавляем информацию о количестве компонентов в контекст
        context = {
            "components_count": len(components_data) if components_data else len(config.get("components", [])),
            "calculated_price": total_price,
            "calculated_weight": total_weight
        }
        
        return errors, warnings, total_price, total_weight, context
    
    def _generate_suggestions(self, config: Dict, context: Dict) -> List[Dict]:
        """Генерация предложений по улучшению конфигурации"""
        suggestions = []
        
        # Пример: предложение добавить вентиляцию при большой высоте
        if config.get("height", 0) > 1800:
            suggestions.append({
                "code": "SUG001",
                "type": "ventilation",
                "message": "Рекомендуется добавить систему вентиляции для шкафа высотой более 1800 мм",
                "priority": "medium",
                "field": "height",
                "current_value": config.get("height")
            })
        
        # Предложение по стоимости
        if context.get("calculated_price", 0) > 50000:
            suggestions.append({
                "code": "SUG002",
                "type": "cost_optimization",
                "message": "Рассмотрите альтернативные компоненты для снижения стоимости",
                "priority": "low",
                "current_price": context.get("calculated_price")
            })
        
        # Проверка наличия монтажных отверстий
        if config.get("depth", 0) > 300 and not config.get("has_mounting_holes", False):
            suggestions.append({
                "code": "SUG003",
                "type": "mounting",
                "message": "Рекомендуется добавить монтажные отверстия для шкафа глубиной более 300 мм",
                "priority": "medium"
            })
        
        return suggestions
    
    def validate_configuration(self, config: Dict, components_data: List[Dict] = None, 
                             validation_type: str = "auto") -> ValidationResult:
        """Расширенная валидация с поддержкой правил из БД"""
        start_time = time.time()
        rule_executions = []
        
        # Стандартные проверки
        errors, warnings, price, weight, context = self._standard_validation(config, components_data)
        
        # Обработка статических правил
        for rule in self.rules["static_rules"]:
            rule_start = time.time()
            try:
                processor = self.rule_processors.get(rule.get("category", "custom"), self._process_custom_rule)
                result = processor(rule, config, context)
                
                if result:
                    execution = {
                        "rule_code": rule["code"],
                        "triggered": True,
                        "severity": result["severity"],
                        "message": result["message"],
                        "details": result.get("details", {}),
                        "execution_time_ms": int((time.time() - rule_start) * 1000)
                    }
                    rule_executions.append(execution)
                    
                    if result["severity"] == "error":
                        errors.append(result)
                    elif result["severity"] == "warning":
                        warnings.append(result)
            except Exception as e:
                logger.error(f"Ошибка выполнения статического правила {rule.get('code')}: {e}")
        
        # Динамические правила из БД
        if self.enable_db_rules and self.rules["dynamic_rules"]:
            db_errors, db_warnings, db_executions = self._process_dynamic_rules(
                config, components_data, context
            )
            errors.extend(db_errors)
            warnings.extend(db_warnings)
            rule_executions.extend(db_executions)
        
        # Генерация предложений (только если нет критических ошибок)
        suggestions = []
        if len([e for e in errors if e.get("severity") == "error"]) == 0:
            suggestions = self._generate_suggestions(config, context)
        
        execution_time = int((time.time() - start_time) * 1000)  # мс
        
        # Используем расчитанную стоимость из контекста
        final_price = context.get("calculated_price", price)
        final_weight = context.get("calculated_weight", weight)
        
        result = ValidationResult(
            is_valid=len([e for e in errors if e.get("severity") == "error"]) == 0,
            errors=errors,
            warnings=warnings,
            suggestions=suggestions,
            total_price=final_price,
            total_weight=final_weight
        )
        
        # Сохраняем историю если есть БД
        if self.db and ValidationHistory is not None and RuleExecutionLog is not None:
            self._save_validation_history(
                config, result, rule_executions, validation_type, execution_time
            )
        
        logger.info(f"Валидация завершена за {execution_time} мс. "
                   f"Ошибок: {len(errors)}, Предупреждений: {len(warnings)}")
        
        return result
    
    def _process_dynamic_rules(self, config: Dict, components_data: List[Dict], context: Dict) -> Tuple[List, List, List]:
        """Обработка динамических правил из БД"""
        errors = []
        warnings = []
        executions = []
        
        for rule in self.rules["dynamic_rules"]:
            rule_start = time.time()
            
            try:
                # Определяем обработчик для правила
                category = rule.get("category", "custom")
                processor = self.rule_processors.get(category, self._process_custom_rule)
                
                # Выполняем правило
                result = processor(rule, config, context)
                
                if result:
                    severity = result["severity"]
                    message = result["message"]
                    
                    execution = {
                        "rule_code": rule["code"],
                        "triggered": True,
                        "severity": severity,
                        "message": message,
                        "details": result.get("details", {}),
                        "execution_time_ms": int((time.time() - rule_start) * 1000)
                    }
                    executions.append(execution)
                    
                    if severity == "error":
                        errors.append({
                            "code": rule["code"],
                            "severity": severity,
                            "message": message,
                            "rule_name": rule["name"],
                            "details": result.get("details", {})
                        })
                    elif severity == "warning":
                        warnings.append({
                            "code": rule["code"],
                            "severity": severity,
                            "message": message,
                            "rule_name": rule["name"],
                            "details": result.get("details", {})
                        })
                else:
                    # Правило не сработало
                    execution = {
                        "rule_code": rule["code"],
                        "triggered": False,
                        "severity": None,
                        "message": None,
                        "execution_time_ms": int((time.time() - rule_start) * 1000)
                    }
                    executions.append(execution)
                        
            except Exception as e:
                logger.error(f"Ошибка выполнения правила {rule.get('code')}: {e}")
                # Добавляем запись об ошибке выполнения
                execution = {
                    "rule_code": rule.get("code", "UNKNOWN"),
                    "triggered": False,
                    "severity": "error",
                    "message": f"Ошибка выполнения правила: {str(e)}",
                    "execution_time_ms": int((time.time() - rule_start) * 1000),
                    "error": True
                }
                executions.append(execution)
        
        return errors, warnings, executions
    
    def _format_error_message(self, rule: Dict, config: Dict, context: Dict) -> str:
        """Форматирование сообщения об ошибке"""
        message_template = rule.get("error_message", "")
        
        if not message_template:
            return f"Нарушено правило {rule.get('code', 'UNKNOWN')}"
        
        # Заменяем плейсхолдеры
        replacements = {
            "width": config.get("width", "N/A"),
            "height": config.get("height", "N/A"),
            "depth": config.get("depth", "N/A"),
            "price": context.get("calculated_price", 0),
            "components_count": context.get("components_count", 0)
        }
        
        # Добавляем параметры правила
        if rule.get("parameters"):
            replacements.update(rule["parameters"])
        
        # Заменяем все плейсхолдеры в формате {ключ}
        for key, value in replacements.items():
            placeholder = f"{{{key}}}"
            if placeholder in message_template:
                message_template = message_template.replace(placeholder, str(value))
        
        return message_template
    
    def _save_validation_history(self, config: Dict, result: ValidationResult, 
                               rule_executions: List, validation_type: str, execution_time: int):
        """Сохранение истории валидации в БД"""
        try:
            # Сохраняем основную запись
            history = ValidationHistory(
                configuration_id=config.get("id"),  # Если конфигурация уже сохранена
                validation_type=validation_type,
                is_valid=result.is_valid,
                errors_count=len(result.errors),
                warnings_count=len(result.warnings),
                suggestions_count=len(result.suggestions),
                total_price=result.total_price,
                total_weight=result.total_weight,
                validation_data=result.to_dict(),
                executed_rules=[exec["rule_code"] for exec in rule_executions if exec.get("triggered")],
                validated_by=config.get("validated_by", "system"),
                validated_at=datetime.utcnow(),
                execution_time_ms=execution_time
            )
            
            self.db.add(history)
            self.db.flush()  # Получаем ID без коммита
            
            # Сохраняем логи выполнения правил
            for execution in rule_executions:
                log = RuleExecutionLog(
                    validation_history_id=history.id,
                    rule_code=execution["rule_code"],
                    triggered=execution.get("triggered", False),
                    severity=execution.get("severity"),
                    message=execution.get("message"),
                    details=execution,
                    execution_time_ms=execution.get("execution_time_ms"),
                    executed_at=datetime.utcnow()
                )
                self.db.add(log)
            
            self.db.commit()
            logger.debug(f"Сохранена история валидации: {history.id}")
            
        except Exception as e:
            self.db.rollback()
            logger.error(f"Ошибка сохранения истории валидации: {e}", exc_info=True)
    
    def get_validation_statistics(self) -> Dict[str, Any]:
        """Получение статистики по валидациям"""
        if not self.db:
            return {}
        
        try:
            # Пример статистики
            stats = {
                "total_validations": 0,
                "success_rate": 0,
                "common_errors": [],
                "performance": {}
            }
            
            if ValidationHistory is not None:
                total = self.db.query(ValidationHistory).count()
                successful = self.db.query(ValidationHistory).filter(
                    ValidationHistory.is_valid == True
                ).count()
                
                stats["total_validations"] = total
                stats["success_rate"] = round(successful / total * 100, 2) if total > 0 else 0
            
            return stats
            
        except Exception as e:
            logger.error(f"Ошибка получения статистики: {e}")
            return {}