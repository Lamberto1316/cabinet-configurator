"""
Правила проверки габаритов и пространства
"""
from typing import Dict, List

class DimensionRules:
    """Правила для проверки размеров и монтажного пространства"""
    
    def __init__(self):
        self.standard_sizes = {
            "width": [400, 600, 800, 1000, 1200], # мм
            "height": [1800, 2000, 2200, 2400],
            "depth": [300, 400, 500, 600, 800]
        }
    
    def check_standard_sizes(self, width: int, height: int, depth: int) -> List[Dict]:
        """Проверка соответствия стандартным размерам"""
        issues = []
        
        if width not in self.standard_sizes["width"]:
            nearest = min(self.standard_sizes["width"], key=lambda x: abs(x - width))
            issues.append({
                "code": "DIM-STD001",
                "severity": "warning",
                "message": f"Ширина {width} мм не является стандартной",
                "current": width,
                "nearest_standard": nearest,
                "standard_sizes": self.standard_sizes["width"]
            })
        
        if height not in self.standard_sizes["height"]:
            nearest = min(self.standard_sizes["height"], key=lambda x: abs(x - height))
            issues.append({
                "code": "DIM-STD002",
                "severity": "warning",
                "message": f"Высота {height} мм не является стандартной",
                "current": height,
                "nearest_standard": nearest,
                "standard_sizes": self.standard_sizes["height"]
            })
        
        return issues
    
    def calculate_mounting_space(self, width: int, depth: int, 
                                components: List[Dict]) -> Dict[str, float]:
        """Расчёт доступного монтажного пространства"""
        # Упрощённый расчёт
        frame_thickness = 50 # мм
        door_clearance = 100 # мм
        
        available_width = width - 2 * frame_thickness - door_clearance
        available_depth = depth - frame_thickness
        
        return {
            "available_width": available_width,
            "available_depth": available_depth,
            "mounting_area": available_width * available_depth / 1_000_000 # м²
        }