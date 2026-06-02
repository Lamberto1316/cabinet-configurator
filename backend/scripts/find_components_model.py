# backend/scripts/find_components_model.py
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Импортируем все модели
from app.models import *
from sqlalchemy import inspect

# Проверим все модели
print("🔍 Поиск модели для таблицы 'components':")

# Получим все классы в модуле models
import inspect as pyinspect
import app.models as models_module

for name, obj in pyinspect.getmembers(models_module):
    if pyinspect.isclass(obj) and hasattr(obj, '__tablename__'):
        if obj.__tablename__ == 'components':
            print(f"✅ Найдена модель: {name}")
            print(f"   Таблица: {obj.__tablename__}")
            print("   Поля:")
            for column in inspect(obj).columns:
                print(f"     - {column.name}: {column.type}")
            break
else:
    print("❌ Модель для таблицы 'components' не найдена")
    
# Давайте просто создадим модель на лету
print("\n🛠️ Создадим модель для работы с таблицей 'components':")
from sqlalchemy import Column, Integer, String, Float, Text, TIMESTAMP
from sqlalchemy.dialects.postgresql import UUID
import uuid

class Component:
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
    
print("✅ Модель создана (для использования в скрипте)")