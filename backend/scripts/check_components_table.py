# backend/scripts/check_components_table.py
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import text
from app.core.database import engine

with engine.connect() as conn:
    # Проверим структуру таблицы
    result = conn.execute(text("""
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = 'components' 
        ORDER BY ordinal_position;
    """))
    
    print("📋 Структура таблицы 'components':")
    for row in result:
        print(f"  - {row[0]}: {row[1]}")
    
    # Проверим сколько уже есть записей
    result = conn.execute(text("SELECT COUNT(*) FROM components;"))
    count = result.fetchone()[0]
    print(f"\n📊 Всего записей в таблице 'components': {count}")
    
    # Проверим категории
    result = conn.execute(text("SELECT category, COUNT(*) FROM components GROUP BY category;"))
    print("\n📁 Категории компонентов:")
    for row in result:
        print(f"  - {row[0] or 'Без категории'}: {row[1]} шт.")