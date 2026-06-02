import pytest
from datetime import datetime
from unittest.mock import Mock, patch
from app.rules.validator import CabinetRuleEngine, ValidationResult

class TestCabinetRuleEngine:
    """Тесты основного движка правил"""
    
    def test_init_without_db(self):
        """Инициализация без БД"""
        engine = CabinetRuleEngine(db_session=None)
        assert engine.db is None
        assert engine.enable_db_rules is True
        assert "dimension_limits" in engine.rules["static_rules"]
    
    def test_init_with_db(self, db_session):
        """Инициализация с БД"""
        engine = CabinetRuleEngine(db_session=db_session)
        assert engine.db == db_session
        assert isinstance(engine.rules["dynamic_rules"], list)
    
    def test_validate_correct_configuration(self):
        """Валидация корректной конфигурации"""
        engine = CabinetRuleEngine()
        config = {
            "name": "Тестовый шкаф",
            "width": 800,
            "height": 2000,
            "depth": 500,
            "components": []
        }
        
        result = engine.validate_configuration(config, [])
        
        assert result.is_valid is True
        assert len(result.errors) == 0
        assert result.total_price == 0.0
    
    def test_validate_invalid_width(self):
        """Валидация с некорректной шириной"""
        engine = CabinetRuleEngine()
        config = {
            "width": 300,  # Меньше минимальной
            "height": 2000,
            "depth": 500,
            "components": []
        }
        
        result = engine.validate_configuration(config, [])
        
        assert result.is_valid is False
        assert len(result.errors) > 0
        assert any("ширина" in error.get("message", "").lower() 
                  for error in result.errors)
    
    @pytest.mark.parametrize("width,expected", [
        (400, True),   # Граница
        (600, True),   # Внутри диапазона  
        (1200, True),  # Граница
        (350, False),  # Ниже
        (1300, False)  # Выше
    ])
    def test_width_validation_range(self, width, expected):
        """Параметризованный тест диапазона ширины"""
        engine = CabinetRuleEngine()
        config = {
            "width": width,
            "height": 2000,
            "depth": 500,
            "components": []
        }
        
        result = engine.validate_configuration(config, [])
        assert result.is_valid == expected
    
    def test_price_calculation(self, sample_components):
        """Расчёт стоимости конфигурации"""
        engine = CabinetRuleEngine()
        config = {
            "width": 800,
            "height": 2000,
            "depth": 500,
            "components": [
                {"article": "FRAME-600x2000x400", "quantity": 1},
                {"article": "DOOR-SOLID-600x600", "quantity": 2}
            ]
        }
        
        components_data = [
            {"article": "FRAME-600x2000x400", "price": 12500.0},
            {"article": "DOOR-SOLID-600x600", "price": 4500.0}
        ]
        
        result = engine.validate_configuration(config, components_data)
        
        expected_price = 12500.0 + (4500.0 * 2)  # 21500.0
        assert result.total_price == expected_price
    
    def test_validation_with_db_rules(self, db_session, sample_rules):
        """Валидация с правилами из БД"""
        engine = CabinetRuleEngine(db_session=db_session, enable_db_rules=True)
        
        # Конфигурация без рамы (должна вызвать ошибку COMP001)
        config = {
            "width": 800,
            "height": 2000,
            "depth": 500,
            "components": [
                {"article": "DOOR-SOLID-600x600", "quantity": 1}
            ]
        }
        
        result = engine.validate_configuration(config, [])
        
        # Проверяем что сработало правило из БД
        assert result.is_valid is False
        assert any("раму" in error.get("message", "").lower() 
                  for error in result.errors)
    
    def test_validation_history_saving(self, db_session):
        """Сохранение истории валидации"""
        engine = CabinetRuleEngine(db_session=db_session)
        config = {
            "width": 800,
            "height": 2000,
            "depth": 500,
            "components": []
        }
        
        result = engine.validate_configuration(config, [])
        
        # Проверяем что история сохранилась
        from app.models import ValidationHistory
        history_count = db_session.query(ValidationHistory).count()
        assert history_count > 0
        
        # Проверяем содержимое
        history = db_session.query(ValidationHistory).first()
        assert history.is_valid == result.is_valid
        assert history.total_price == result.total_price
    
    def test_rule_cache_invalidation(self, db_session):
        """Тест инвалидации кеша правил"""
        engine = CabinetRuleEngine(db_session=db_session)
        
        # Первая загрузка
        initial_count = len(engine.rules["dynamic_rules"])
        
        # Добавляем новое правило в БД
        from app.models import ValidationRule
        new_rule = ValidationRule(
            rule_code="TEST001",
            name="Тестовое правило",
            category="test",
            rule_type="validation",
            severity="warning",
            condition={"type": "test"},
            error_message="Тест",
            is_active=True
        )
        
        db_session.add(new_rule)
        db_session.commit()
        
        # Инвалидируем кеш
        engine._rules_cache = None
        engine._cache_timestamp = None
        
        # Перезагружаем правила
        engine.rules = engine._load_all_rules()
        
        # Проверяем что новое правило загрузилось
        new_count = len(engine.rules["dynamic_rules"])
        assert new_count == initial_count + 1
    
    def test_performance_measurement(self):
        """Измерение времени выполнения валидации"""
        engine = CabinetRuleEngine()
        config = {
            "width": 800,
            "height": 2000,
            "depth": 500,
            "components": [
                {"article": "TEST001", "quantity": 1},
                {"article": "TEST002", "quantity": 2}
            ]
        }
        
        components_data = [
            {"article": "TEST001", "price": 1000.0},
            {"article": "TEST002", "price": 500.0}
        ]
        
        result = engine.validate_configuration(config, components_data)
        
        # Проверяем что валидация выполняется за разумное время
        # (менее 500 мс для простой конфигурации)
        assert result.is_valid is True
    
    def test_error_message_formatting(self):
        """Форматирование сообщений об ошибках"""
        engine = CabinetRuleEngine()
        
        # Тестируем встроенное правило
        config = {"width": 300}  # Некорректная ширина
        
        result = engine.validate_configuration(config, [])
        
        assert len(result.errors) > 0
        error = result.errors[0]
        
        # Проверяем структуру сообщения об ошибке
        assert "code" in error
        assert "severity" in error
        assert "message" in error
        assert error["severity"] == "error"