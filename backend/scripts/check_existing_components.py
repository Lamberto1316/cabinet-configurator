# backend/scripts/check_existing_components.py
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy.orm import Session
from app.models import CabinetComponent
from app.core.database import engine

with Session(engine) as session:
    # Посчитаем по категориям
    print("📊 Количество компонентов по категориям:")
    categories = session.query(CabinetComponent.category).distinct().all()
    for cat in categories:
        count = session.query(CabinetComponent).filter(
            CabinetComponent.category == cat[0]
        ).count()
        print(f"  - {cat[0] or 'Без категории'}: {count} шт.")
    
    # Покажем примеры последних добавленных
    print("\n🔍 Примеры компонентов (последние 5):")
    recent = session.query(CabinetComponent).order_by(CabinetComponent.created_at.desc()).limit(5).all()
    for comp in recent:
        print(f"\n📦 {comp.name} ({comp.article})")
        print(f"   Категория: {comp.category}")
        print(f"   Подкатегория: {comp.subcategory}")
        print(f"   Описание: {comp.description[:50]}..." if comp.description else "   Описание: нет")
        print(f"   Цена: {comp.price} {comp.currency}")
        if comp.specifications:
            print(f"   Specifications: {comp.specifications}")