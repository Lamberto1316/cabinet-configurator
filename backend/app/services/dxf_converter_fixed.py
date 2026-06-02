# cabinet-configurator/backend/app/services/dxf_converter_fixed.py
import os
import json
from pathlib import Path
import ezdxf
import svgwrite
from typing import Dict, List, Optional, Tuple
import re

class DxfToSvgConverter:
    def __init__(self):
        # Базовые пути - исправляем для запуска из любой директории
        current_dir = Path(__file__).parent
        self.base_path = current_dir.parent / "dxf_templates"
        self.converted_path = self.base_path / "converted"
        
        print(f"📁 Базовый путь: {self.base_path}")
        print(f"📁 Выходной путь: {self.converted_path}")
        
        # Создаём структуру папок
        self._create_folders()
    
    def _create_folders(self):
        """Создаём структуру папок"""
        folders = [
            self.base_path,
            self.base_path / "enclosures",
            self.base_path / "components" / "circuit_breakers",
            self.base_path / "components" / "switches",
            self.converted_path,
            self.converted_path / "enclosures",
            self.converted_path / "components" / "circuit_breakers",
            self.converted_path / "components" / "switches"
        ]
        
        for folder in folders:
            folder.mkdir(parents=True, exist_ok=True)
    
    def get_entity_bbox(self, msp) -> Optional[Tuple[float, float, float, float]]:
        """Получаем границы чертежа вручную"""
        all_points = []
        
        for entity in msp:
            try:
                if entity.dxftype() == 'LINE':
                    all_points.extend([entity.dxf.start, entity.dxf.end])
                elif entity.dxftype() == 'CIRCLE':
                    center = entity.dxf.center
                    radius = entity.dxf.radius
                    all_points.extend([
                        (center.x - radius, center.y - radius),
                        (center.x + radius, center.y + radius)
                    ])
                elif entity.dxftype() == 'ARC':
                    # Для дуги берём ограничивающий прямоугольник
                    center = entity.dxf.center
                    radius = entity.dxf.radius
                    all_points.extend([
                        (center.x - radius, center.y - radius),
                        (center.x + radius, center.y + radius)
                    ])
                elif entity.dxftype() in ['LWPOLYLINE', 'POLYLINE']:
                    # Для полилиний берём все точки
                    if hasattr(entity, 'points'):
                        for point in entity.points():
                            all_points.append((point[0], point[1]))
                elif entity.dxftype() == 'INSERT':
                    # Для блоков берём позицию вставки
                    all_points.append((entity.dxf.insert.x, entity.dxf.insert.y))
            except:
                continue
        
        if not all_points:
            return None
        
        # Находим min и max координаты
        min_x = min(p[0] for p in all_points)
        min_y = min(p[1] for p in all_points)
        max_x = max(p[0] for p in all_points)
        max_y = max(p[1] for p in all_points)
        
        return (min_x, min_y, max_x, max_y)
    
    def convert_enclosure(self, filename: str) -> Optional[Dict]:
        """Конвертировать оболочку (ЩО70, ВРУ) из DXF в SVG"""
        dxf_path = self.base_path / "enclosures" / filename
        
        if not dxf_path.exists():
            print(f"❌ Файл не найден: {dxf_path}")
            return None
        
        print(f"\n🔧 Конвертация: {filename}")
        
        try:
            # Читаем DXF
            doc = ezdxf.readfile(str(dxf_path))
            msp = doc.modelspace()
            
            # Получаем границы
            bbox = self.get_entity_bbox(msp)
            
            if bbox:
                min_x, min_y, max_x, max_y = bbox
                width = max_x - min_x
                height = max_y - min_y
                
                print(f"   Найдены границы: {min_x:.1f},{min_y:.1f} → {max_x:.1f},{max_y:.1f}")
                print(f"   Размеры из чертежа: {width:.1f} x {height:.1f}")
                
                # Округляем до стандартных размеров
                width = self._round_to_standard(width)
                height = self._round_to_standard(height)
            else:
                # Если не можем определить - используем размеры из имени файла
                width, height = self._extract_size_from_filename(filename)
                print(f"   Границы не найдены, используем размеры из имени: {width} x {height}")
                min_x, min_y = 0, 0
            
            # Создаём имя для SVG
            svg_filename = f"{Path(filename).stem}.svg"
            svg_path = self.converted_path / "enclosures" / svg_filename
            
            # Создаём SVG
            dwg = svgwrite.Drawing(
                str(svg_path),
                size=(f"{width}mm", f"{height}mm"),
                viewBox=f"0 0 {width} {height}"
            )
            
            # Конвертируем элементы с учётом смещения
            offset_x = -min_x if bbox else 0
            offset_y = -min_y if bbox else 0
            
            entities_converted = self._convert_entities(msp, dwg, offset_x, offset_y)
            print(f"   Конвертировано элементов: {entities_converted}")
            
            # Добавляем рамку если мало элементов
            if entities_converted < 5:
                dwg.add(dwg.rect(
                    insert=(0, 0),
                    size=(width, height),
                    stroke="#333",
                    fill="none",
                    stroke_width=2,
                    class_="enclosure-border"
                ))
                
                # Добавляем текст с названием
                dwg.add(dwg.text(
                    filename,
                    insert=(width/2, height/2),
                    text_anchor="middle",
                    font_size=12,
                    fill="#666"
                ))
            
            dwg.save()
            
            print(f"✅ Успешно: {filename} → {svg_filename}")
            print(f"   Итоговые размеры: {width} x {height} мм")
            print(f"   SVG сохранён: {svg_path}")
            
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
            print(f"❌ Ошибка конвертации {filename}: {type(e).__name__}: {e}")
            import traceback
            traceback.print_exc()
            return None
    
    def convert_component(self, category: str, filename: str) -> Optional[Dict]:
        """Конвертировать компонент из DXF в SVG"""
        dxf_path = self.base_path / "components" / category / filename
        
        if not dxf_path.exists():
            print(f"❌ Файл не найден: {dxf_path}")
            return None
        
        print(f"\n🔌 Конвертация компонента: {category}/{filename}")
        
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
            
            # Получаем границы для центрирования
            bbox = self.get_entity_bbox(msp)
            
            if bbox:
                min_x, min_y, max_x, max_y = bbox
                dxf_width = max_x - min_x
                dxf_height = max_y - min_y
                
                print(f"   Границы компонента: {dxf_width:.1f} x {dxf_height:.1f}")
                
                # Масштабируем и центрируем
                scale = min(width/dxf_width, height/dxf_height) * 0.8  # 80% от доступного
                offset_x = (width - dxf_width * scale) / 2
                offset_y = (height - dxf_height * scale) / 2
                
                entities_converted = self._convert_entities(msp, dwg, 
                    offset_x - min_x * scale, 
                    offset_y - min_y * scale, 
                    scale)
            else:
                # Простой отступ
                entities_converted = self._convert_entities(msp, dwg, 2, 2)
                print(f"   Границы не найдены")
            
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
            
            print(f"✅ Успешно: {filename} → {svg_filename}")
            print(f"   Размеры: {width}x{height} мм, элементов: {entities_converted}")
            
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
            print(f"❌ Ошибка конвертации {filename}: {type(e).__name__}: {e}")
            return None
    
    def _convert_entities(self, msp, svg_dwg, offset_x=0, offset_y=0, scale=1.0) -> int:
        """Конвертировать элементы DXF в SVG, возвращает количество сконвертированных"""
        count = 0
        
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
                        stroke_width=0.5 * scale
                    ))
                    count += 1
                
                elif entity.dxftype() == 'CIRCLE':
                    svg_dwg.add(svg_dwg.circle(
                        center=(
                            entity.dxf.center.x * scale + offset_x,
                            entity.dxf.center.y * scale + offset_y
                        ),
                        r=entity.dxf.radius * scale,
                        stroke='black',
                        fill='none',
                        stroke_width=0.5 * scale
                    ))
                    count += 1
                
                elif entity.dxftype() == 'ARC':
                    # Пропускаем дуги для упрощения
                    pass
                
                elif entity.dxftype() in ['LWPOLYLINE', 'POLYLINE']:
                    # Конвертируем полилинии
                    points = []
                    if hasattr(entity, 'points'):
                        for point in entity.points():
                            x = point[0] * scale + offset_x if isinstance(point, (list, tuple)) else point
                            y = point[1] * scale + offset_y if isinstance(point, (list, tuple)) else 0
                            points.append((x, y))
                    
                    if len(points) >= 2:
                        svg_dwg.add(svg_dwg.polyline(
                            points=points,
                            stroke='black',
                            fill='none',
                            stroke_width=0.5 * scale
                        ))
                        count += 1
                    
            except Exception as e:
                # Пропускаем проблемные элементы
                continue
        
        return count
    
    def _round_to_standard(self, value: float) -> int:
        """Округляем до стандартных размеров щитов"""
        if value <= 0:
            return 600  # значение по умолчанию
        
        standard_sizes = [400, 450, 500, 550, 600, 650, 700, 750, 800, 
                          850, 900, 950, 1000, 1100, 1200, 1400, 1600]
        
        # Ищем ближайший стандартный размер
        closest = min(standard_sizes, key=lambda x: abs(x - value))
        
        # Если отличие больше 150 мм, округляем до 50 мм
        if abs(closest - value) > 150:
            return round(value / 50) * 50
        
        return closest
    
    def _extract_size_from_filename(self, filename: str) -> Tuple[int, int]:
        """Извлекаем размеры из имени файла"""
        name = Path(filename).stem.lower()
        
        # Убираем русские буквы для упрощения
        name = (name.replace('що', 'shch')
                   .replace('вру', 'vru')
                   .replace('х', 'x'))
        
        # Ищем паттерн "числоxчисло"
        match = re.search(r'(\d+)[x](\d+)', name)
        if match:
            return int(match.group(1)), int(match.group(2))
        
        # Ищем отдельные числа
        numbers = re.findall(r'\d+', name)
        if len(numbers) >= 2:
            # Берем два самых больших числа
            numbers = sorted([int(n) for n in numbers], reverse=True)
            return numbers[1], numbers[0]  # ширина, высота
        
        # Стандартные размеры по умолчанию
        if 'shch70' in name or 'що' in name:
            return 600, 800
        elif 'vru' in name or 'вру' in name:
            return 800, 1200
        else:
            return 600, 800
    
    def _get_component_size(self, filename: str, category: str) -> Tuple[int, int]:
        """Определяем размер компонента"""
        name = Path(filename).stem.lower()
        
        # Автоматические выключатели
        if category == 'circuit_breakers':
            if '1p' in name or 'однополюс' in name or '1полюс' in name:
                return 18, 90  # 1 модуль
            elif '2p' in name or 'двухполюс' in name or '2полюс' in name:
                return 36, 90  # 2 модуля
            elif '3p' in name or 'трехполюс' in name or '3полюс' in name:
                return 54, 90  # 3 модуля
            elif '4p' in name or 'четырехполюс' in name or '4полюс' in name:
                return 72, 90  # 4 модуля
            elif '10m' in name or '10модуль' in name or '10mod' in name:
                return 90, 90   # 10 модулей
        
        # Рубильники
        elif category == 'switches':
            if 'ot25' in name:
                return 72, 90
            elif 'ot40' in name:
                return 90, 90
        
        # По умолчанию - 1 модуль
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
        
        if '1p' in name or 'однополюс' in name or '1полюс' in name:
            return 1
        elif '2p' in name or 'двухполюс' in name or '2полюс' in name:
            return 2
        elif '3p' in name or 'трехполюс' in name or '3полюс' in name:
            return 3
        elif '4p' in name or 'четырехполюс' in name or '4полюс' in name:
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
            dxf_files = list(enclosures_dir.glob("*.dxf"))
            print(f"\n📦 Оболочки ({len(dxf_files)} файлов):")
            
            for dxf_file in dxf_files:
                result = self.convert_enclosure(dxf_file.name)
                if result:
                    converted_items.append(result)
        
        # 2. Конвертируем компоненты
        components_dir = self.base_path / "components"
        if components_dir.exists():
            for category_dir in components_dir.iterdir():
                if category_dir.is_dir():
                    dxf_files = list(category_dir.glob("*.dxf"))
                    print(f"\n🔌 {category_dir.name} ({len(dxf_files)} файлов):")
                    
                    for dxf_file in dxf_files:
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
        else:
            print("\n⚠️  Ничего не сконвертировано!")
            print("   Проверьте наличие DXF файлов в правильных папках")
        
        return converted_items

def main():
    """Основная функция"""
    print("DXF → SVG Конвертер (исправленная версия)")
    print("=" * 60)
    
    # Создаём конвертер
    converter = DxfToSvgConverter()
    
    # Показываем структуру
    base = converter.base_path
    print(f"\n📁 Проверяем папку: {base.absolute()}")
    
    if not base.exists():
        print(f"❌ Папка не существует! Создаём...")
        base.mkdir(parents=True)
    
    # Показываем найденные файлы
    print(f"\n📋 Найденные файлы:")
    
    has_files = False
    for root, dirs, files in os.walk(base):
        # Пропускаем папку converted при показе
        if "converted" in root and root != str(base / "converted"):
            continue
            
        rel_path = Path(root).relative_to(base)
        if str(rel_path) != ".":
            print(f"  📂 {rel_path}/")
        
        for file in files:
            if file.lower().endswith('.dxf'):
                print(f"    📄 {file}")
                has_files = True
    
    if not has_files:
        print("    (нет DXF файлов)")
        print(f"\n💡 Положите DXF файлы в:")
        print(f"   {base}/enclosures/ - для оболочек")
        print(f"   {base}/components/circuit_breakers/ - для выключателей")
        print(f"   {base}/components/switches/ - для рубильников")
        return
    
    # Запускаем конвертацию
    print(f"\n{'='*60}")
    
    response = input("Начать конвертацию? (y/n): ").strip().lower()
    if response in ['y', 'д', 'yes', 'да']:
        converter.convert_all()
    else:
        print("Конвертация отменена")

if __name__ == "__main__":
    main()