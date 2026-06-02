"""
Тепловые расчёты и проверки
"""
from typing import Dict, List

class ThermalRules:
    """Правила для тепловых расчётов"""
    
    HEAT_DISSIPATION_PER_KW = 0.1 # м²/кВт (упрощённо)
    
    def calculate_heat_dissipation(self, components: List[Dict]) -> float:
        """Расчёт тепловыделения компонентов"""
        total_heat = 0.0
        
        # В реальности нужно брать из характеристик компонентов
        heat_values = {
            "transformer": 150, # Вт
            "powersupply": 100,
            "drive": 200,
            "controller": 50,
            "breaker": 10,
        }
        
        for comp in components:
            category = comp.get("category", "")
            quantity = comp.get("quantity", 1)
            
            if category in heat_values:
                total_heat += heat_values[category] * quantity
        
        return total_heat # Вт
    
    def check_cooling_requirements(self, heat_watts: float, 
                                 cabinet_volume: float) -> Dict[str, any]:
        """Проверка необходимости охлаждения"""
        result = {
            "heat_dissipation_w": heat_watts,
            "cooling_required": False,
            "recommendations": []
        }
        
        # Упрощённые правила
        if heat_watts > 1000: # Более 1 кВт
            result["cooling_required"] = True
            result["recommendations"].append({
                "type": "forced_ventilation",
                "message": "Требуется принудительная вентиляция",
                "min_airflow": f"{heat_watts / 20:.0f} м³/ч" # 20 Вт/м³·ч
            })
        
        elif heat_watts > 500: # 500 Вт - 1 кВт
            result["recommendations"].append({
                "type": "natural_ventilation",
                "message": "Рекомендуется естественная вентиляция",
                "vent_area": f"{heat_watts * self.HEAT_DISSIPATION_PER_KW / 1000:.3f} м²"
            })
        
        return result