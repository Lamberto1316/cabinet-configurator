"""
Пакет правил валидации для конфигуратора шкафов
"""
from .validator import CabinetRuleEngine, ValidationResult, RuleSeverity
from .compatibility_rules import CompatibilityRules
from .dimension_rules import DimensionRules
from .thermal_rules import ThermalRules

__all__ = [
    'CabinetRuleEngine',
    'ValidationResult',
    'RuleSeverity',
    'CompatibilityRules',
    'DimensionRules',
    'ThermalRules'
]