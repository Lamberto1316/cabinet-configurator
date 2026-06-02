# backend/scripts/seed_cabinet_models.py
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import SessionLocal
from app.models import CabinetConfiguration  # Это модель ШКАФА, а не компонента!
import uuid
from datetime import datetime

def seed_cabinet_models():
    db = SessionLocal()
    
    # Базовые модели шкафов для каждого типа оболочки
    cabinet_models = [
        # --- ЩО70 (scho70) ---
        {
            "name": "ЩО70-600x800x300",
            "shell_type": "scho70",
            "description": "Навесной шкаф ЩО70 стандартный",
            "width": 600,
            "height": 800,
            "depth": 300,
            "ip_rating": "IP54",
            "material_type": "steel",
            "wizard_step": 0,
            "total_price": 45000.00,
            "total_weight": 85.5
        },
        {
            "name": "ЩО70-800x2000x400",
            "shell_type": "scho70",
            "description": "Напольный шкаф ЩО70 увеличенный",
            "width": 800,
            "height": 2000,
            "depth": 400,
            "ip_rating": "IP54",
            "material_type": "steel",
            "wizard_step": 0,
            "total_price": 78000.00,
            "total_weight": 150.0
        },
        
        # --- ВРУ-1 (vru1) ---
        {
            "name": "ВРУ1-1-400x600x250",
            "shell_type": "vru1",
            "description": "Вводно-распределительное устройство 1-й категории",
            "width": 400,
            "height": 600,
            "depth": 250,
            "ip_rating": "IP65",
            "material_type": "steel",
            "wizard_step": 0,
            "total_price": 32000.00,
            "total_weight": 45.0
        },
        
        # --- Ампер-С (amper_s) ---
        {
            "name": "Ампер-С-600x1800x350",
            "shell_type": "amper_s",
            "description": "Шкаф серии С для автоматизации",
            "width": 600,
            "height": 1800,
            "depth": 350,
            "ip_rating": "IP55",
            "material_type": "steel",
            "wizard_step": 0,
            "total_price": 65000.00,
            "total_weight": 120.0
        },
        
        # --- Ампер-К (amper_k) ---
        {
            "name": "Ампер-К-800x2200x400",
            "shell_type": "amper_k",
            "description": "Шкаф серии К с усиленной конструкцией",
            "width": 800,
            "height": 2200,
            "depth": 400,
            "ip_rating": "IP66",
            "material_type": "stainless_steel",
            "wizard_step": 0,
            "total_price": 125000.00,
            "total_weight": 180.0
        },
        
        # --- Ампер-ММС (amper_mmc) ---
        {
            "name": "Ампер-ММС-600x2000x400",
            "shell_type": "amper_mmc",
            "description": "Модульный шкаф с ячейками",
            "width": 600,
            "height": 2000,
            "depth": 400,
            "ip_rating": "IP55",
            "material_type": "steel",
            "wizard_step": 0,
            "total_price": 95000.00,
            "total_weight": 140.0
        },
    ]
    
    try:
        for cabinet_data in cabinet_models:
            # Проверяем, существует ли уже такая модель
            existing = db.query(CabinetConfiguration).filter(
                CabinetConfiguration.name == cabinet_data["name"],
                CabinetConfiguration.shell_type == cabinet_data["shell_type"]
            ).first()
            
            if not existing:
                new_cabinet = CabinetConfiguration(
                    id=uuid.uuid4(),
                    **cabinet_data,
                    created_at=datetime.now(),
                    updated_at=datetime.now()
                )
                db.add(new_cabinet)
                print(f"✅ Добавлен шкаф: {cabinet_data['name']} ({cabinet_data['shell_type']})")
            else:
                print(f"⚠️ Уже существует: {cabinet_data['name']}")
        
        db.commit()
        print(f"\n🎉 Успешно добавлено {len(cabinet_models)} моделей шкафов!")
        print("Типы оболочек: ЩО70, ВРУ-1, Ампер-С, Ампер-К, Ампер-ММС")
        
    except Exception as e:
        db.rollback()
        print(f"❌ Ошибка: {e}")
        import traceback
        traceback.print_exc()
    finally:
        db.close()

if __name__ == "__main__":
    seed_cabinet_models()