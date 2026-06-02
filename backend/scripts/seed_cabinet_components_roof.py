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
       
# --- IP-защита и крыши (Шаг 2) ---
{
    "name": "Крыша стандартная IP54",
    "category": "ip_roof",
    "article": "ROOF-IP54-01",
    "description": "Стандартная крыша со степенью защиты IP54",
    "price": 8500.00,
    "material": "сталь",
    "color": "RAL 7035",
    "specifications": {"ip_rating": "IP54", "type": "standard", "thickness": 1.5}
},
{
    "name": "Крыша с козырьком IP65",
    "category": "ip_roof", 
    "article": "ROOF-IP65-02",
    "description": "Крыша с защитным козырьком, степень защиты IP65",
    "price": 12500.00,
    "material": "сталь",
    "color": "RAL 7035",
    "specifications": {"ip_rating": "IP65", "type": "canopy", "thickness": 2.0}
},
{
    "name": "Крыша двойная с вентиляцией",
    "category": "ip_roof",
    "article": "ROOF-VENT-03",
    "description": "Двойная крыша с системой естественной вентиляции",
    "price": 15200.00,
    "material": "сталь",
    "specifications": {"ip_rating": "IP55", "type": "ventilated", "thickness": 1.8}
},
{
    "name": "Защита IP66 с подогревом",
    "category": "ip_roof",
    "article": "ROOF-HEAT-04",
    "description": "Крыша с подогревом для холодного климата",
    "price": 21000.00,
    "material": "stainless_steel",
    "specifications": {"ip_rating": "IP66", "type": "heated", "thickness": 2.5}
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