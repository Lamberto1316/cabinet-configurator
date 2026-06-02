from typing import Dict, List, Any, Tuple
from dataclasses import dataclass
from enum import Enum

class RuleType(Enum):
    REQUIREMENT = "requirement"
    EXCLUSION = "exclusion"
    COMPATIBILITY = "compatibility"
    DIMENSION = "dimension"

@dataclass
class ValidationResult:
    is_valid: bool
    errors: List[str]
    warnings: List[str]
    suggestions: List[str]

class CabinetRuleEngine:
    """Движок для проверки правил сборки шкафа"""
    
    def _init_(self, db_session=None):
        self.db = db_session
        self.rules = self._load_rules()
    
    def _load_rules(self) -> Dict[str, Any]:
        """Загрузка правил из БД или файла"""
        # В реальности здесь будет загрузка из БД
        return {
            "dimensions": {
                "min_width": 400,
                "max_width": 1200,
                "min_height": 1800,
                "max_height": 2400,
                "min_depth": 300,
                "max_depth": 800,
                "step": 50  # Шаг размеров в мм
            },
            "ip_rating": {
                "allowed": ["IP20", "IP54", "IP65", "IP66"],
                "default": "IP54"
            },
            "components": {
                "frame": {
                    "required": True,
                    "multiple": False
                },
                "door": {
                    "required": True,
                    "max_per_section": 1
                },
                "mounting_plate": {
                    "required": False,
                    "thickness_options": [1.5, 2.0, 2.5, 3.0]
                }
            }
        }
    
    def validate_configuration(self, config: Dict) -> ValidationResult:
        """Основная валидация конфигурации"""
        errors = []
        warnings = []
        suggestions = []
        
        # 1. Проверка размеров
        size_errors = self._validate_dimensions(config)
        errors.extend(size_errors)
        
        # 2. Проверка компонентов
        component_errors = self._validate_components(config)
        errors.extend(component_errors)
        
        # 3. Проверка совместимости
        compatibility_errors = self._validate_compatibility(config)
        errors.extend(compatibility_errors)
        
        # 4. Тепловая проверка (если нужно)
        if config.get("has_electrical_components"):
            thermal_warnings = self._check_thermal(config)
            warnings.extend(thermal_warnings)
        
        # 5. Проверка стоимости
        if config.get("total_price", 0) > 1000000:  # Пример лимита
            warnings.append("Стоимость конфигурации превышает 1 000 000 руб")
        
        is_valid = len(errors) == 0
        
        return ValidationResult(
            is_valid=is_valid,
            errors=errors,
            warnings=warnings,
            suggestions=suggestions
        )
    
    def _validate_dimensions(self, config: Dict) -> List[str]:
        """Проверка размеров шкафа"""
        errors = []
        rules = self.rules["dimensions"]
        
        width = config.get("width", 0)
        height = config.get("height", 0)
        depth = config.get("depth", 0)
        
        if not (rules["min_width"] <= width <= rules["max_width"]):
            errors.append(f"Ширина должна быть от {rules['min_width']} до {rules['max_width']} мм")
        
        if not (rules["min_height"] <= height <= rules["max_height"]):
            errors.append(f"Высота должна быть от {rules['min_height']} до {rules['max_height']} мм")
        
        if not (rules["min_depth"] <= depth <= rules["max_depth"]):
            errors.append(f"Глубина должна быть от {rules['min_depth']} до {rules['max_depth']} мм")
        
        # Проверка шага размеров
        if width % rules["step"] != 0:
            errors.append(f"Ширина должна быть кратна {rules['step']} мм")
        
        return errors
    
    def _validate_components(self, config: Dict) -> List[str]:
        """Проверка компонентов"""
        errors = []
        components = config.get("components", {})
        
        # Проверяем обязательные компоненты
        if "frame" not in components:
            errors.append("Рама шкафа обязательна")
        
        # Проверяем количество дверей
        door_count = len([c for c in components.values() if c.get("type") == "door"])
        if door_count == 0:
            errors.append("Необходимо выбрать хотя бы одну дверь")
        
        return errors
    
    def _validate_compatibility(self, config: Dict) -> List[str]:
        """Проверка совместимости компонентов"""
        errors = []
        components = config.get("components", {})
        
        # Пример: проверка IP-рейтинга
        ip_rating = config.get("ip_rating", "IP54")
        allowed_ratings = self.rules["ip_rating"]["allowed"]
        
        if ip_rating not in allowed_ratings:
            errors.append(f"IP рейтинг {ip_rating} не поддерживается")
        
        # Проверка совместимости материалов
        materials = set()
        for comp in components.values():
            if "material" in comp:
                materials.add(comp["material"])
        
        if "stainless_steel" in materials and "galvanized_steel" in materials:
            warnings.append("Комбинация нержавеющей и оцинкованной стали может вызвать гальваническую коррозию")
        
        return errors
    
    def _check_thermal(self, config: Dict) -> List[str]:
        """Проверка теплового режима"""
        warnings = []
        
        # Простая проверка на вентиляцию
        has_fans = any("fan" in comp.get("type", "").lower() 
                      for comp in config.get("components", {}).values())
        
        electrical_power = config.get("electrical_power", 0)
        
        if electrical_power > 1000 and not has_fans:
            warnings.append("Рекомендуется установка вентиляторов для мощности > 1 кВт")
        
        return warnings
    
    def suggest_components(self, config: Dict) -> List[Dict]:
        """Предложить компоненты на основе конфигурации"""
        suggestions = []
        
        # Пример: предложение аксессуаров
        if config.get("ip_rating") in ["IP65", "IP66"]:
            suggestions.append({
                "article": "ACC-SEAL-01",
                "name": "Уплотнитель для IP65/IP66",
                "reason": "Для обеспечения указанной степени защиты"
            })
        
        if config.get("height", 0) > 2200:
            suggestions.append({
                "article": "ACC-LEV-01",
                "name": "Выдвижные опоры",
                "reason": "Для удобства монтажа высокого шкафа"
            })
        
        return suggestions