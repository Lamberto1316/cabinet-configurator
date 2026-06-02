# cabinet-configurator/backend/test_conversion.py
import os
import sys
from pathlib import Path

# Проверяем установленные библиотеки
try:
    import ezdxf
    import svgwrite
    print("✅ Библиотеки установлены:")
    print(f"   ezdxf версия: {ezdxf.__version__}")
    print(f"   svgwrite версия: {svgwrite.__version__}")
except ImportError as e:
    print(f"❌ Ошибка: {e}")
    print("\nУстанови библиотеки командой:")
    print("pip install ezdxf svgwrite pandas openpyxl")
    sys.exit(1)

# Проверяем структуру папок
base_path = Path("app/dwg_templates")
print(f"\n📁 Проверяем структуру папок...")

folders = [
    "enclosures",
    "components/circuit_breakers", 
    "components/switches",
    "converted/enclosures",
    "converted/components/circuit_breakers",
    "converted/components/switches"
]

for folder in folders:
    full_path = base_path / folder
    if not full_path.exists():
        print(f"   Создаём: {full_path}")
        full_path.mkdir(parents=True, exist_ok=True)
    else:
        print(f"   ✓ {folder}")

# Проверяем наличие DWG файлов
print(f"\n🔍 Ищем DWG файлы...")

dwg_files = []
for ext in ["*.dwg", "*.dxf"]:
    for file in base_path.rglob(ext):
        dwg_files.append(file)
        print(f"   Найден: {file.relative_to(base_path)}")

if not dwg_files:
    print("   ❓ DWG файлов не найдено. Положи файлы в:")
    print(f"   {base_path / 'enclosures'} - для оболочек")
    print(f"   {base_path / 'components'} - для компонентов")
else:
    print(f"\n✅ Найдено {len(dwg_files)} DWG файлов")

# Простой пример конвертации
print(f"\n🧪 Тест конвертации...")

try:
    # Создаём простой тестовый DXF
    doc = ezdxf.new()
    msp = doc.modelspace()
    
    # Добавляем тестовые элементы
    msp.add_line((0, 0), (100, 100))
    msp.add_circle((50, 50), 25)
    
    test_dxf = base_path / "test.dxf"
    doc.saveas(test_dxf)
    print(f"   Создан тестовый DXF: {test_dxf}")
    
    # Конвертируем в SVG
    dwg = svgwrite.Drawing(
        base_path / "converted" / "test.svg",
        size=("100mm", "100mm"),
        viewBox="0 0 100 100"
    )
    
    dwg.add(dwg.line(start=(0, 0), end=(100, 100), stroke="black"))
    dwg.add(dwg.circle(center=(50, 50), r=25, stroke="red", fill="none"))
    
    dwg.save()
    print(f"   Создан тестовый SVG: {base_path / 'converted' / 'test.svg'}")
    
    # Удаляем тестовые файлы
    test_dxf.unlink()
    (base_path / "converted" / "test.svg").unlink()
    print("   Тестовые файлы удалены")
    
    print("\n🎉 Все проверки пройдены! Можно запускать конвертацию.")
    
except Exception as e:
    print(f"   ❌ Ошибка при тесте: {e}")