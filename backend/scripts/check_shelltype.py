# Запустите в консоли Python или создайте скрипт:

from app.core.database import SessionLocal

db = SessionLocal()
try:
    # Получить все оболочки
    result = db.execute("""
        SELECT id, name, component_type, enclosure_type, shell_type, svg_file
        FROM components 
        WHERE component_type = 'enclosure'
    """)
    
    rows = result.fetchall()
    print(f"Найдено {len(rows)} оболочек:")
    
    for row in rows:
        row_dict = dict(row._mapping)
        print(f"\n{row_dict['name']}:")
        print(f"  enclosure_type: {row_dict.get('enclosure_type')}")
        print(f"  shell_type: {row_dict.get('shell_type')}")
        print(f"  svg_file: {row_dict.get('svg_file')}")
        
finally:
    db.close()