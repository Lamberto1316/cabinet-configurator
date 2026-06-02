# check_shelltype.py
from app.core.database import SessionLocal
from sqlalchemy import text

db = SessionLocal()
try:
    # Получить все оболочки
    result = db.execute(text("""
        SELECT * FROM components 
        WHERE component_type = 'enclosure'
    """))
    
    rows = result.fetchall()
    print(f"Найдено {len(rows)} оболочек:")
    
    for row in rows:
        row_dict = dict(row._mapping)
        print(f"\n--- {row_dict.get('name', 'Без имени')} (ID: {row_dict.get('id')}) ---")
        
        # Показываем все поля
        for key, value in row_dict.items():
            if value is not None and value != '':
                print(f"  {key}: {value}")
        
finally:
    db.close()