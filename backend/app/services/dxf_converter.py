# cabinet-configurator/backend/app/services/dxf_converter.py
import os
import json
from pathlib import Path
import ezdxf
import svgwrite
from typing import Dict, List, Optional

class DxfToSvgConverter:
    def __init__(self):
        # Базовые пути
        self.base_path = Path(__file__).parent.parent / "dxf_templates"
        self.converted_path = self.base_path / "converted"
        
        # Создаём структуру папок
        self._create_folders()
        
    def _create_folders(self):
        """Создаём структуру папок"""
        folders = [
            self.base_path / "enclosures",
            self.base_path / "components" / "circuit_breakers",
            self.base_path / "components" / "switches",
            self.converted_path / "enclosures",
            self.converted_path / "components" / "circuit_breakers",
            self.converted_path / "components" / "switches"
        ]
        
        for folder in folders:
            folder.mkdir(parents=True, exist_ok=True)
            print(f"✓ Папка: {folder.relative_to(self.base_path.parent)}")
    
    def convert_enclosure(self, filename: str) -> Optional[Dict]:
        """Конвертировать оболочку (ЩО70, ВРУ) из DXF в SVG"""
        dxf_path = self.base_path / "enclosures" / filename
        
        if not dxf_path.exists():
            print(f"❌ Файл не найден: {dxf_path}")
            return None
        
        # Создаём имя для SVG
        svg_filename = f"{Path(filename).stem}.svg"
        svg_path = self.converted_path / "enclosures" / svg_filename
        
        try:
            # Читаем DXF
            doc = ezdxf.readfile(str(dxf_path))
            msp = doc.modelspace()
            
            # Определяем размеры из границ чертежа
            bbox = msp.bbox()
            if bbox:
                min_x, min_y = bbox[0]
                max_x, max_y = bbox[1]
                width = max_x - min_x
                height = max_y - min_y
                
                # Округляем до стандартных размеров
                width = self._round_to_standard(width)
                height = self._round_to_standard(height)
            else:
                # Если не можем определить - используем размеры из имени файла
                width, height = self._extract_size_from_filename(filename)
            
            # Создаём SVG
            dwg = svgwrite.Drawing(
                str(svg_path),
                size=(f"{width}mm", f"{height}mm"),
                viewBox=f"0 0 {width} {height}"
            )
            
            # Конвертируем элементы
            self._convert_entities(msp, dwg, -min_x if bbox else 0, -min_y if bbox else 0)
            
            # Добавляем рамку
            dwg.add(dwg.rect(
                insert=(0, 0),
                size=(width, height),
                stroke="#333",
                fill="none",
                stroke_width=1,
                class_="enclosure-border"
            ))
            
            dwg.save()
            
            print(f"✅ Конвертировано: {filename} → {svg_filename}")
            print(f"   Размеры: {width}x{height} мм")
            
            return {
                "name": Path(filename).stem,
                "original_file": filename,
                "svg_file": f"enclosures/{svg_filename}",
                "width_mm": width,
                "height_mm": height,
                "type": "enclosure",
                "category": self._detect_enclosure_type(filename)
            }
            
        except Exception as e:
            print(f"❌ Ошибка конвертации {filename}: {e}")
            return None
    
    def convert_component(self, category: str, filename: str) -> Optional[Dict]:
        """Конвертировать компонент из DXF в SVG"""
        dxf_path = self.base_path / "components" / category / filename
        
        if not dxf_path.exists():
            print(f"❌ Файл не найден: {dxf_path}")
            return None
        
        svg_filename = f"{Path(filename).stem}.svg"
        svg_path = self.converted_path / "components" / category / svg_filename
        
        try:
            doc = ezdxf.readfile(str(dxf_path))
            msp = doc.modelspace()
            
            # Для компонентов используем стандартные размеры
            width, height = self._get_component_size(filename, category)
            
            dwg = svgwrite.Drawing(
                str(svg_path),
                size=(f"{width}mm", f"{height}mm"),
                viewBox=f"0 0 {width} {height}"
            )
            
            # Центрируем чертёж
            bbox = msp.bbox()
            if bbox:
                min_x, min_y = bbox[0]
                max_x, max_y = bbox[1]
                dxf_width = max_x - min_x
                dxf_height = max_y - min_y
                
                # Масштабируем и центрируем
                scale = min(width/dxf_width, height/dxf_height) * 0.9  # 90% от доступного
                offset_x = (width - dxf_width * scale) / 2
                offset_y = (height - dxf_height * scale) / 2
                
                self._convert_entities(msp, dwg, offset_x - min_x * scale, offset_y - min_y * scale, scale)
            else:
                self._convert_entities(msp, dwg, 2, 2)  # Простой отступ
            
            # Рамка компонента
            dwg.add(dwg.rect(
                insert=(0, 0),
                size=(width, height),
                stroke="#ccc",
                fill="#f9f9f9",
                stroke_width=0.5,
                class_="component-border"
            ))
            
            dwg.save()
            
            print(f"✅ Конвертировано: {category}/{filename} → {svg_filename}")
            print(f"   Размеры: {width}x{height} мм")
            
            return {
                "name": Path(filename).stem,
                "original_file": filename,
                "svg_file": f"components/{category}/{svg_filename}",
                "width_mm": width,
                "height_mm": height,
                "type": "component",
                "category": category,
                "poles": self._detect_poles(filename)
            }
            
        except Exception as e:
            print(f"❌ Ошибка конвертации {filename}: {e}")
            return None
    
    def _convert_entities(self, msp, svg_dwg, offset_x=0, offset_y=0, scale=1.0):
        """Конвертировать элементы DXF в SVG"""
        for entity in msp:
            try:
                if entity.dxftype() == 'LINE':
                    svg_dwg.add(svg_dwg.line(
                        start=(
                            entity.dxf.start.x * scale + offset_x,
                            entity.dxf.start.y * scale + offset_y
                        ),
                        end=(
                            entity.dxf.end.x * scale + offset_x,
                            entity.dxf.end.y * scale + offset_y
                        ),
                        stroke='black',
                        stroke_width=0.3 * scale
                    ))
                
                elif entity.dxftype() == 'CIRCLE':
                    svg_dwg.add(svg_dwg.circle(
                        center=(
                            entity.dxf.center.x * scale + offset_x,
                            entity.dxf.center.y * scale + offset_y
                        ),
                        r=entity.dxf.radius * scale,
                        stroke='black',
                        fill='none',
                        stroke_width=0.3 * scale
                    ))
                
                elif entity.dxftype() == 'ARC':
                    # Упрощённая конвертация дуги
                    pass
                
                elif entity.dxftype() == 'TEXT':
                    # Текст пропускаем или упрощаем
                    pass
                    
            except Exception as e:
                # Пропускаем проблемные элементы
                continue
    
    def _round_to_standard(self, value: float) -> int:
        """Округляем до стандартных размеров щитов"""
        standard_sizes = [400, 500, 600, 700, 800, 900, 1000, 1200, 1400, 1600]
        
        for size in standard_sizes:
            if abs(value - size) < 50:  # ±50 мм
                return size
        
        # Или округляем до ближайших 50 мм
        return round(value / 50) * 50
    
    def _extract_size_from_filename(self, filename: str):
        """Извлекаем размеры из имени файла"""
        name = Path(filename).stem.lower()
        
        # Пример: "ЩО70-600x800" или "vru-800x1200"
        import re
        
        # Ищем паттерн "числоxчисло"
        match = re.search(r'(\d+)[xх](\d+)', name.replace(' ', ''))
        if match:
            return int(match.group(1)), int(match.group(2))
        
        # Ищем отдельные числа
        numbers = re.findall(r'\d+', name)
        if len(numbers) >= 2:
            return int(numbers[0]), int(numbers[1])
        
        # Стандартные размеры по умолчанию
        if 'що70' in name:
            return 600, 800
        elif 'vru' in name or 'вру' in name:
            return 800, 1200
        else:
            return 600, 800
    
    def _get_component_size(self, filename: str, category: str):
        """Определяем размер компонента"""
        name = Path(filename).stem.lower()
        
        # Автоматические выключатели
        if category == 'circuit_breakers':
            if '1p' in name or 'однополюсный' in name:
                return 18, 90  # 1 модуль
            elif '2p' in name or 'двухполюсный' in name:
                return 36, 90  # 2 модуля
            elif '3p' in name or 'трехполюсный' in name:
                return 54, 90  # 3 модуля
            elif '4p' in name or 'четырехполюсный' in name:
                return 72, 90  # 4 модуля
            elif '10m' in name or '10модуль' in name:
                return 90, 90   # 10 модулей
        
        # Рубильники
        elif category == 'switches':
            if 'ot25' in name:
                return 72, 90
            elif 'ot40' in name:
                return 90, 90
        
        # По умолчанию
        return 18, 90
    
    def _detect_enclosure_type(self, filename: str) -> str:
        """Определяем тип оболочки"""
        name = filename.lower()
        
        if 'що' in name or 'shch' in name:
            return 'shch70'
        elif 'вру' in name or 'vru' in name:
            return 'vru'
        elif 'щит' in name or 'panel' in name:
            return 'panel'
        else:
            return 'enclosure'
    
    def _detect_poles(self, filename: str) -> int:
        """Определяем количество полюсов"""
        name = filename.lower()
        
        if '1p' in name or 'однополюс' in name:
            return 1
        elif '2p' in name or 'двухполюс' in name:
            return 2
        elif '3p' in name or 'трехполюс' in name:
            return 3
        elif '4p' in name or 'четырехполюс' in name:
            return 4
        else:
            return 1
    
    def convert_all(self) -> List[Dict]:
        """Конвертировать все DXF файлы"""
        print("=" * 60)
        print("🔄 Конвертация DXF → SVG")
        print("=" * 60)
        
        converted_items = []
        
        # 1. Конвертируем оболочки
        enclosures_dir = self.base_path / "enclosures"
        if enclosures_dir.exists():
            print(f"\n📦 Оболочки:")
            for dxf_file in enclosures_dir.glob("*.dxf"):
                result = self.convert_enclosure(dxf_file.name)
                if result:
                    converted_items.append(result)
        
        # 2. Конвертируем компоненты
        components_dir = self.base_path / "components"
        if components_dir.exists():
            for category_dir in components_dir.iterdir():
                if category_dir.is_dir():
                    print(f"\n🔌 {category_dir.name}:")
                    for dxf_file in category_dir.glob("*.dxf"):
                        result = self.convert_component(category_dir.name, dxf_file.name)
                        if result:
                            converted_items.append(result)
        
        # 3. Сохраняем метаданные
        if converted_items:
            metadata_path = self.converted_path / "metadata.json"
            with open(metadata_path, 'w', encoding='utf-8') as f:
                json.dump(converted_items, f, ensure_ascii=False, indent=2)
            
            print("\n" + "=" * 60)
            print(f"✅ Конвертация завершена!")
            print(f"📊 Преобразовано: {len(converted_items)} файлов")
            print(f"📄 Метаданные: {metadata_path}")
            print("=" * 60)
        
        return converted_items

# Утилита для проверки структуры
def check_structure():
    """Проверить структуру папок и файлов"""
    base = Path("dxf_templates")
    
    if not base.exists():
        print(f"❌ Папка {base} не существует")
        print(f"   Создайте её и положите туда:")
        print(f"   {base}/enclosures/ - оболочки (ЩО70, ВРУ)")
        print(f"   {base}/components/circuit_breakers/ - выключатели")
        print(f"   {base}/components/switches/ - рубильники")
        return False
    
    print(f"\n📁 Структура {base}:")
    
    has_files = False
    for root, dirs, files in os.walk(base):
        level = root.replace(str(base), "").count(os.sep)
        indent = "  " * level
        
        # Пропускаем папку converted
        if "converted" in root and root != str(base / "converted"):
            continue
            
        print(f"{indent}📂 {os.path.basename(root) or '/'}")
        
        for file in files:
            if file.lower().endswith('.dxf'):
                print(f"{indent}  📄 {file}")
                has_files = True
    
    if not has_files:
        print("\n⚠️  DXF файлы не найдены!")
        print("   Положите .dxf файлы в соответствующие папки")
    
    return has_files

if __name__ == "__main__":
    print("DXF → SVG Конвертер")
    print("=" * 40)
    
    # Проверяем структуру
    if not check_structure():
        print("\nСоздайте структуру папок и положите DXF файлы")
        exit(1)
    
    # Запускаем конвертацию
    converter = DxfToSvgConverter()
    
    response = input("\nНачать конвертацию? (y/n): ")
    if response.lower() in ['y', 'д', 'yes']:
        converter.convert_all()
    else:
        print("Конвертация отменена")