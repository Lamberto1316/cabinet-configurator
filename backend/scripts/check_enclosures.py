# Создайте скрипт для проверки
# backend/check_enclosures.py

import sys
sys.path.append('.')
from app.core.database import SessionLocal
from app.models import CabinetComponent

def check_enclosures():
    db = SessionLocal()
    try:
        print("🔍 Проверка оболочек в БД...")
        
        # Все оболочки (base_cabinet)
        enclosures = db.query(CabinetComponent).filter(
            CabinetComponent.category == "base_cabinet"
        ).all()
        
        print(f"✅ Найдено оболочек: {len(enclosures)}")
        
        for i, enc in enumerate(enclosures, 1):
            print(f"\n{i}. {enc.name} (ID: {enc.id})")
            print(f"   Артикул: {enc.article}")
            print(f"   Категория: {enc.category}")
            print(f"   Тип оболочки: {enc.shell_type}")
            print(f"   SVG путь: {enc.model_3d_path}")
            print(f"   bounding_box: {enc.bounding_box}")
            print(f"   Активен: {enc.is_active}")
        
        if len(enclosures) == 0:
            print("\n⚠️  Оболочки не найдены! Нужно создать тестовые данные.")
            print("Создаю тестовую оболочку...")
            
            test_enclosure = CabinetComponent(
                article="SHCH70-001",
                name="ЩО-70 Стандарт",
                category="base_cabinet",
                shell_type="scho70",  # Используйте значение из Enum
                description="Базовый шкаф ЩО-70",
                price=15000.0,
                manufacturer="ЭлектроСила",
                model="ЩО-70",
                bounding_box={"width": 600, "height": 2000, "depth": 400},
                model_3d_path="models/enclosures/scho70_600x2000x400.glb"
            )
            
            db.add(test_enclosure)
            db.commit()
            print("✅ Тестовая оболочка создана!")
            
    finally:
        db.close()

if __name__ == "__main__":
    check_enclosures()