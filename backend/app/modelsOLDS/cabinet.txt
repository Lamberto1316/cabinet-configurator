from sqlalchemy import Column, Integer, Float, String, Boolean, JSON, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
import uuid
from .base import Base, TimeStampedModel

class CabinetComponent(Base, TimeStampedModel):
    """Модель компонента шкафа"""
    __tablename__ = "cabinet_components"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    article = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String(200), nullable=False)
    category = Column(String(50), nullable=False)  # frame, door, accessory, etc.
    subcategory = Column(String(50), nullable=True)
    description = Column(String(500), nullable=True)
    
    # 3D модель
    model_3d_path = Column(String(500), nullable=True)
    model_format = Column(String(10), default='glb')
    bounding_box = Column(JSON, nullable=True)  # {"width": 600, "height": 2000, "depth": 400}
    
    # Технические характеристики
    specifications = Column(JSON, nullable=True)
    
    # Материал и отделка
    material = Column(String(50), nullable=True)
    color = Column(String(50), nullable=True)
    finish = Column(String(50), nullable=True)
    
    # Правила совместимости
    compatible_with = Column(JSON, nullable=True)  # Список артикулов
    requires = Column(JSON, nullable=True)         # Обязательные компоненты
    excludes = Column(JSON, nullable=True)         # Несовместимые компоненты
    
    # Цена
    price = Column(Float, nullable=False, default=0.0)
    currency = Column(String(3), default='RUB')
    
    # Статус
    is_active = Column(Boolean, default=True)
    
    def _repr_(self):
        return f"<CabinetComponent {self.article}: {self.name}>"

class CabinetConfiguration(Base, TimeStampedModel):
    """Модель сохраненной конфигурации"""
    __tablename__ = "cabinet_configurations"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(200), nullable=False)
    project_id = Column(String(100), nullable=True)
    customer_id = Column(UUID(as_uuid=True), nullable=True)
    
    # Основные параметры
    width = Column(Integer, nullable=False)   # мм
    height = Column(Integer, nullable=False)  # мм
    depth = Column(Integer, nullable=False)   # мм
    ip_rating = Column(String(10), default='IP54')
    material_type = Column(String(50), default='steel')
    
    # Структура конфигурации
    sections = Column(JSON, nullable=False)   # Список секций
    components = Column(JSON, nullable=False) # Выбранные компоненты
    positions = Column(JSON, nullable=True)   # Позиции в 3D пространстве
    
    # Расчеты
    total_price = Column(Float, nullable=False, default=0.0)
    total_weight = Column(Float, nullable=True)
    thermal_data = Column(JSON, nullable=True)
    
    # Метаданные
    notes = Column(String(1000), nullable=True)
    tags = Column(JSON, nullable=True)
    
    # Связи
    parent_id = Column(UUID(as_uuid=True), ForeignKey('cabinet_configurations.id'), nullable=True)
    versions = relationship("CabinetConfiguration", backref="parent", remote_side=[id])
    
    def _repr_(self):
        return f"<CabinetConfiguration {self.name}: {self.width}x{self.height}x{self.depth}>"