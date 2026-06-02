# backend/app/api/components.py - СИНХРОННАЯ ВЕРСИЯ
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import text
import pandas as pd
from io import BytesIO
from pathlib import Path
import uuid
from typing import Optional, List
import urllib.parse
import logging

# Используем синхронную get_db
from app.core.database import get_db
from app.models import CabinetComponent  # Импортируем вашу модель CabinetComponent

router = APIRouter(prefix="/components", tags=["components"])
logger = logging.getLogger(__name__)

@router.post("/import-excel")
def import_components_from_excel(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """Импорт компонентов из Excel файла"""
    
    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(400, "Только Excel файлы (.xlsx, .xls)")
    
    try:
        # Читаем Excel
        contents = file.file.read()
        df = pd.read_excel(BytesIO(contents))
        
        print(f"📥 Загружен Excel: {len(df)} строк")
        print(f"Колонки: {list(df.columns)}")
        
        # Упрощаем обработку колонок
        column_mapping = {
            'Артикул': 'article',
            'Название': 'name', 
            'Категория': 'category',
            'Полюсы': 'poles',
            'Ширина_мм': 'width_mm',
            'Высота_мм': 'height_mm',
            'Ном_ток_А': 'rated_current',
            'ПКС_кА': 'breaking_capacity',
            'Характеристика': 'characteristic',
            'Производитель': 'manufacturer',
            'Цена_руб': 'price',
            'SVG_файл': 'svg_file'
        }
        
        # Переименовываем только существующие колонки
        for ru_name, en_name in column_mapping.items():
            if ru_name in df.columns:
                df.rename(columns={ru_name: en_name}, inplace=True)
        
        # Проверяем какие колонки получились
        print(f"После переименования: {list(df.columns)}")
        
        # Проверяем обязательные колонки
        required_columns = ['article', 'name', 'width_mm', 'height_mm']
        for col in required_columns:
            if col not in df.columns:
                raise HTTPException(400, f"Отсутствует обязательная колонка: '{col}'")
        
        # Если нет category, добавляем по умолчанию
        if 'category' not in df.columns:
            df['category'] = 'unknown'
            print("⚠️ Колонка 'category' не найдена, используем 'unknown'")
        
        imported_count = 0
        errors = []
        
        for index, row in df.iterrows():
            try:
                # Пропускаем пустые строки
                if pd.isna(row.get('article')) or str(row.get('article')).strip() == '':
                    continue
                
                # Определяем тип (оболочка или компонент)
                category = str(row.get('category', 'unknown')).lower().strip()
                if category == 'enclosure':
                    component_type = 'enclosure'
                    poles = None
                else:
                    component_type = 'component'
                    poles = int(row['poles']) if pd.notna(row.get('poles')) else None
                
                # Подготавливаем данные
                component_data = {
                    "id": str(uuid.uuid4()),
                    "article": str(row['article']).strip(),
                    "name": str(row.get('name', 'Без названия')).strip(),
                    "category": category,
                    "component_type": component_type,
                    "poles": poles,
                    "width_mm": int(row['width_mm']) if pd.notna(row.get('width_mm')) else 18,
                    "height_mm": int(row['height_mm']) if pd.notna(row.get('height_mm')) else 90,
                    "rated_current": str(row['rated_current']).strip() if pd.notna(row.get('rated_current')) else None,
                    "breaking_capacity": str(row['breaking_capacity']).strip() if pd.notna(row.get('breaking_capacity')) else None,
                    "characteristic": str(row['characteristic']).strip() if pd.notna(row.get('characteristic')) else None,
                    "manufacturer": str(row['manufacturer']).strip() if pd.notna(row.get('manufacturer')) else None,
                    "price": float(row['price']) if pd.notna(row.get('price')) else 0.0,
                    "svg_file": str(row['svg_file']).strip() if pd.notna(row.get('svg_file')) else ''
                }
                
                print(f"Обработка: {component_data['article']}")
                
                # Вставляем или обновляем запись
                db.execute(text("""
                    INSERT INTO components 
                    (id, article, name, category, component_type, poles, width_mm, height_mm, 
                     rated_current, breaking_capacity, characteristic, manufacturer, price, svg_file)
                    VALUES 
                    (:id, :article, :name, :category, :component_type, :poles, :width_mm, :height_mm,
                     :rated_current, :breaking_capacity, :characteristic, :manufacturer, :price, :svg_file)
                    ON CONFLICT (article) DO UPDATE SET
                    name = EXCLUDED.name,
                    category = EXCLUDED.category,
                    component_type = EXCLUDED.component_type,
                    poles = EXCLUDED.poles,
                    width_mm = EXCLUDED.width_mm,
                    height_mm = EXCLUDED.height_mm,
                    rated_current = EXCLUDED.rated_current,
                    breaking_capacity = EXCLUDED.breaking_capacity,
                    characteristic = EXCLUDED.characteristic,
                    manufacturer = EXCLUDED.manufacturer,
                    price = EXCLUDED.price,
                    svg_file = EXCLUDED.svg_file,
                    updated_at = CURRENT_TIMESTAMP
                """), component_data)
                
                imported_count += 1
                
            except Exception as e:
                error_msg = f"Строка {index+2}: {str(e)}"
                errors.append(error_msg)
                print(f"✗ {error_msg}")
                continue
        
        db.commit()
        
        return {
            "status": "success",
            "imported": imported_count,
            "total": len(df),
            "errors": errors[:5] if errors else None
        }
        
    except Exception as e:
        db.rollback()
        print(f"❌ Критическая ошибка: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(500, f"Ошибка импорта: {str(e)}")
    finally:
        db.close()

@router.get("/test-db")
def test_db_connection(db: Session = Depends(get_db)):
    """Тест подключения к БД"""
    try:
        result = db.execute(text("SELECT 1 as test"))
        data = result.fetchone()
        
        result = db.execute(text("""
            SELECT EXISTS (
                SELECT FROM information_schema.tables 
                WHERE table_name = 'components'
            ) as table_exists
        """))
        table_exists = result.scalar()
        
        return {
            "status": "success",
            "db_test": data[0] if data else None,
            "components_table_exists": table_exists,
            "message": "Синхронное подключение работает"
        }
    except Exception as e:
        return {
            "status": "error",
            "message": str(e)
        }

@router.get("/search")
def search_components(
    category: Optional[str] = Query(None),
    manufacturer: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """Поиск компонентов"""
    query = "SELECT * FROM components WHERE component_type = 'component'"
    params = {}
    
    if category:
        query += " AND category = :category"
        params['category'] = category
    
    if manufacturer:
        query += " AND manufacturer ILIKE :manufacturer"
        params['manufacturer'] = f"%{manufacturer}%"
    
    query += " ORDER BY category, name"
    
    result = db.execute(text(query), params)
    rows = result.fetchall()
    
    components = []
    for row in rows:
        comp_dict = dict(row._mapping)
        if comp_dict.get('svg_file'):
            comp_dict['svg_url'] = f"/api/dwg-templates/{comp_dict['svg_file']}"
        components.append(comp_dict)
    
    return components

@router.get("/with-urls")
async def get_components_with_urls(
    category: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """Получить компоненты с полными URL к SVG - УПРОЩЕННАЯ ВЕРСИЯ"""
    try:
        # Простой SQL запрос
        query = "SELECT * FROM components WHERE component_type != 'enclosure'"
        params = {}
        
        if category:
            query += " AND category = :category"
            params['category'] = category
        
        query += " ORDER BY category, name"
        
        result = db.execute(text(query), params)
        rows = result.fetchall()
        
        components = []
        for row in rows:
            row_dict = dict(row._mapping)
            
            # Преобразуем ID в строку
            row_dict['id'] = str(row_dict['id'])
            
            # Формируем SVG URL если есть svg_file
            if row_dict.get('svg_file'):
                svg_file = row_dict['svg_file']
                # Убираем возможные префиксы
                if svg_file.startswith('components/'):
                    svg_file = svg_file
                elif svg_file.startswith('/'):
                    svg_file = svg_file[1:]
                
                category_path = row_dict.get('category', 'general')
                encoded_name = urllib.parse.quote(svg_file.split('/')[-1])
                row_dict['svg_url'] = f"/api/dwg-templates/components/{category_path}/{encoded_name}"
            
            components.append(row_dict)
        
        return {
            "count": len(components),
            "components": components
        }
        
    except Exception as e:
        logger.error(f"Ошибка: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Ошибка сервера: {str(e)}")

@router.get("/enclosures-with-urls")
async def get_enclosures_with_urls(db: Session = Depends(get_db)):
    """Получить оболочки с URL к SVG"""
    result = db.execute(text("SELECT * FROM components WHERE component_type = 'enclosure' ORDER BY name"))
    rows = result.fetchall()
    
    enclosures = []
    for row in rows:
        enc_dict = dict(row._mapping)
        
        if enc_dict.get('svg_file'):
            svg_file = enc_dict['svg_file']
            if '/' in svg_file:
                filename = svg_file.split('/')[-1]
            else:
                filename = svg_file
            
            encoded_filename = urllib.parse.quote(filename)
            enc_dict['svg_url'] = f"/api/dwg-templates/enclosures/{encoded_filename}"
        
        enclosures.append(enc_dict)
    
    return {
        "count": len(enclosures),
        "enclosures": enclosures
    }

@router.get("/enclosures")
async def get_enclosures(
    skip: int = 0,
    limit: int = 100,
    shell_type: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """Получить оболочки для палитры - УПРОЩЕННАЯ ВЕРСИЯ"""
    try:
        # Простой SQL запрос для оболочек
        query = "SELECT * FROM components WHERE component_type = 'enclosure' OR category = 'enclosure'"
        params = {}
        
        if shell_type:
            query += " AND (enclosure_type ILIKE :shell_type OR shell_type ILIKE :shell_type OR name ILIKE :shell_name)"
            params['shell_type'] = f"%{shell_type}%"
            params['shell_name'] = f"%{shell_type}%"
        
        query += " ORDER BY name LIMIT :limit OFFSET :skip"
        params['limit'] = limit
        params['skip'] = skip
        
        result = db.execute(text(query), params)
        rows = result.fetchall()
        
        enclosures = []
        for row in rows:
            row_dict = dict(row._mapping)
            row_dict['id'] = str(row_dict['id'])
            
            # Определяем тип оболочки из имени
            name = row_dict.get('name', '')
            enclosure_type = None
            if 'ЩО-70' in name or 'ЩО70' in name:
                enclosure_type = 'scho70'
            elif 'ВРУ-1' in name or 'ВРУ1' in name:
                enclosure_type = 'vru1'
            elif 'АМПЕР-С' in name:
                enclosure_type = 'amper_s'
            elif 'АМПЕР-К' in name:
                enclosure_type = 'amper_k'
            elif 'АМПЕР-MMC' in name:
                enclosure_type = 'amper_mmc'
            
            # Формируем SVG URL
            svg_url = None
            if row_dict.get('svg_file'):
                svg_file = row_dict['svg_file']
                encoded_name = urllib.parse.quote(svg_file.split('/')[-1])
                svg_url = f"/api/dwg-templates/enclosures/{encoded_name}"
            
            enclosures.append({
                'id': row_dict['id'],
                'article': row_dict.get('article', ''),
                'name': row_dict.get('name', ''),
                'enclosure_type': enclosure_type,
                'width_mm': row_dict.get('width_mm', 600),
                'height_mm': row_dict.get('height_mm', 2000),
                'price': float(row_dict.get('price', 0.0)),
                'svg_url': svg_url,
                'svg_url_door': svg_url.replace('.svg', '-дверь.svg') if svg_url else None
            })
        
        return {
            "total": len(enclosures),
            "skip": skip,
            "limit": limit,
            "enclosures": enclosures
        }
        
    except Exception as e:
        logger.error(f"Ошибка: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Ошибка сервера: {str(e)}")
@router.get("/")
async def get_all_components(
    category: Optional[str] = Query(None),
    component_type: Optional[str] = Query(None),
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """Получить все компоненты с фильтрацией - УПРОЩЕННАЯ ВЕРСИЯ"""
    try:
        query = "SELECT * FROM components WHERE 1=1"
        params = {}
        
        if category:
            query += " AND category = :category"
            params['category'] = category
        
        if component_type:
            query += " AND component_type = :component_type"
            params['component_type'] = component_type
        
        query += " ORDER BY category, name LIMIT :limit OFFSET :skip"
        params['limit'] = limit
        params['skip'] = skip
        
        result = db.execute(text(query), params)
        rows = result.fetchall()
        
        components = []
        for row in rows:
            row_dict = dict(row._mapping)
            row_dict['id'] = str(row_dict['id'])
            components.append(row_dict)
        
        return {
            "total": len(components),
            "skip": skip,
            "limit": limit,
            "components": components
        }
        
    except Exception as e:
        logger.error(f"Ошибка: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Ошибка сервера: {str(e)}")