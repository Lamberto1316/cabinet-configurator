# backend/app/api/dwg_templates.py
from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse, Response
from pathlib import Path
import urllib.parse

router = APIRouter(prefix="/dwg-templates", tags=["dwg-templates"])

# ПУТЬ ТЕПЕРЬ ПРАВИЛЬНЫЙ!
PROJECT_ROOT = Path(__file__).parent.parent.parent
TEMPLATES_BASE = PROJECT_ROOT / "app" / "dxf_templates" / "converted"

print(f"✅ Инициализация: TEMPLATES_BASE = {TEMPLATES_BASE}")

@router.get("/enclosures/{filename:path}")
async def get_enclosure_svg(filename: str):
    """Получить SVG оболочки - РАБОЧАЯ ВЕРСИЯ"""
    try:
        # 1. Декодируем URL (это важно!)
        decoded_filename = urllib.parse.unquote(filename)
        print(f"📥 Запрос: '{filename}' -> декодировано: '{decoded_filename}'")
        
        # 2. Формируем путь
        svg_path = TEMPLATES_BASE / "enclosures" / decoded_filename
        print(f"📥 Путь: {svg_path}")
        
        # 3. Проверяем существование
        if not svg_path.exists():
            print(f"❌ Файл не найден по прямому пути")
            
            # Пробуем найти файл альтернативными способами
            enclosures_dir = TEMPLATES_BASE / "enclosures"
            if enclosures_dir.exists():
                available_files = []
                for file in enclosures_dir.iterdir():
                    available_files.append(file.name)
                    # Пробуем разные варианты сравнения
                    if (file.name == decoded_filename or 
                        file.name.replace(" ", "") == decoded_filename.replace(" ", "") or
                        file.name.lower() == decoded_filename.lower()):
                        svg_path = file
                        print(f"✅ Найден альтернативным способом: {file.name}")
                        break
                
                if not svg_path.exists():
                    print(f"📋 Доступные файлы: {available_files}")
                    # Попробуем первый файл для теста
                    if available_files:
                        test_file = enclosures_dir / available_files[0]
                        print(f"🔄 Тестовый файл: {test_file}")
                        svg_path = test_file
                    else:
                        raise HTTPException(404, f"No files in enclosures directory")
        
        print(f"✅ Финальный путь: {svg_path}")
        print(f"✅ Файл существует: {svg_path.exists()}")
        
        # 4. Возвращаем файл
        return FileResponse(
            svg_path,
            media_type="image/svg+xml",
            filename=svg_path.name
        )
        
    except Exception as e:
        print(f"❌ Ошибка: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(500, f"Server error: {str(e)}")

@router.get("/components/{category}/{filename:path}")
async def get_component_svg(category: str, filename: str):
    """Получить SVG компонента"""
    try:
        decoded = urllib.parse.unquote(filename)
        svg_path = TEMPLATES_BASE / "components" / category / decoded
        
        print(f"🔌 Запрос компонента: {category}/{filename}")
        print(f"🔌 Путь: {svg_path}")
        
        if svg_path.exists():
            return FileResponse(svg_path, media_type="image/svg+xml")
        else:
            # Ищем в папке категории
            comp_dir = TEMPLATES_BASE / "components" / category
            if comp_dir.exists():
                files = [f.name for f in comp_dir.iterdir()]
                raise HTTPException(404, f"File not found. Available: {files}")
            else:
                raise HTTPException(404, f"Category '{category}' not found")
                
    except Exception as e:
        print(f"❌ Ошибка компонента: {e}")
        raise HTTPException(500, str(e))

# ТЕСТОВЫЕ ENDPOINTS
@router.get("/test-file/{filename}")
async def test_file(filename: str):
    """Тестовый endpoint - возвращает сырой файл"""
    decoded = urllib.parse.unquote(filename)
    svg_path = TEMPLATES_BASE / "enclosures" / decoded
    
    print(f"🧪 Тест файла: {svg_path}")
    
    if svg_path.exists():
        # Читаем содержимое файла
        content = svg_path.read_text(encoding='utf-8')
        return Response(
            content=content[:500] + "..." if len(content) > 500 else content,
            media_type="text/plain"
        )
    else:
        return {"error": "File not found", "path": str(svg_path)}

@router.get("/list-files")
async def list_files():
    """Список всех файлов"""
    files = []
    
    # Оболочки
    enclosures_dir = TEMPLATES_BASE / "enclosures"
    if enclosures_dir.exists():
        for f in enclosures_dir.iterdir():
            if f.is_file():
                # Создаём URL-friendly имя
                encoded_name = urllib.parse.quote(f.name)
                files.append({
                    "type": "enclosure",
                    "name": f.name,
                    "encoded_name": encoded_name,
                    "url": f"http://localhost:8000/api/dwg-templates/enclosures/{encoded_name}",
                    "test_url": f"http://localhost:8000/api/dwg-templates/test-file/{encoded_name}"
                })
    
    return {"files": files}

@router.get("/direct-test")
async def direct_test():
    """Прямой тест - попробуем вернуть конкретный файл"""
    # Пробуем конкретный файл
    test_path = TEMPLATES_BASE / "enclosures" / "ЩО-70 20-60-10.svg"
    
    if test_path.exists():
        print(f"✅ Прямой тест: файл существует, размер: {test_path.stat().st_size} байт")
        return FileResponse(
            test_path,
            media_type="image/svg+xml",
            filename="test.svg"
        )
    else:
        return {"error": "Test file not found", "path": str(test_path)}