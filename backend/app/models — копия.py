"""
ВСЕ модели базы данных для конфигуратора шкафов управления
Версия 2.5: Поддержка 5 типов оболочек, мастера конфигурации, сборки установок
"""
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy import Column, String, Integer, Float, Boolean, JSON, Text, ForeignKey, DateTime, Index, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
import uuid
from datetime import datetime
import enum

# ОДИН Base класс для всего проекта
Base = declarative_base()

# =========== ENUM ТИПЫ ===========

class ShellTypeEnum(str, enum.Enum):
    """Типы оболочек шкафов как Python Enum"""
    SCHO70 = "scho70"
    VRU1 = "vru1"
    AMPER_S = "amper_s"
    AMPER_K = "amper_k"
    AMPER_MMC = "amper_mmc"

class ServiceTypeEnum(str, enum.Enum):
    """Тип обслуживания шкафа"""
    SINGLE_SIDED = "single_sided"
    DOUBLE_SIDED = "double_sided"

class WizardStepEnum(str, enum.Enum):
    """Шаги мастера конфигурации"""
    CABINET_SELECTION = "cabinet_selection"
    IP_ROOF = "ip_roof"
    DOOR = "door"
    BACK_WALL = "back_wall"
    CABLE_FLANGES = "cable_flanges"
    BASE = "base"
    SIDE_WALLS = "side_walls"
    LIFTING_LUGS = "lifting_lugs"
    FRAME_COMPLETED = "frame_completed"
    INTERNAL_FILLING = "internal_filling"
    MMC_CONFIGURATION = "mmc_configuration"
    ASSEMBLY = "assembly"
    THREE_D_GENERATION = "three_d_generation"

# =========== ВСПОМОГАТЕЛЬНЫЕ МОДЕЛИ ===========

class ConfigurationComponent(Base):
    """Связующая таблица для связи конфигураций и компонентов (многие-ко-многим)"""
    __tablename__ = 'configuration_components'
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    configuration_id = Column(UUID(as_uuid=True), ForeignKey('cabinet_configurations.id'), nullable=False)
    component_id = Column(UUID(as_uuid=True), ForeignKey('cabinet_components.id'), nullable=False)
    
    # Количество компонента в конфигурации
    quantity = Column(Integer, default=1)
    
    # Позиционирование (для внутренних компонентов)
    position_x = Column(Integer, nullable=True)                            # X координата (мм)
    position_y = Column(Integer, nullable=True)                            # Y координата (мм)
    rotation = Column(Integer, default=0)                                  # Поворот (градусы)
    
    # Метаданные
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Индексы
    __table_args__ = (
        Index('ix_configuration_components_config_id', 'configuration_id'),
        Index('ix_configuration_components_comp_id', 'component_id'),
    )
    
    def __repr__(self):
        return f'<ConfigurationComponent config:{self.configuration_id} comp:{self.component_id} qty:{self.quantity}>'

# =========== ОСНОВНЫЕ МОДЕЛИ ===========

class CabinetComponent(Base):
    """Компонент шкафа (рама, дверь, аксессуар и т.д.)"""
    __tablename__ = 'cabinet_components'
    
    # ID и базовые поля
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    article = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String(200), nullable=False)
    category = Column(String(50), nullable=False)          # base_cabinet, door, roof, ip_rating, etc.
    subcategory = Column(String(50), nullable=True)       # overlay, canopy, single, double, etc.
    description = Column(Text, nullable=True)
    
    # Тип оболочки (только для base_cabinet)
    shell_type = Column(Enum(ShellTypeEnum, native_enum=False), nullable=True)   # Тип оболочки для базовых шкафов
    
    # 3D модель
    model_3d_path = Column(String(500), nullable=True)
    model_format = Column(String(10), default='glb')
    bounding_box = Column(JSON, nullable=True)            # {"width": 600, "height": 2000, "depth": 400}
    
    # Технические характеристики
    specifications = Column(JSON, nullable=True)          # JSON с дополнительными характеристиками
    
    # Материал и отделка
    material = Column(String(50), nullable=True)
    color = Column(String(50), nullable=True)
    finish = Column(String(50), nullable=True)
    
    # Правила совместимости
    compatible_with = Column(JSON, nullable=True)         # Список артикулов совместимых компонентов
    requires = Column(JSON, nullable=True)                # Обязательные компоненты
    excludes = Column(JSON, nullable=True)                # Несовместимые компоненты
    
    # Цена
    price = Column(Float, nullable=False, default=0.0)
    currency = Column(String(3), default='RUB')
    
    # Статус
    is_active = Column(Boolean, default=True)
    
    # Временные метки
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    
    # Связи
    configurations = relationship("CabinetConfiguration", 
                                 secondary=ConfigurationComponent.__table__,
                                 back_populates="components")
    
    def __repr__(self):
        return f'<CabinetComponent {self.article}: {self.name}>'

class CabinetAssembly(Base):
    """Сборка из нескольких шкафов (полная электроустановка)"""
    __tablename__ = 'cabinet_assemblies'
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    
    # Тип оболочки (все шкафы в сборке должны быть одного типа)
    shell_type = Column(Enum(ShellTypeEnum, native_enum=False), nullable=False)                  # Тип оболочки для всей сборки
    
    # Общая компоновка установки
    layout_width = Column(Integer, default=5000)                          # Ширина плана (мм)
    layout_height = Column(Integer, default=3000)                         # Высота плана (мм)
    cabinets_list = Column(JSON, nullable=True)                           # Список {cabinet_id, position, rotation}
    
    # 2D план компоновки
    layout_plan = Column(JSON, nullable=True)                             # Детальный план с позициями, размерами
    
    # Метаданные
    project_id = Column(String(100), nullable=True)
    total_price = Column(Float, default=0.0)                              # Общая стоимость установки
    
    # Временные метки
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Связи
    cabinet_configurations = relationship("CabinetConfiguration", 
                                         back_populates="assembly")
    
    def __repr__(self):
        return f'<CabinetAssembly {self.name}: {self.shell_type} - {len(self.cabinet_configurations or [])} шкафов>'

class CabinetConfiguration(Base):
    """Конфигурация шкафа (собранный шкаф из компонентов)"""
    __tablename__ = 'cabinet_configurations'
    
    # ID и базовые поля
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    
    # === ПОЛЯ ДЛЯ МАСТЕРА КОНФИГУРАЦИИ ===
    
    # Текущий шаг мастера
    wizard_step = Column(String(25), default='cabinet_selection', nullable=False)
    
    # Основные атрибуты шкафа
    nominal_current = Column(Integer, nullable=True)                     # Номинальный ток для ошиновки (А)
    service_type = Column(String(15), default='single_sided')
    
    # Тип оболочки (определяется при выборе шкафа)
    shell_type = Column(String(15), nullable=True)                  # Тип оболочки шкафа
    
    # Идентификаторы выбранных в мастере компонентов
    selected_base_cabinet_id = Column(UUID(as_uuid=True), nullable=True)  # Выбранный базовый шкаф
    selected_ip_rating_id = Column(UUID(as_uuid=True), nullable=True)     # IP комплект
    selected_overlay_roof_id = Column(UUID(as_uuid=True), nullable=True)  # Крыша-накладка
    selected_canopy_roof_id = Column(UUID(as_uuid=True), nullable=True)   # Козырек
    selected_door_id = Column(UUID(as_uuid=True), nullable=True)          # Дверь
    selected_back_wall_id = Column(UUID(as_uuid=True), nullable=True)     # Задняя стенка/дверь
    selected_cable_flanges = Column(JSON, nullable=True)                  # Список ID кабельных фланцев
    selected_base_id = Column(UUID(as_uuid=True), nullable=True)          # Цоколь
    selected_side_walls_id = Column(UUID(as_uuid=True), nullable=True)    # Боковые стенки
    selected_lifting_lugs = Column(JSON, nullable=True)                   # Список ID рым-болтов
    
    # Опции выбранных компонентов
    door_options = Column(JSON, nullable=True)                            # Опции двери (петли, окно, ручка)
    base_options = Column(JSON, nullable=True)                            # Опции цоколя (высота, регулировка)
    side_wall_options = Column(JSON, nullable=True)                       # Опции боковых стенок
    lifting_lug_options = Column(JSON, nullable=True)                     # Опции рым-болтов
    
    # Основные параметры шкафа
    width = Column(Integer, nullable=False, default=600)                  # Ширина (мм)
    height = Column(Integer, nullable=False, default=2000)                # Высота (мм)
    depth = Column(Integer, nullable=False, default=400)                  # Глубина (мм)
    ip_rating = Column(String(10), default='IP54')                        # Степень защиты IP
    material_type = Column(String(50), default='steel')                   # Материал
    
    # === КОМПОНЕНТЫ И СТРУКТУРА ===
    
    # Разделение компонентов на каркасные и внутренние
    frame_components = Column(JSON, nullable=True)                        # Компоненты каркаса (выбранные в мастере)
    internal_components = Column(JSON, nullable=True)                     # Внутренние компоненты (монтажные платы, секции и т.д.)
    
    # 2D компоновка внутренних компонентов
    internal_layout = Column(JSON, nullable=True)                         # {components: [{id, x, y, width, height, rotation, layer}]}
    
    # === СБОРКА УСТАНОВКИ ===
    
    # Принадлежность к сборке (установке)
    assembly_id = Column(UUID(as_uuid=True), ForeignKey('cabinet_assemblies.id'), nullable=True)
    position_in_assembly = Column(JSON, nullable=True)                    # {x: 0, y: 0, rotation: 0} - позиция в общей компоновке
    
    # Связь со сборкой
    assembly = relationship("CabinetAssembly", back_populates="cabinet_configurations")
    
    # === РАСЧЕТЫ ===
    
    total_price = Column(Float, nullable=False, default=0.0)              # Общая стоимость
    total_weight = Column(Float, nullable=True)                           # Общий вес (кг)
    thermal_data = Column(JSON, nullable=True)                            # Тепловые расчеты
    
    # === МЕТАДАННЫЕ ===
    
    project_id = Column(String(100), nullable=True)
    customer_id = Column(UUID(as_uuid=True), nullable=True)
    tags = Column(JSON, nullable=True)
    notes = Column(Text, nullable=True)
    
    # Версионирование
    parent_id = Column(UUID(as_uuid=True), ForeignKey('cabinet_configurations.id'), nullable=True)
    versions = relationship("CabinetConfiguration", backref="parent", remote_side=[id])
    
    # Временные метки
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    
    # Связи
    components = relationship("CabinetComponent", 
                             secondary=ConfigurationComponent.__table__,
                             back_populates="configurations")
    mmc_modules = relationship("MMCModuleConfig", 
                              back_populates="cabinet_config", 
                              cascade="all, delete-orphan")
    validation_history = relationship("ValidationHistory", 
                                     back_populates="configuration", 
                                     cascade="all, delete-orphan")
    
    def __repr__(self):
        return f'<CabinetConfiguration {self.name}: {self.width}x{self.height}x{self.depth}mm ({self.shell_type})>'

# =========== МОДЕЛИ ДЛЯ MMC МОДУЛЕЙ ===========

class MMCModuleConfig(Base):
    """Конфигурация модуля MMC (модульной ячейки)"""
    __tablename__ = 'mmc_module_configs'
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    
    # Ссылка на конфигурацию шкафа
    cabinet_config_id = Column(UUID(as_uuid=True), ForeignKey('cabinet_configurations.id'), nullable=False)
    
    # === 7 ПАРАМЕТРОВ КОНФИГУРАЦИИ ===
    
    # 1. Тип модуля
    module_type = Column(String(50), nullable=False)                      # 'fixed' - стационарная, 'withdrawable' - выкатная
    
    # 2. Номинальный ток
    rated_current = Column(Integer, nullable=False)                       # Амперы (определяет силовые контакты)
    
    # 3. Количество сигнальных цепей
    signal_circuits_count = Column(Integer, default=0)                    # Определяет набор клеммных колодок
    
    # 4. Тип механизма привода
    drive_mechanism = Column(String(50), nullable=False)                  # 'manual' - ручной, 'electromagnetic' - электромагнитный
    
    # 5. Наличие ручного привода
    has_manual_override = Column(Boolean, default=False)                  # Если есть - дверь без выреза под ручку
    
    # 6. Установка измерительных приборов
    has_measuring_instruments = Column(Boolean, default=False)            # Определяет нужна ли рамка под приборы
    instrument_frame_size = Column(String(20), nullable=True)             # 'small', 'large' - размер рамки
    
    # 7. Тип петель
    hinge_type = Column(String(50), default='external')                   # 'external' - наружные, 'hidden' - скрытые
    
    # Сгенерированные компоненты (расчетная спецификация)
    generated_components = Column(JSON, nullable=False)                   # Список component_id для добавления в спецификацию
    
    # Позиция в шкафу (для 2D визуализации)
    position_x = Column(Integer, nullable=True)                           # Координата X (мм)
    position_y = Column(Integer, nullable=True)                           # Координата Y (мм)
    rotation = Column(Integer, default=0)                                 # Поворот (градусы)
    
    # Размеры модуля
    module_width = Column(Integer, nullable=True)                         # Ширина модуля (мм)
    module_height = Column(Integer, nullable=True)                        # Высота модуля (мм)
    module_depth = Column(Integer, nullable=True)                         # Глубина модуля (мм)
    
    # Метаданные
    module_name = Column(String(200), nullable=True)                      # Название модуля
    notes = Column(Text, nullable=True)                                   # Примечания
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Связи
    cabinet_config = relationship("CabinetConfiguration", back_populates="mmc_modules")
    
    def __repr__(self):
        return f'<MMCModuleConfig {self.id}: {self.rated_current}A {self.module_type}>'

# =========== МОДЕЛИ ВАЛИДАЦИИ И БИЗНЕС-ПРАВИЛ ===========

class ValidationRule(Base):
    """Модель для хранения правил валидации в БД"""
    __tablename__ = 'validation_rules'
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rule_code = Column(String(50), unique=True, nullable=False, index=True)  # "DIM001", "COMP001"
    name = Column(String(200), nullable=False)                              # "Максимальная ширина"
    description = Column(Text, nullable=True)
    category = Column(String(50), nullable=False, index=True)               # "dimension", "compatibility", "thermal"
    rule_type = Column(String(50), nullable=False)                          # "validation", "calculation", "suggestion"
    severity = Column(String(20), default='error')                          # 'error', 'warning', 'info'
    
    # Логика правила (храним как JSON для гибкости)
    condition = Column(JSON, nullable=False)                                # Условие проверки
    action = Column(JSON, nullable=True)                                    # Действие при срабатывании
    error_message = Column(Text, nullable=False)                            # Сообщение об ошибке
    
    # Параметры правила
    parameters = Column(JSON, nullable=True)                                # Доп. параметры
    applies_to = Column(JSON, nullable=True)                                # К чему применяется (shell_types, categories)
    dependencies = Column(JSON, nullable=True)                              # Зависимости от других правил
    
    # Версионирование
    version = Column(Integer, default=1)
    is_active = Column(Boolean, default=True)
    priority = Column(Integer, default=100)                                 # Приоритет выполнения
    
    # Метаданные
    created_by = Column(String(100), nullable=True)
    updated_by = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self):
        return f'<ValidationRule {self.rule_code}: {self.name}>'

class ValidationHistory(Base):
    """История валидаций конфигураций"""
    __tablename__ = 'validation_history'
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    configuration_id = Column(UUID(as_uuid=True), ForeignKey('cabinet_configurations.id'), nullable=False, index=True)
    validation_type = Column(String(50), nullable=False)                    # "auto", "manual", "api", "wizard_step"
    
    # Результаты
    is_valid = Column(Boolean, nullable=False)
    errors_count = Column(Integer, default=0)
    warnings_count = Column(Integer, default=0)
    suggestions_count = Column(Integer, default=0)
    
    # Данные
    total_price = Column(Float, nullable=False)
    total_weight = Column(Float, nullable=True)
    validation_data = Column(JSON, nullable=False)                          # Полный результат валидации
    executed_rules = Column(JSON, nullable=True)                            # Какие правила выполнились
    
    # Метаданные
    validated_by = Column(String(100), nullable=True)
    validated_at = Column(DateTime, default=datetime.utcnow, index=True)
    execution_time_ms = Column(Integer, nullable=True)                      # Время выполнения (мс)
    
    # Связи
    configuration = relationship("CabinetConfiguration", back_populates="validation_history")
    rule_executions = relationship("RuleExecutionLog", 
                                  back_populates="validation_history", 
                                  cascade="all, delete-orphan")
    
    def __repr__(self):
        return f'<ValidationHistory {self.id}: {self.is_valid} ({self.errors_count} ошибок)>'

class RuleExecutionLog(Base):
    """Лог выполнения отдельных правил (для отладки)"""
    __tablename__ = 'rule_execution_logs'
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    validation_history_id = Column(UUID(as_uuid=True), ForeignKey('validation_history.id'), nullable=False)
    rule_code = Column(String(50), nullable=False, index=True)
    
    # Результат выполнения
    triggered = Column(Boolean, nullable=False)                             # Сработало ли правило
    severity = Column(String(20), nullable=True)                            # Уровень срабатывания
    message = Column(Text, nullable=True)                                   # Сообщение
    details = Column(JSON, nullable=True)                                   # Детали выполнения
    
    # Производительность
    execution_time_ms = Column(Integer, nullable=True)
    executed_at = Column(DateTime, default=datetime.utcnow, index=True)
    
    # Связи
    validation_history = relationship("ValidationHistory", back_populates="rule_executions")
    
    def __repr__(self):
        return f'<RuleExecutionLog {self.rule_code}: {self.triggered}>'

# =========== ВСПОМОГАТЕЛЬНЫЕ МОДЕЛИ ===========

class Project(Base):
    """Проект (может содержать несколько сборок)"""
    __tablename__ = 'projects'
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    customer_id = Column(UUID(as_uuid=True), nullable=True)
    status = Column(String(50), default='draft')                           # draft, in_progress, completed
    
    # Метаданные
    tags = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self):
        return f'<Project {self.name}: {self.status}>'

class ExportHistory(Base):
    """История экспорта конфигураций"""
    __tablename__ = 'export_history'
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    configuration_id = Column(UUID(as_uuid=True), ForeignKey('cabinet_configurations.id'), nullable=True)
    assembly_id = Column(UUID(as_uuid=True), ForeignKey('cabinet_assemblies.id'), nullable=True)
    
    # Параметры экспорта
    export_type = Column(String(50), nullable=False)                       # '3d_model', 'drawing', 'specification', 'bom'
    format = Column(String(20), nullable=False)                            # 'glb', 'step', 'pdf', 'dxf', 'excel'
    file_path = Column(String(500), nullable=True)
    file_size = Column(Integer, nullable=True)                             # Размер файла в байтах
    
    # Метаданные
    exported_by = Column(String(100), nullable=True)
    exported_at = Column(DateTime, default=datetime.utcnow, index=True)
    notes = Column(Text, nullable=True)
    
    def __repr__(self):
        return f'<ExportHistory {self.export_type}.{self.format}: {self.exported_at}>'



# =========== НОВЫЕ МОДЕЛИ ДЛЯ МНОГОСЛОЙНОЙ АРХИТЕКТУРЫ ===========

class CabinetLayer(Base):
    """Слой шкафа (базовый, дверной, функциональный блок, компонент)"""
    __tablename__ = 'cabinet_layers'
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    cabinet_config_id = Column(UUID(as_uuid=True), ForeignKey('cabinet_configurations.id', ondelete='CASCADE'), nullable=False)
    
    # Тип слоя: 'base', 'door', 'functional_block', 'component', 'mmc_module'
    layer_type = Column(String(50), nullable=False, index=True)
    
    # Идентификатор элемента (для дверей и блоков)
    element_id = Column(String(100), nullable=True)
    
    # Название
    name = Column(String(200), nullable=True)
    
    # Позиция и размеры (в мм)
    position_x = Column(Integer, default=0, nullable=False)
    position_y = Column(Integer, default=0, nullable=False)
    width = Column(Integer, nullable=False)
    height = Column(Integer, nullable=False)
    rotation = Column(Integer, default=0)
    
    # SVG путь (может быть NULL для слоев, которые генерируются динамически)
    svg_path = Column(String(500), nullable=True)
    
    # Ссылка на компонент (для слоев-компонентов)
    component_id = Column(UUID(as_uuid=True), ForeignKey('cabinet_components.id'), nullable=True)
    
    # Ссылка на MMC модуль (для слоев-модулей)
    mmc_module_id = Column(UUID(as_uuid=True), ForeignKey('mmc_module_configs.id'), nullable=True)
    
    # Z-index для порядка отрисовки (чем больше, тем выше)
    z_index = Column(Integer, default=10, nullable=False)
    
    # Видимость слоя
    is_visible = Column(Boolean, default=True, nullable=False)
    
    # Заблокирован ли слой (нельзя перемещать)
    is_locked = Column(Boolean, default=False, nullable=False)
    
    # Можно ли выделить слой
    is_selectable = Column(Boolean, default=True, nullable=False)
    
    # Дополнительные свойства (JSON)
    properties = Column(JSON, nullable=True)
    
    # Цвет рамки (для отладки)
    border_color = Column(String(20), nullable=True)
    
    # Временные метки
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    
    # Связи
    cabinet_config = relationship("CabinetConfiguration", back_populates="layers")
    component = relationship("CabinetComponent", foreign_keys=[component_id])
    mmc_module = relationship("MMCModuleConfig", foreign_keys=[mmc_module_id])
    
    # Индексы для оптимизации
    __table_args__ = (
        Index('ix_cabinet_layers_config_id', 'cabinet_config_id'),
        Index('ix_cabinet_layers_layer_type', 'layer_type'),
        Index('ix_cabinet_layers_z_index', 'z_index'),
    )
    
    def __repr__(self):
        return f'<CabinetLayer {self.id}: {self.layer_type} - {self.name} (z:{self.z_index})>'


class ComponentTemplate(Base):
    """Шаблон компонента (определяет структуру настройки)"""
    __tablename__ = 'component_templates'
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(200), nullable=False)
    component_type = Column(String(50), nullable=False, index=True)  # 'circuit_breaker', 'mmc_module', 'functional_block'
    
    # Категория компонента (для группировки)
    category = Column(String(50), nullable=True)
    
    # Описание
    description = Column(Text, nullable=True)
    
    # Схема настройки (JSON Schema)
    config_schema = Column(JSON, nullable=False)  # Определяет какие параметры можно настроить
    
    # UI схема (для react-jsonschema-form)
    ui_schema = Column(JSON, nullable=True)
    
    # Доступные опции (для выпадающих списков)
    available_options = Column(JSON, nullable=True)
    
    # Правила валидации
    validation_rules = Column(JSON, nullable=True)
    
    # Базовый SVG (будет модифицироваться на основе настроек)
    base_svg_path = Column(String(500), nullable=True)
    
    # Изображение-превью
    preview_image = Column(String(500), nullable=True)
    
    # Размеры по умолчанию (мм)
    default_width = Column(Integer, nullable=False, default=50)
    default_height = Column(Integer, nullable=False, default=50)
    
    # Активен ли шаблон
    is_active = Column(Boolean, default=True)
    
    # Метаданные
    version = Column(Integer, default=1)
    created_by = Column(String(100), nullable=True)
    
    # Временные метки
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    
    # Индексы
    __table_args__ = (
        Index('ix_component_templates_type', 'component_type'),
        Index('ix_component_templates_category', 'category'),
    )
    
    def __repr__(self):
        return f'<ComponentTemplate {self.id}: {self.name} ({self.component_type})>'


class ConfigurableLayer(Base):
    """Слой с настройками (для компонентов, которые можно настраивать)"""
    __tablename__ = 'configurable_layers'
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    layer_id = Column(UUID(as_uuid=True), ForeignKey('cabinet_layers.id', ondelete='CASCADE'), nullable=False, unique=True)
    template_id = Column(UUID(as_uuid=True), ForeignKey('component_templates.id'), nullable=False)
    
    # Текущие настройки
    configuration = Column(JSON, nullable=False, default={})
    
    # Сгенерированный SVG на основе настроек
    generated_svg = Column(Text, nullable=True)
    
    # Связанные компоненты (для MCC модулей)
    child_components = Column(JSON, nullable=True)  # Список ID дочерних компонентов
    
    # Спецификация (список подобранных компонентов)
    bill_of_materials = Column(JSON, nullable=True)  # [{component_id, quantity, configuration}]
    
    # Расчетные параметры
    calculated_params = Column(JSON, nullable=True)  # Например, общий вес, мощность и т.д.
    
    # Временные метки
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    
    # Связи
    layer = relationship("CabinetLayer", back_populates="configurable", foreign_keys=[layer_id])
    template = relationship("ComponentTemplate")
    
    def __repr__(self):
        return f'<ConfigurableLayer {self.id}: {self.template.name if self.template else "Unknown"}>'


# Добавляем связь в CabinetConfiguration
# Добавьте эту строку в класс CabinetConfiguration (после других связей)
# layers = relationship("CabinetLayer", back_populates="cabinet_config", cascade="all, delete-orphan")


# Добавляем связь в CabinetLayer
# Добавьте эту строку в класс CabinetLayer (после других связей)
# configurable = relationship("ConfigurableLayer", back_populates="layer", uselist=False, cascade="all, delete-orphan")

# =========== ИНДЕКСЫ ДЛЯ ОПТИМИЗАЦИИ ===========

# Создание дополнительных индексов (после определения всех моделей)
Index('ix_cabinet_components_category', CabinetComponent.category)
Index('ix_cabinet_components_shell_type', CabinetComponent.shell_type)
Index('ix_cabinet_configurations_shell_type', CabinetConfiguration.shell_type)
Index('ix_cabinet_configurations_wizard_step', CabinetConfiguration.wizard_step)
Index('ix_cabinet_assemblies_shell_type', CabinetAssembly.shell_type)
Index('ix_validation_rules_category', ValidationRule.category)
Index('ix_validation_history_validated_at', ValidationHistory.validated_at)
Index('ix_cabinet_layers_config_id', CabinetLayer.cabinet_config_id)
Index('ix_cabinet_layers_layer_type', CabinetLayer.layer_type)
Index('ix_cabinet_layers_z_index', CabinetLayer.z_index)
Index('ix_component_templates_type', ComponentTemplate.component_type)