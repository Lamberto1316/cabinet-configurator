"""
Правила совместимости компонентов
"""
from typing import Dict, List

class CompatibilityRules:
    """Правила совместимости материалов, IP-рейтингов и т.д."""
    
    @staticmethod
    def check_material_compatibility(materials: List[str]) -> List[Dict]:
        """Проверка совместимости материалов"""
        issues = []
        
        incompatible_pairs = [
            ("aluminum", "steel"), # Гальваническая пара
            ("copper", "aluminum"),
        ]
        
        for mat1, mat2 in incompatible_pairs:
            if mat1 in materials and mat2 in materials:
                issues.append({
                    "code": "MAT001",
                    "severity": "warning",
                    "message": f"Материалы {mat1} и {mat2} могут вызывать коррозию",
                    "materials": [mat1, mat2],
                    "solution": "Используйте изолирующие прокладки"
                })
        
        return issues
    
    @staticmethod
    def check_ip_rating_consistency(ip_rating: str, components: List[Dict]) -> List[Dict]:
        """Проверка соответствия IP-рейтинга компонентов"""
        issues = []
        
        # Компоненты с фиксированным IP-рейтингом
        ip_requirements = {
            "fan": "IP54", # Вентиляторы обычно IP54
            "heater": "IP65", # Нагреватели для влажных сред
        }
        
        for comp in components:
            category = comp.get("category", "")
            required_ip = ip_requirements.get(category)
            
            if required_ip and required_ip != ip_rating:
                # Сравниваем уровень защиты
                ip_num_current = int(ip_rating[2:]) if ip_rating[2:].isdigit() else 0
                ip_num_required = int(required_ip[2:]) if required_ip[2:].isdigit() else 0
                
                if ip_num_current < ip_num_required:
                    issues.append({
                        "code": "IP001",
                        "severity": "error",
                        "message": f"Компонент {category} требует IP{ip_num_required}, а шкаф имеет IP{ip_num_current}",
                        "component_category": category,
                        "required_ip": required_ip,
                        "current_ip": ip_rating
                    })
        
        return issues