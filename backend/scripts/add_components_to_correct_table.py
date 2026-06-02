# backend/scripts/add_components_to_correct_table.py
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy.orm import Session
from sqlalchemy import Column, Integer, String, Float, TIMESTAMP
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy import create_engine
import uuid
from datetime import datetime

# Создадим базовый класс
Base = declarative_base()

# Определим модель для таблицы components
class Component(Base):
    __tablename__ = 'components'
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    article = Column(String(50))
    name = Column(String(200))
    category = Column(String(50))
    component_type = Column(String(20))
    poles = Column(Integer)
    width_mm = Column(Integer)
    height_mm = Column(Integer)
    rated_current = Column(String(20))
    breaking_capacity = Column(String(20))
    characteristic = Column(String(10))
    manufacturer = Column(String(100))
    price = Column(Float)
    svg_file = Column(String(500))
    svg_url = Column(String(500))
    created_at = Column(TIMESTAMP)
    updated_at = Column(TIMESTAMP)

def add_components():
    """Добавляем компоненты в таблицу components"""
    
    components = [
        # ВЕРТИКАЛЬНЫЕ СТОЙКИ
        {
            "article": "VS-20x20-1800",
            "name": "Вертикальная стойка 20x20",
            "category": "structural",
            "component_type": "structural",
            "poles": None,
            "width_mm": 20,
            "height_mm": 1800,
            "rated_current": None,
            "breaking_capacity": None,
            "characteristic": None,
            "manufacturer": "Standard",
            "price": 450.00,
            "svg_file": "components/structural/vertical_support_20x20.svg",
            "svg_url": "/api/dwg-templates/components/structural/vertical_support_20x20.svg",
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        },
        {
            "article": "VS-30x30-1800",
            "name": "Вертикальная стойка 30x30",
            "category": "structural",
            "component_type": "structural",
            "poles": None,
            "width_mm": 30,
            "height_mm": 1800,
            "rated_current": None,
            "breaking_capacity": None,
            "characteristic": None,
            "manufacturer": "Standard",
            "price": 550.00,
            "svg_file": "components/structural/vertical_support_30x30.svg",
            "svg_url": "/api/dwg-templates/components/structural/vertical_support_30x30.svg",
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        },
        
        # МОНТАЖНЫЕ ПАНЕЛИ
        {
            "article": "MP-600x50",
            "name": "Монтажная панель 600x50",
            "category": "panels",
            "component_type": "mounting_panel",
            "poles": None,
            "width_mm": 600,
            "height_mm": 50,
            "rated_current": None,
            "breaking_capacity": None,
            "characteristic": None,
            "manufacturer": "Standard",
            "price": 1200.00,
            "svg_file": "components/panels/mounting_panel_600x50.svg",
            "svg_url": "/api/dwg-templates/components/panels/mounting_panel_600x50.svg",
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        },
        {
            "article": "MP-800x50",
            "name": "Монтажная панель 800x50",
            "category": "panels",
            "component_type": "mounting_panel",
            "poles": None,
            "width_mm": 800,
            "height_mm": 50,
            "rated_current": None,
            "breaking_capacity": None,
            "characteristic": None,
            "manufacturer": "Standard",
            "price": 1500.00,
            "svg_file": "components/panels/mounting_panel_800x50.svg",
            "svg_url": "/api/dwg-templates/components/panels/mounting_panel_800x50.svg",
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        },
        
        # DIN-РЕЙКИ
        {
            "article": "DR-35-600",
            "name": "DIN-рейка 35мм (600мм)",
            "category": "accessories",
            "component_type": "din_rail",
            "poles": None,
            "width_mm": 600,
            "height_mm": 7.5,
            "rated_current": None,
            "breaking_capacity": None,
            "characteristic": None,
            "manufacturer": "Standard",
            "price": 250.00,
            "svg_file": "components/accessories/din_rail_600mm.svg",
            "svg_url": "/api/dwg-templates/components/accessories/din_rail_600mm.svg",
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        },
        {
            "article": "DR-35-800",
            "name": "DIN-рейка 35мм (800мм)",
            "category": "accessories",
            "component_type": "din_rail",
            "poles": None,
            "width_mm": 800,
            "height_mm": 7.5,
            "rated_current": None,
            "breaking_capacity": None,
            "characteristic": None,
            "manufacturer": "Standard",
            "price": 320.00,
            "svg_file": "components/accessories/din_rail_800mm.svg",
            "svg_url": "/api/dwg-templates/components/accessories/din_rail_800mm.svg",
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        },
        
        # АВТОМАТИЧЕСКИЕ ВЫКЛЮЧАТЕЛИ (ГРУППИРУЕМ ПО ПОЛЮСАМ)
        {
            "article": "MCB-1P-C10",
            "name": "Автоматический выключатель 1-полюсный",
            "category": "circuit_breakers",
            "component_type": "circuit_breaker",
            "poles": 1,
            "width_mm": 18,
            "height_mm": 90,
            "rated_current": "10",
            "breaking_capacity": "6",
            "characteristic": "C",
            "manufacturer": "IEK",
            "price": 450.00,
            "svg_file": "components/circuit_breakers/1p_breaker.svg",
            "svg_url": "/api/dwg-templates/components/circuit_breakers/1p_breaker.svg",
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        },
        {
            "article": "MCB-2P-C16",
            "name": "Автоматический выключатель 2-полюсный",
            "category": "circuit_breakers",
            "component_type": "circuit_breaker",
            "poles": 2,
            "width_mm": 36,
            "height_mm": 90,
            "rated_current": "16",
            "breaking_capacity": "6",
            "characteristic": "C",
            "manufacturer": "IEK",
            "price": 680.00,
            "svg_file": "components/circuit_breakers/2p_breaker.svg",
            "svg_url": "/api/dwg-templates/components/circuit_breakers/2p_breaker.svg",
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        },
        {
            "article": "MCB-3P-C25",
            "name": "Автоматический выключатель 3-полюсный",
            "category": "circuit_breakers",
            "component_type": "circuit_breaker",
            "poles": 3,
            "width_mm": 54,
            "height_mm": 90,
            "rated_current": "25",
            "breaking_capacity": "6",
            "characteristic": "C",
            "manufacturer": "IEK",
            "price": 920.00,
            "svg_file": "components/circuit_breakers/3p_breaker.svg",
            "svg_url": "/api/dwg-templates/components/circuit_breakers/3p_breaker.svg",
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        }
    ]
    
    # Используем engine из database.py
    from app.core.database import engine
    
    with Session(engine) as session:
        added_count = 0
        
        for comp_data in components:
            try:
                # Проверяем, нет ли уже такого компонента
                existing = session.query(Component).filter(
                    Component.article == comp_data["article"]
                ).first()
                
                if not existing:
                    # Создаем новый компонент
                    component = Component(**comp_data)
                    session.add(component)
                    added_count += 1
                    print(f"✅ Добавлен: {comp_data['name']}")
                else:
                    print(f"⚠️ Уже существует: {comp_data['name']}")
                    
            except Exception as e:
                print(f"❌ Ошибка при добавлении {comp_data['name']}: {str(e)}")
                import traceback
                traceback.print_exc()
        
        session.commit()
        
        print(f"\n🎯 ИТОГ:")
        print(f"   ✅ Добавлено новых: {added_count}")
        print(f"   📦 Всего компонентов в таблице: {session.query(Component).count()}")
        
        # Покажем категории
        print(f"\n📁 Категории в таблице components:")
        from sqlalchemy import func
        categories = session.query(Component.category, func.count(Component.id)).group_by(Component.category).all()
        for cat, count in categories:
            print(f"   - {cat}: {count} шт.")

if __name__ == "__main__":
    add_components()