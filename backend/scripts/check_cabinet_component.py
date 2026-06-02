# backend/scripts/check_cabinet_component.py
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.models import CabinetComponent
from sqlalchemy import inspect

# Получаем информацию о полях модели
inspector = inspect(CabinetComponent)

print("📋 Поля модели CabinetComponent:")
for column in inspector.columns:
    print(f"  - {column.key}: {column.type}")

# Проверяем, есть ли поле 'description'
print("\n🔍 Проверка наличия полей:")
fields_to_check = ['description', 'logical_type', 'depth_mm']
for field in fields_to_check:
    has_field = hasattr(CabinetComponent, field)
    print(f"  - {field}: {'✅ Есть' if has_field else '❌ Нет'}")