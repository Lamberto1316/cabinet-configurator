# backend/scripts/seed_cabinet_components.py
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import SessionLocal
from app.models import CabinetComponent
import uuid

def seed_components():
    db = SessionLocal()
    
    # Базовые компоненты для каждой категории мастера
    component_templates = [
        # --- Двери (Шаг 3) ---
        {
            "name": "Дверь стандартная глухая",
            "category": "door",
            "article": "DR-ST-01",
            "description": "Стандартная глухая дверь из стали",
            "price": 12500.00,
            "material": "сталь",
            "color": "RAL 7035",
            "specifications": {"width": 600, "height": 1800, "thickness": 2.0}
        },
        {
            "name": "Дверь со стеклом",
            "category": "door", 
            "article": "DR-GL-02",
            "description": "Дверь со смотровым окном из закаленного стекла",
            "price": 18700.00,
            "material": "сталь/стекло",
            "specifications": {"width": 600, "height": 1800, "window_size": "200x300"}
        },
        
        # --- Задние стенки (Шаг 4) ---
        {
            "name": "Задняя стенка перфорированная",
            "category": "back_wall",
            "article": "BW-PF-01",
            "description": "Перфорированная стенка для вентиляции",
            "price": 8500.00,
            "material": "сталь",
            "specifications": {"thickness": 1.5, "perforation": "yes"}
        },
        
        # --- Боковые стенки (Шаг 5) ---
        {
            "name": "Боковая стенка стандартная",
            "category": "side_wall", 
            "article": "SW-ST-01",
            "description": "Стандартная боковая стенка",
            "price": 9200.00,
            "material": "сталь",
            "specifications": {"thickness": 1.5}
        },
        
        # --- Кабельные фланцы (Шаг 6) ---
        {
            "name": "Кабельный фланец PG9",
            "category": "cable_flange",
            "article": "CF-PG9-01",
            "description": "Фланец с сальниками PG9",
            "price": 1200.00,
            "specifications": {"holes": 4, "size": "PG9"}
        },
        
        # --- Рым-болты (Шаг 7) ---
        {
            "name": "Рым-болт стальной M10",
            "category": "lifting_lug",
            "article": "RB-M10-01",
            "description": "Стальной рым-болт для подъёма",
            "price": 800.00,
            "material": "сталь",
            "specifications": {"thread": "M10", "load_capacity": 150}
        },
        
        # --- Цоколи (Шаг 8) ---
        {
            "name": "Цоколь регулируемый 100мм",
            "category": "base",
            "article": "BS-ADJ-01",
            "description": "Регулируемый цоколь высотой 100мм",
            "price": 6500.00,
            "specifications": {"height": 100, "adjustable": True}
        },
    ]
    
    try:
        for comp_data in component_templates:
            # Проверяем, существует ли уже такой компонент
            existing = db.query(CabinetComponent).filter(
                CabinetComponent.article == comp_data["article"]
            ).first()
            
            if not existing:
                new_component = CabinetComponent(
                    id=uuid.uuid4(),
                    **comp_data
                )
                db.add(new_component)
                print(f"Добавлен: {comp_data['article']} - {comp_data['name']}")
            else:
                print(f"Уже существует: {comp_data['article']}")
        
        db.commit()
        print(f"✅ Успешно добавлено {len(component_templates)} тестовых компонентов.")
        
    except Exception as e:
        db.rollback()
        print(f"❌ Ошибка: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed_components()