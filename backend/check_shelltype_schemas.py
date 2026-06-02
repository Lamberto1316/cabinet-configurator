# check_shelltype.py
from app.core.database import SessionLocal, engine
from sqlalchemy import inspect

inspector = inspect(engine)

print("Структура таблицы 'components':")
print("-" * 50)

# Показать все колонки
columns = inspector.get_columns('components')
for column in columns:
    print(f"{column['name']}: {column['type']}")

print("\n" + "=" * 50 + "\n")

# Теперь получить данные
db = SessionLocal()
try:
    result = db.execute(text("""
        SELECT id, name, component_type, enclosure_type, shell_type, svg_file
        FROM components 
        WHERE component_type = 'enclosure'
        LIMIT 5
    """))
    
    rows = result.fetchall()
    print(f"Найдено {len(rows)} оболочек (первые 5):")
    
    for row in rows:
        row_dict = dict(row._mapping)
        print(f"\n{row_dict.get('name', 'Без имени')}:")
        print(f"  id: {row_dict.get('id')}")
        print(f"  component_type: {row_dict.get('component_type')}")
        print(f"  enclosure_type: {row_dict.get('enclosure_type')}")
        print(f"  shell_type: {row_dict.get('shell_type')}")
        print(f"  svg_file: {row_dict.get('svg_file')}")
        
finally:
    db.close()