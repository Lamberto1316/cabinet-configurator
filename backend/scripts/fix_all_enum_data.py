# fix_all_enum_data.py
import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT

DB_CONFIG = {
    'dbname': 'cabinet_configurator',
    'user': 'ваш_пользователь',
    'password': 'ваш_пароль',
    'host': 'localhost'
}

def fix_all_enum_data():
    conn = psycopg2.connect(**DB_CONFIG)
    conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
    cursor = conn.cursor()
    
    try:
        print("🔄 Исправление ВСЕХ Enum данных в БД...")
        
        # 1. Исправляем некорректные значения
        print("1. Заменяем 'string' на допустимые значения...")
        
        # shell_type: 'string' → 'scho70' (или другое значение по умолчанию)
        cursor.execute("""
            UPDATE cabinet_configurations 
            SET shell_type = 'scho70'
            WHERE shell_type = 'string'
        """)
        
        # wizard_step: 'string' → 'cabinet_selection'
        cursor.execute("""
            UPDATE cabinet_configurations 
            SET wizard_step = 'cabinet_selection'
            WHERE wizard_step = 'string'
        """)
        
        # service_type: 'string' → 'single_sided'
        cursor.execute("""
            UPDATE cabinet_configurations 
            SET service_type = 'single_sided'
            WHERE service_type = 'string'
        """)
        
        # 2. Приводим ВСЁ к нижнему регистру
        print("2. Приводим все значения к нижнему регистру...")
        cursor.execute("""
            UPDATE cabinet_configurations 
            SET 
                wizard_step = LOWER(wizard_step),
                service_type = LOWER(service_type),
                shell_type = LOWER(shell_type)
        """)
        
        # 3. Проверяем результаты
        print("\n✅ ИТОГОВЫЕ ДАННЫЕ:")
        
        # shell_type
        cursor.execute("""
            SELECT shell_type, COUNT(*) as count 
            FROM cabinet_configurations 
            GROUP BY shell_type 
            ORDER BY shell_type
        """)
        print("\n   shell_type:")
        for row in cursor.fetchall():
            print(f"     {row[0]}: {row[1]} записей")
        
        # wizard_step
        cursor.execute("""
            SELECT wizard_step, COUNT(*) as count 
            FROM cabinet_configurations 
            GROUP BY wizard_step 
            ORDER BY wizard_step
        """)
        print("\n   wizard_step:")
        for row in cursor.fetchall():
            print(f"     {row[0]}: {row[1]} записей")
        
        # service_type
        cursor.execute("""
            SELECT service_type, COUNT(*) as count 
            FROM cabinet_configurations 
            GROUP BY service_type 
            ORDER BY service_type
        """)
        print("\n   service_type:")
        for row in cursor.fetchall():
            print(f"     {row[0]}: {row[1]} записей")
        
        print(f"\n✅ Все записи обновлены!")
        
    except Exception as e:
        print(f"❌ Ошибка: {e}")
        conn.rollback()
    finally:
        cursor.close()
        conn.close()

if __name__ == "__main__":
    fix_all_enum_data()