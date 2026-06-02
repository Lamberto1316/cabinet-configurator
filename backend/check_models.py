# backend/check_models.py
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import inspect
from app.core.database import engine

# Проверяем существующие таблицы
inspector = inspect(engine)
tables = inspector.get_table_names()
print("📊 Существующие таблицы в БД:")
for table in tables:
    print(f"  - {table}")
    
# Проверим колонки таблицы components
if 'components' in tables:
    print("\n📋 Колонки таблицы 'components':")
    columns = inspector.get_columns('components')
    for column in columns:
        print(f"  - {column['name']}: {column['type']}")