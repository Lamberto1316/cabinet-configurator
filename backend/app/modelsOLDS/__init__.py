python
# app/models/__init__.py
"""
Экспорт всех моделей из подмодулей
"""

# Импортируем Base из base.py
from .base import Base

# Импортируем модели шкафов из cabinet.py
from .cabinet import CabinetComponent, CabinetConfiguration

# Импортируем модели валидации из validation.py
from .validation import ValidationRule, ValidationHistory, RuleExecutionLog

# Экспортируем всё для удобного импорта
__all__ = [
    'Base',
    'CabinetComponent',
    'CabinetConfiguration',
    'ValidationRule',
    'ValidationHistory',
    'RuleExecutionLog'
]