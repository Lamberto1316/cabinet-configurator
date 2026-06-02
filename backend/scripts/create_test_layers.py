# backend/scripts/create_test_layers.py
import sys
import uuid
sys.path.append('.')
from app.core.database import SessionLocal
from app.models import CabinetConfiguration, CabinetLayer, ComponentTemplate
from datetime import datetime

def create_test_layers():
    db = SessionLocal()
    try:
        # Получаем первый шкаф
        cabinet = db.query(CabinetConfiguration).first()
        if not cabinet:
            print("❌ Нет шкафов в БД")
            return
        
        print(f"📦 Найден шкаф: {cabinet.name} (ID: {cabinet.id})")
        
        # Удаляем старые слои
        db.query(CabinetLayer).filter(
            CabinetLayer.cabinet_config_id == cabinet.id
        ).delete()
        
        # Создаем базовый слой
        base_layer = CabinetLayer(
            id=uuid.uuid4(),
            cabinet_config_id=cabinet.id,
            layer_type='base',
            name='Базовый корпус',
            position_x=0,
            position_y=0,
            width=cabinet.width,
            height=cabinet.height,
            z_index=1,
            is_visible=True,
            is_locked=False,
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )
        db.add(base_layer)
        
        # Создаем дверной слой
        door_layer = CabinetLayer(
            id=uuid.uuid4(),
            cabinet_config_id=cabinet.id,
            layer_type='door',
            name='Дверь',
            position_x=0,
            position_y=0,
            width=cabinet.width,
            height=cabinet.height,
            z_index=10,
            is_visible=True,
            is_locked=False,
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )
        db.add(door_layer)
        
        # Создаем компонент (для теста)
        component_layer = CabinetLayer(
            id=uuid.uuid4(),
            cabinet_config_id=cabinet.id,
            layer_type='component',
            name='Автоматический выключатель',
            position_x=100,
            position_y=500,
            width=54,
            height=85,
            z_index=20,
            is_visible=True,
            is_locked=False,
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )
        db.add(component_layer)
        
        db.commit()
        print(f"✅ Создано 3 тестовых слоя для шкафа {cabinet.name}")
        
    except Exception as e:
        print(f"❌ Ошибка: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    create_test_layers()