# backend/scripts/add_structural_components_fixed.py
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy.orm import Session
from app.models import CabinetComponent
from app.core.database import engine
from datetime import datetime

def add_structural_components():
    """Добавляем структурные компоненты в БД с существующими полями"""
    
    # Сначала проверим какие поля есть в модели
    model_fields = [column.key for column in CabinetComponent.__table__.columns]
    print("📋 Доступные поля в модели:")
    for field in model_fields:
        print(f"  - {field}")
    
    # Создаем компоненты только с существующими полями
    structural_components = []
    
    # ВЕРТИКАЛЬНЫЕ СТОЙКИ (используем 'category' для группировки)
    vertical_support = {
        "article": "VS-20x20-1800",
        "name": "Вертикальная стойка 20x20",
        "category": "structural",  # Используем category вместо component_type
        "width_mm": 20,
        "height_mm": 1800,
        "manufacturer": "Standard",
        "price": 450.00,
        "description": "Вертикальная стойка для крепления монтажных панелей",
        "svg_file": "components/structural/vertical_support_20x20.svg",
        "svg_url": "/api/dwg-templates/components/structural/vertical_support_20x20.svg",
        "created_at": datetime.now(),
        "updated_at": datetime.now()
    }
    # Убираем поля, которых нет в модели
    vertical_support = {k: v for k, v in vertical_support.items() if k in model_fields}
    structural_components.append(vertical_support)
    
    structural_components.append({
        k: v for k, v in {
            "article": "VS-30x30-1800",
            "name": "Вертикальная стойка 30x30",
            "category": "structural",
            "width_mm": 30,
            "height_mm": 1800,
            "manufacturer": "Standard",
            "price": 550.00,
            "description": "Усиленная вертикальная стойка",
            "svg_file": "components/structural/vertical_support_30x30.svg",
            "svg_url": "/api/dwg-templates/components/structural/vertical_support_30x30.svg",
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        }.items() if k in model_fields
    })
    
    # МОНТАЖНЫЕ ПАНЕЛИ
    structural_components.append({
        k: v for k, v in {
            "article": "MP-600x50",
            "name": "Монтажная панель 600x50",
            "category": "panels",
            "width_mm": 600,
            "height_mm": 50,
            "manufacturer": "Standard",
            "price": 1200.00,
            "description": "Монтажная панель для установки DIN-реек",
            "svg_file": "components/panels/mounting_panel_600x50.svg",
            "svg_url": "/api/dwg-templates/components/panels/mounting_panel_600x50.svg",
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        }.items() if k in model_fields
    })
    
    structural_components.append({
        k: v for k, v in {
            "article": "MP-800x50",
            "name": "Монтажная панель 800x50",
            "category": "panels",
            "width_mm": 800,
            "height_mm": 50,
            "manufacturer": "Standard",
            "price": 1500.00,
            "description": "Широкая монтажная панель",
            "svg_file": "components/panels/mounting_panel_800x50.svg",
            "svg_url": "/api/dwg-templates/components/panels/mounting_panel_800x50.svg",
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        }.items() if k in model_fields
    })
    
    # DIN-РЕЙКИ
    structural_components.append({
        k: v for k, v in {
            "article": "DR-35-600",
            "name": "DIN-рейка 35мм (600мм)",
            "category": "accessories",
            "width_mm": 600,
            "height_mm": 7.5,
            "manufacturer": "Standard",
            "price": 250.00,
            "description": "DIN-рейка длиной 600мм для модульного оборудования",
            "svg_file": "components/accessories/din_rail_600mm.svg",
            "svg_url": "/api/dwg-templates/components/accessories/din_rail_600mm.svg",
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        }.items() if k in model_fields
    })
    
    structural_components.append({
        k: v for k, v in {
            "article": "DR-35-800",
            "name": "DIN-рейка 35мм (800мм)",
            "category": "accessories",
            "width_mm": 800,
            "height_mm": 7.5,
            "manufacturer": "Standard",
            "price": 320.00,
            "description": "DIN-рейка длиной 800мм",
            "svg_file": "components/accessories/din_rail_800mm.svg",
            "svg_url": "/api/dwg-templates/components/accessories/din_rail_800mm.svg",
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        }.items() if k in model_fields
    })
    
    # АВТОМАТИЧЕСКИЕ ВЫКЛЮЧАТЕЛИ (группируем по количеству полюсов через поле 'poles')
    structural_components.append({
        k: v for k, v in {
            "article": "MCB-1P-C10",
            "name": "Автоматический выключатель 1-полюсный C10",
            "category": "circuit_breakers",
            "width_mm": 18,
            "height_mm": 90,
            "poles": 1,
            "rated_current": "10",
            "breaking_capacity": "6",
            "characteristic": "C",
            "manufacturer": "IEK",
            "price": 450.00,
            "description": "1-полюсный автоматический выключатель C10 6кА",
            "svg_file": "components/circuit_breakers/1p_module.svg",
            "svg_url": "/api/dwg-templates/components/circuit_breakers/1p_module.svg",
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        }.items() if k in model_fields
    })
    
    structural_components.append({
        k: v for k, v in {
            "article": "MCB-2P-C16",
            "name": "Автоматический выключатель 2-полюсный C16",
            "category": "circuit_breakers",
            "width_mm": 36,
            "height_mm": 90,
            "poles": 2,
            "rated_current": "16",
            "breaking_capacity": "6",
            "characteristic": "C",
            "manufacturer": "IEK",
            "price": 680.00,
            "description": "2-полюсный автоматический выключатель C16 6кА",
            "svg_file": "components/circuit_breakers/2p_module.svg",
            "svg_url": "/api/dwg-templates/components/circuit_breakers/2p_module.svg",
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        }.items() if k in model_fields
    })
    
    structural_components.append({
        k: v for k, v in {
            "article": "MCB-3P-C25",
            "name": "Автоматический выключатель 3-полюсный C25",
            "category": "circuit_breakers",
            "width_mm": 54,
            "height_mm": 90,
            "poles": 3,
            "rated_current": "25",
            "breaking_capacity": "6",
            "characteristic": "C",
            "manufacturer": "IEK",
            "price": 920.00,
            "description": "3-полюсный автоматический выключатель C25 6кА",
            "svg_file": "components/circuit_breakers/3p_module.svg",
            "svg_url": "/api/dwg-templates/components/circuit_breakers/3p_module.svg",
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        }.items() if k in model_fields
    })
    
    print(f"\n📦 Будет добавлено {len(structural_components)} компонентов")
    
    with Session(engine) as session:
        added_count = 0
        updated_count = 0
        errors = []
        
        for comp_data in structural_components:
            try:
                # Проверяем по article (уникальный артикул)
                existing = session.query(CabinetComponent).filter(
                    CabinetComponent.article == comp_data["article"]
                ).first()
                
                if not existing:
                    # Добавляем новый компонент
                    component = CabinetComponent(**comp_data)
                    session.add(component)
                    added_count += 1
                    print(f"✅ Добавлен: {comp_data['name']} ({comp_data['article']})")
                else:
                    # Обновляем существующий
                    for key, value in comp_data.items():
                        if hasattr(existing, key) and key not in ['id', 'created_at']:
                            setattr(existing, key, value)
                    existing.updated_at = datetime.now()
                    updated_count += 1
                    print(f"🔄 Обновлен: {comp_data['name']} ({comp_data['article']})")
                    
            except Exception as e:
                error_msg = f"❌ Ошибка: {comp_data['name']} - {str(e)}"
                errors.append(error_msg)
                print(error_msg)
        
        try:
            session.commit()
            print(f"\n📊 ИТОГ:")
            print(f"   ✅ Добавлено новых: {added_count}")
            print(f"   🔄 Обновлено существующих: {updated_count}")
            print(f"   ❌ Ошибок: {len(errors)}")
            
            # Общее количество в БД
            total = session.query(CabinetComponent).count()
            print(f"   📋 Всего компонентов в БД: {total}")
            
            # Покажем категории, которые теперь есть
            print(f"\n📁 Категории в БД:")
            categories = session.query(CabinetComponent.category).distinct().all()
            for cat in categories:
                count = session.query(CabinetComponent).filter(
                    CabinetComponent.category == cat[0]
                ).count()
                print(f"   - {cat[0] or 'Без категории'}: {count} шт.")
            
        except Exception as e:
            session.rollback()
            print(f"❌ Ошибка коммита: {str(e)}")

if __name__ == "__main__":
    add_structural_components()