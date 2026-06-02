# backend/scripts/check_all_fields.py
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.models import CabinetComponent

print("📋 Все поля модели CabinetComponent:")
for column in CabinetComponent.__table__.columns:
    print(f"  - {column.name}: {column.type}")

# Проверим, какие поля уже используются для группировки
print("\n🔍 Проверим существующие данные:")
from sqlalchemy.orm import Session
from app.core.database import engine

with Session(engine) as session:
    # Возьмем первый компонент как пример
    sample = session.query(CabinetComponent).first()
    if sample:
        print("Пример существующего компонента:")
        for key in dir(sample):
            if not key.startswith('_') and not callable(getattr(sample, key)):
                value = getattr(sample, key)
                if value is not None and key not in ['id', 'created_at', 'updated_at']:
                    print(f"  - {key}: {value}")