# cabinet-configurator/backend/app/services/dwg_converter.py
import os
import ezdxf
import svgwrite
from pathlib import Path
from typing import Dict, Tuple

class DxfToSvgConverter:
    def __init__(self):
        self.base_path = Path(__file__).parent.parent / "dwg_templates"
        self.converted_path = self.base_path / "converted"
        self.converted_path.mkdir(exist_ok=True)
    
    def convert_enclosure(self, filename: str) -> Dict:
        """Конвертировать оболочку (ЩО70, ВРУ)"""
        dwg_path = self.base_path / "enclosures" / filename
        svg_path = self.converted_path / "enclosures" / f"{Path(filename).stem}.svg"
        
        # Создаём папку если нет
        svg_path.parent.mkdir(exist_ok=True)
        
        # Размеры из имени файла (например shch70-600x800)
        name = Path(filename).stem
        if "x" in name:
            parts = name.split("-")[-1].split("x")
            width_mm = int(parts[0])
            height_mm = int(parts[1])
        else:
            width_mm = 600  # дефолтные значения
            height_mm = 800
        
        doc = ezdxf.readfile(str(dwg_path))
        msp = doc.modelspace()
        
        # Создаём SVG с реальными размерами
        dwg = svgwrite.Drawing(
            str(svg_path),
            size=(f"{width_mm}mm", f"{height_mm}mm"),
            viewBox=f"0 0 {width_mm} {height_mm}"
        )
        
        # Конвертируем основные элементы
        for entity in msp:
            self._convert_entity(entity, dwg)
        
        dwg.save()
        
        return {
            "svg_path": str(svg_path.relative_to(self.base_path)),
            "width_mm": width_mm,
            "height_mm": height_mm,
            "type": "enclosure",
            "name": name
        }
    
    def convert_component(self, category: str, filename: str) -> Dict:
        """Конвертировать компонент (выключатель, рубильник)"""
        dwg_path = self.base_path / "components" / category / filename
        svg_path = self.converted_path / "components" / category / f"{Path(filename).stem}.svg"
        
        svg_path.parent.mkdir(exist_ok=True)
        
        # Определяем размеры по типу компонента
        filename_lower = filename.lower()
        width_mm = 18  # стандартная ширина 1 модуля
        
        if "1p" in filename_lower:
            width_mm = 18
        elif "2p" in filename_lower:
            width_mm = 36
        elif "3p" in filename_lower:
            width_mm = 54
        elif "4p" in filename_lower:
            width_mm = 72
        elif "10m" in filename_lower:
            width_mm = 90
        elif "ot25" in filename_lower:
            width_mm = 72  # пример для рубильника
        
        height_mm = 90  # стандартная высота DIN рейки
        
        doc = ezdxf.readfile(str(dwg_path))
        msp = doc.modelspace()
        
        dwg = svgwrite.Drawing(
            str(svg_path),
            size=(f"{width_mm}mm", f"{height_mm}mm"),
            viewBox=f"0 0 {width_mm} {height_mm}"
        )
        
        # Фон для компонента
        dwg.add(dwg.rect(
            insert=(0, 0),
            size=(width_mm, height_mm),
            fill="#f0f0f0",
            stroke="#ccc",
            stroke_width=0.5
        ))
        
        for entity in msp:
            self._convert_entity(entity, dwg, offset_x=2, offset_y=2)
        
        dwg.save()
        
        return {
            "svg_path": str(svg_path.relative_to(self.base_path)),
            "width_mm": width_mm,
            "height_mm": height_mm,
            "type": "component",
            "category": category,
            "name": Path(filename).stem
        }
    
    def _convert_entity(self, entity, dwg, offset_x=0, offset_y=0):
        """Конвертировать отдельный элемент DXF в SVG"""
        try:
            if entity.dxftype() == 'LINE':
                dwg.add(dwg.line(
                    start=(entity.dxf.start.x + offset_x, entity.dxf.start.y + offset_y),
                    end=(entity.dxf.end.x + offset_x, entity.dxf.end.y + offset_y),
                    stroke='black',
                    stroke_width=0.5
                ))
            elif entity.dxftype() == 'CIRCLE':
                dwg.add(dwg.circle(
                    center=(entity.dxf.center.x + offset_x, entity.dxf.center.y + offset_y),
                    r=entity.dxf.radius,
                    stroke='black',
                    fill='none',
                    stroke_width=0.5
                ))
            elif entity.dxftype() == 'INSERT':
                # Обработка блоков (пока упрощённо)
                pass
        except Exception as e:
            print(f"Ошибка конвертации {entity.dxftype()}: {e}")

# Скрипт для запуска конвертации
def convert_all_templates():
    converter = DxfToSvgConverter()
    converted_items = []
    
    # Конвертируем оболочки
    enclosures_path = converter.base_path / "enclosures"
    for dwg_file in enclosures_path.glob("*.dwg"):
        print(f"Конвертируем оболочку: {dwg_file.name}")
        result = converter.convert_enclosure(dwg_file.name)
        converted_items.append(result)
    
    # Конвертируем компоненты
    components_path = converter.base_path / "components"
    for category_dir in components_path.iterdir():
        if category_dir.is_dir():
            for dwg_file in category_dir.glob("*.dwg"):
                print(f"Конвертируем компонент: {category_dir.name}/{dwg_file.name}")
                result = converter.convert_component(category_dir.name, dwg_file.name)
                converted_items.append(result)
    
    # Сохраняем метаданные
    import json
    metadata_path = converter.converted_path / "metadata.json"
    with open(metadata_path, 'w', encoding='utf-8') as f:
        json.dump(converted_items, f, ensure_ascii=False, indent=2)
    
    print(f"\n✅ Конвертация завершена! Преобразовано: {len(converted_items)} файлов")
    print(f"Метаданные сохранены в: {metadata_path}")
    
    return converted_items

if __name__ == "__main__":
    convert_all_templates()