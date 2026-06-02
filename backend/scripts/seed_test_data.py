"""
Скрипт наполнения базы данных тестовыми данными для конфигуратора шкафов
Версия 2.5: Поддержка 5 типов оболочек, все компоненты для 9 шагов мастера
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.models import (
    Base, CabinetComponent, CabinetConfiguration, ValidationRule, 
    CabinetAssembly, MMCModuleConfig, Project, ExportHistory
)
from app.core.database import SessionLocal, engine
from datetime import datetime
import uuid

def seed_test_data():
    """Основная функция наполнения базы данных"""
    db = SessionLocal()
    
    try:
        print("="*60)
        print("🧹 ОЧИСТКА СУЩЕСТВУЮЩИХ ДАННЫХ...")
        print("="*60)
        
        # Очищаем таблицы в правильном порядке (с учетом foreign keys)
        db.query(ExportHistory).delete()
        db.query(MMCModuleConfig).delete()
        db.query(CabinetAssembly).delete()
        db.query(CabinetConfiguration).delete()
        db.query(ValidationRule).delete()
        db.query(CabinetComponent).delete()
        db.query(Project).delete()
        
        print("✅ Старые данные удалены")
        print()
        
        # =========== 1. СОЗДАЕМ КОМПОНЕНТЫ ===========
        
        print("="*60)
        print("📦 СОЗДАНИЕ ТЕСТОВЫХ КОМПОНЕНТОВ...")
        print("="*60)
        
        test_components = []
        
        # === 1.1 БАЗОВЫЕ ШКАФЫ (5 типов оболочек) ===
        
        print("🔧 Базовые шкафы (5 типов оболочек)...")
        
        base_cabinets = [
            # === ЩО70 шкафы ===
            {
                "article": "ЩО70-ОД-600-2000-400",
                "name": "ЩО70 однодверный 600x2000x400 мм",
                "category": "base_cabinet",
                "description": "Щит освещения ЩО70 однодверный, степень защиты IP54",
                "price": 18500.0,
                "material": "steel",
                "color": "RAL 7035",
                "shell_type": "scho70",
                "bounding_box": {"width": 600, "height": 2000, "depth": 400},
                "specifications": {
                    "weight": 55.0,
                    "ip_rating": "IP54",
                    "max_current": 250,
                    "u_height": 42,
                    "door_type": "single"
                }
            },
            {
                "article": "ЩО70-2Д-800-2000-400",
                "name": "ЩО70-2 двухдверный 800x2000x400 мм",
                "category": "base_cabinet",
                "description": "Щит освещения ЩО70 двухдверный, степень защиты IP54",
                "price": 22500.0,
                "material": "steel",
                "color": "RAL 7035",
                "shell_type": "scho70",
                "bounding_box": {"width": 800, "height": 2000, "depth": 400},
                "specifications": {
                    "weight": 68.0,
                    "ip_rating": "IP54",
                    "max_current": 250,
                    "u_height": 42,
                    "door_type": "double"
                }
            },
            
            # === ВРУ шкафы ===
            {
                "article": "ВРУ-1-ОД-800-2200-500",
                "name": "ВРУ-1 однодверный 800x2200x500 мм",
                "category": "base_cabinet",
                "description": "Вводное распределительное устройство ВРУ-1",
                "price": 25500.0,
                "material": "steel",
                "color": "RAL 7035",
                "shell_type": "vru1",
                "bounding_box": {"width": 800, "height": 2200, "depth": 500},
                "specifications": {
                    "weight": 78.0,
                    "ip_rating": "IP54",
                    "max_current": 400,
                    "u_height": 48,
                    "door_type": "single"
                }
            },
            {
                "article": "ВРУ-2-2Д-1000-2200-600",
                "name": "ВРУ-2 двухдверный 1000x2200x600 мм",
                "category": "base_cabinet",
                "description": "Вводное распределительное устройство ВРУ-2",
                "price": 32500.0,
                "material": "steel",
                "color": "RAL 7035",
                "shell_type": "vru1",
                "bounding_box": {"width": 1000, "height": 2200, "depth": 600},
                "specifications": {
                    "weight": 95.0,
                    "ip_rating": "IP54",
                    "max_current": 400,
                    "u_height": 48,
                    "door_type": "double"
                }
            },
            
            # === Ампер-С шкафы ===
            {
                "article": "Ампер-С-ОД-600-2000-400",
                "name": "Ампер-С однодверный 600x2000x400 мм",
                "category": "base_cabinet",
                "description": "Оболочка Ампер-С однодверная",
                "price": 28500.0,
                "material": "steel",
                "color": "RAL 7035",
                "shell_type": "amper_s",
                "bounding_box": {"width": 600, "height": 2000, "depth": 400},
                "specifications": {
                    "weight": 62.0,
                    "ip_rating": "IP54",
                    "max_current": 1250,
                    "u_height": 42,
                    "door_type": "single"
                }
            },
            {
                "article": "Ампер-С-2Д-800-2000-400",
                "name": "Ампер-С двухдверный 800x2000x400 мм",
                "category": "base_cabinet",
                "description": "Оболочка Ампер-С двухдверная",
                "price": 33500.0,
                "material": "steel",
                "color": "RAL 7035",
                "shell_type": "amper_s",
                "bounding_box": {"width": 800, "height": 2000, "depth": 400},
                "specifications": {
                    "weight": 75.0,
                    "ip_rating": "IP54",
                    "max_current": 1250,
                    "u_height": 42,
                    "door_type": "double"
                }
            },
            {
                "article": "Ампер-С-БД-600-2000-400",
                "name": "Ампер-С без дверей 600x2000x400 мм",
                "category": "base_cabinet",
                "description": "Оболочка Ампер-С без дверей",
                "price": 24500.0,
                "material": "steel",
                "color": "RAL 7035",
                "shell_type": "amper_s",
                "bounding_box": {"width": 600, "height": 2000, "depth": 400},
                "specifications": {
                    "weight": 52.0,
                    "ip_rating": "IP31",
                    "max_current": 1250,
                    "u_height": 42,
                    "door_type": "none"
                }
            },
            
            # === Ампер-К шкафы ===
            {
                "article": "Ампер-К-ОД-800-2200-600",
                "name": "Ампер-К однодверный 800x2200x600 мм",
                "category": "base_cabinet",
                "description": "Оболочка Ампер-К для комплектных устройств",
                "price": 38500.0,
                "material": "steel",
                "color": "RAL 7035",
                "shell_type": "amper_k",
                "bounding_box": {"width": 800, "height": 2200, "depth": 600},
                "specifications": {
                    "weight": 88.0,
                    "ip_rating": "IP54",
                    "max_current": 1250,
                    "u_height": 48,
                    "door_type": "single"
                }
            },
            
            # === Ампер-ММС шкафы ===
            {
                "article": "Ампер-ММС-ОД-1000-2400-800",
                "name": "Ампер-ММС однодверный 1000x2400x800 мм",
                "category": "base_cabinet",
                "description": "Оболочка Ампер-ММС для модульных ячеек",
                "price": 45500.0,
                "material": "steel",
                "color": "RAL 7035",
                "shell_type": "amper_mmc",
                "bounding_box": {"width": 1000, "height": 2400, "depth": 800},
                "specifications": {
                    "weight": 125.0,
                    "ip_rating": "IP54",
                    "max_current": 6300,
                    "u_height": 54,
                    "door_type": "single"
                }
            }
        ]
        
        # === 1.2 IP КОМПЛЕКТЫ (шаг 2) ===
        
        print("🛡️ IP комплекты...")
        
        ip_components = [
            {
                "article": "IP54-KIT",
                "name": "Комплект для IP54",
                "category": "ip_rating",
                "description": "Комплект уплотнений для степени защиты IP54",
                "price": 1250.0,
                "specifications": {
                    "protection": "IP54",
                    "material": "rubber",
                    "kit_includes": ["door_seals", "cable_glands", "ventilation_plugs"]
                }
            },
            {
                "article": "IP65-KIT",
                "name": "Комплект для IP65",
                "category": "ip_rating",
                "description": "Комплект уплотнений для степени защиты IP65",
                "price": 2550.0,
                "specifications": {
                    "protection": "IP65",
                    "material": "silicone",
                    "kit_includes": ["door_seals", "cable_glands", "ventilation_plugs", "drainage_plugs"]
                }
            }
        ]
        
        # === 1.3 КРЫШИ (шаг 2) ===
        
        print("🏠 Крыши и козырьки...")
        
        roof_components = [
            # Крыши-накладки
            {
                "article": "ROOF-OV-600",
                "name": "Крыша-накладка 600мм",
                "category": "roof",
                "subcategory": "overlay",
                "description": "Крыша-накладка для защиты от осадков сверху",
                "price": 4650.0,
                "material": "steel",
                "bounding_box": {"width": 600, "depth": 500, "height": 50},
                "specifications": {
                    "angle": 10,
                    "drainage": True,
                    "overhang": 50
                }
            },
            {
                "article": "ROOF-OV-800",
                "name": "Крыша-накладка 800мм",
                "category": "roof",
                "subcategory": "overlay",
                "description": "Крыша-накладка увеличенного размера",
                "price": 5250.0,
                "material": "steel",
                "bounding_box": {"width": 800, "depth": 500, "height": 50},
                "specifications": {
                    "angle": 10,
                    "drainage": True,
                    "overhang": 50
                }
            },
            
            # Козырьки
            {
                "article": "CANOPY-200",
                "name": "Козырек 200мм",
                "category": "roof",
                "subcategory": "canopy",
                "description": "Защитный козырек от косого дождя",
                "price": 3350.0,
                "material": "aluminum",
                "specifications": {
                    "overhang": 200,
                    "adjustable": True,
                    "material_thickness": 1.5
                }
            },
            {
                "article": "CANOPY-300",
                "name": "Козырек 300мм",
                "category": "roof",
                "subcategory": "canopy",
                "description": "Усиленный козырек с большим вылетом",
                "price": 3850.0,
                "material": "aluminum",
                "specifications": {
                    "overhang": 300,
                    "adjustable": True,
                    "material_thickness": 2.0
                }
            }
        ]
        
        # === 1.4 ДВЕРИ (шаг 3) ===
        
        print("🚪 Двери...")
        
        door_components = [
            {
                "article": "DOOR-ST-600-ОД",
                "name": "Дверь стальная однодверная 600мм",
                "category": "door",
                "subcategory": "single",
                "description": "Дверь стальная с возможностью остекления",
                "price": 8750.0,
                "material": "steel",
                "color": "RAL 7035",
                "bounding_box": {"width": 600, "height": 1800, "depth": 35},
                "specifications": {
                    "thickness": 1.5,
                    "weight": 13.0,
                    "has_window": True,
                    "default_window": "small",
                    "fire_rating": 30,
                    "window_size": "100x200"
                }
            },
            {
                "article": "DOOR-AL-600-ОД",
                "name": "Дверь алюминиевая однодверная 600мм",
                "category": "door",
                "subcategory": "single",
                "description": "Дверь алюминиевая легкая",
                "price": 12850.0,
                "material": "aluminum",
                "color": "Серебро",
                "bounding_box": {"width": 600, "height": 1800, "depth": 40},
                "specifications": {
                    "thickness": 2.0,
                    "weight": 8.5,
                    "has_window": False,
                    "fire_rating": 0
                }
            },
            {
                "article": "DOOR-ST-800-2Д",
                "name": "Дверь стальная двухдверная 800мм",
                "category": "door",
                "subcategory": "double",
                "description": "Двухстворчатая дверь стальная",
                "price": 15500.0,
                "material": "steel",
                "color": "RAL 7035",
                "bounding_box": {"width": 800, "height": 1800, "depth": 40},
                "specifications": {
                    "thickness": 2.0,
                    "weight": 23.0,
                    "has_window": True,
                    "default_window": "large",
                    "fire_rating": 60,
                    "window_size": "200x400"
                }
            },
            {
                "article": "DOOR-SS-600-ОД",
                "name": "Дверь нержавеющая однодверная 600мм",
                "category": "door",
                "subcategory": "single",
                "description": "Дверь из нержавеющей стали",
                "price": 22500.0,
                "material": "stainless_steel",
                "color": "Матовая",
                "bounding_box": {"width": 600, "height": 1800, "depth": 30},
                "specifications": {
                    "thickness": 1.2,
                    "weight": 11.0,
                    "has_window": True,
                    "default_window": "full",
                    "fire_rating": 90,
                    "window_size": "300x500"
                }
            }
        ]
        
        # === 1.5 ЗАДНИЕ СТЕНКИ (шаг 4) ===
        
        print("🧱 Задние стенки...")
        
        back_wall_components = [
            {
                "article": "BACK-SOLID-600",
                "name": "Задняя стенка глухая 600мм",
                "category": "back_wall",
                "description": "Глухая задняя стенка из стали",
                "price": 3650.0,
                "material": "steel",
                "specifications": {
                    "thickness": 1.0,
                    "ventilated": False,
                    "removable": False
                }
            },
            {
                "article": "BACK-VENT-600",
                "name": "Задняя стенка вентилируемая 600мм",
                "category": "back_wall",
                "description": "Задняя стенка с вентиляционными отверстиями",
                "price": 4350.0,
                "material": "steel",
                "specifications": {
                    "thickness": 1.0,
                    "ventilated": True,
                    "perforation": "25%",
                    "removable": True
                }
            },
            {
                "article": "BACK-DOOR-600",
                "name": "Задняя дверь 600мм",
                "category": "back_wall",
                "description": "Задняя дверь для двустороннего обслуживания",
                "price": 7950.0,
                "material": "steel",
                "specifications": {
                    "thickness": 1.5,
                    "with_window": False,
                    "removable": True
                }
            }
        ]
        
        # === 1.6 КАБЕЛЬНЫЕ ФЛАНЦЫ (шаг 5) ===
        
        print("🔌 Кабельные фланцы...")
        
        flange_components = [
            {
                "article": "FLANGE-PG9",
                "name": "Кабельный фланец PG9",
                "category": "cable_flange",
                "description": "Фланец для кабельных вводов PG9",
                "price": 165.0,
                "material": "plastic",
                "specifications": {
                    "holes": 4,
                    "size": "PG9",
                    "ip_rating": "IP54",
                    "material": "polyamide"
                }
            },
            {
                "article": "FLANGE-PG11",
                "name": "Кабельный фланец PG11",
                "category": "cable_flange",
                "description": "Фланец для кабельных вводов PG11",
                "price": 195.0,
                "material": "plastic",
                "specifications": {
                    "holes": 4,
                    "size": "PG11",
                    "ip_rating": "IP54",
                    "material": "polyamide"
                }
            },
            {
                "article": "FLANGE-PG16",
                "name": "Кабельный фланец PG16",
                "category": "cable_flange",
                "description": "Фланец для кабельных вводов PG16",
                "price": 235.0,
                "material": "plastic",
                "specifications": {
                    "holes": 4,
                    "size": "PG16",
                    "ip_rating": "IP54",
                    "material": "polyamide"
                }
            }
        ]
        
        # === 1.7 ЦОКОЛИ (шаг 6) ===
        
        print("🏗️ Цоколи...")
        
        base_components = [
            {
                "article": "BASE-100",
                "name": "Цоколь 100мм",
                "category": "base",
                "description": "Стандартный цоколь высотой 100мм",
                "price": 2850.0,
                "material": "steel",
                "specifications": {
                    "height": 100,
                    "adjustable": True,
                    "cable_access": False,
                    "adjustment_range": [80, 120]
                }
            },
            {
                "article": "BASE-150",
                "name": "Цоколь 150мм",
                "category": "base",
                "description": "Высокий цоколь для кабельного ввода снизу",
                "price": 3650.0,
                "material": "steel",
                "specifications": {
                    "height": 150,
                    "adjustable": True,
                    "cable_access": True,
                    "adjustment_range": [130, 170]
                }
            }
        ]
        
        # === 1.8 БОКОВЫЕ СТЕНКИ (шаг 7) ===
        
        print("📏 Боковые стенки...")
        
        side_wall_components = [
            {
                "article": "SIDE-PANEL-СТАНД",
                "name": "Боковая панель стандартная",
                "category": "side_wall",
                "description": "Стандартная боковая стенка шкафа",
                "price": 3350.0,
                "material": "steel",
                "specifications": {
                    "thickness": 1.0,
                    "removable": False,
                    "ventilated": False,
                    "mounting_holes": True
                }
            },
            {
                "article": "SIDE-PANEL-ВЕНТ",
                "name": "Боковая панель вентилируемая",
                "category": "side_wall",
                "description": "Боковая стенка с перфорацией для вентиляции",
                "price": 3850.0,
                "material": "steel",
                "specifications": {
                    "thickness": 1.0,
                    "removable": True,
                    "ventilated": True,
                    "perforation": "30%",
                    "mounting_holes": True
                }
            }
        ]
        
        # === 1.9 РЫМ-БОЛТЫ (шаг 8) ===
        
        print("🔩 Рым-болты...")
        
        lug_components = [
            {
                "article": "LIFTING-LUG-M8",
                "name": "Рым-болт M8",
                "category": "lifting_lug",
                "description": "Рым-болт для транспортировки M8",
                "price": 265.0,
                "material": "steel",
                "specifications": {
                    "size": "M8",
                    "load_capacity": 100,
                    "thread_length": 20,
                    "includes_nut": True
                }
            },
            {
                "article": "LIFTING-LUG-M10",
                "name": "Рым-болт M10",
                "category": "lifting_lug",
                "description": "Рым-болт для транспортировки M10",
                "price": 335.0,
                "material": "steel",
                "specifications": {
                    "size": "M10",
                    "load_capacity": 200,
                    "thread_length": 25,
                    "includes_nut": True
                }
            },
            {
                "article": "LIFTING-LUG-M12",
                "name": "Рым-болт M12",
                "category": "lifting_lug",
                "description": "Рым-болт для транспортировки M12",
                "price": 425.0,
                "material": "steel",
                "specifications": {
                    "size": "M12",
                    "load_capacity": 500,
                    "thread_length": 30,
                    "includes_nut": True
                }
            }
        ]
        
        # === 1.10 ВНУТРЕННИЕ КОМПОНЕНТЫ (для 2D наполнения) ===
        
        print("🧩 Внутренние компоненты для 2D...")
        
        internal_components = [
            # Монтажные платы
            {
                "article": "MOUNT-PLATE-300x400",
                "name": "Монтажная пластина 300x400",
                "category": "internal",
                "subcategory": "mounting_plate",
                "description": "Монтажная пластина для оборудования DIN-рейки",
                "price": 1250.0,
                "material": "steel",
                "specifications": {
                    "size": "300x400",
                    "thickness": 2.0,
                    "din_rails": 3,
                    "mounting_holes": True
                },
                "bounding_box": {"width": 300, "height": 400, "depth": 2}
            },
            {
                "article": "MOUNT-PLATE-400x600",
                "name": "Монтажная пластина 400x600",
                "category": "internal",
                "subcategory": "mounting_plate",
                "description": "Большая монтажная пластина для оборудования",
                "price": 1850.0,
                "material": "steel",
                "specifications": {
                    "size": "400x600",
                    "thickness": 2.5,
                    "din_rails": 5,
                    "mounting_holes": True
                },
                "bounding_box": {"width": 400, "height": 600, "depth": 2.5}
            },
            
            # Вертикальные секции
            {
                "article": "VERT-SECTION-600",
                "name": "Секция вертикальная 600мм",
                "category": "internal",
                "subcategory": "section",
                "description": "Вертикальная секция для разделения шкафа",
                "price": 1950.0,
                "material": "steel",
                "specifications": {
                    "width": 600,
                    "height": 2000,
                    "thickness": 1.5,
                    "mounting_holes": True
                },
                "bounding_box": {"width": 600, "height": 2000, "depth": 20}
            },
            
            # Горизонтальные направляющие
            {
                "article": "HOR-RAIL-600",
                "name": "Направляющая горизонтальная 600мм",
                "category": "internal",
                "subcategory": "rail",
                "description": "Горизонтальная направляющая для монтажа",
                "price": 850.0,
                "material": "steel",
                "specifications": {
                    "length": 600,
                    "din_compatible": True,
                    "mounting_holes": True
                },
                "bounding_box": {"width": 600, "height": 30, "depth": 20}
            },
            
            # Кабельные каналы
            {
                "article": "CABLE-DUCT-50x50",
                "name": "Кабельный канал 50x50",
                "category": "internal",
                "subcategory": "cable_management",
                "description": "Канал для прокладки кабелей",
                "price": 650.0,
                "material": "plastic",
                "specifications": {
                    "size": "50x50",
                    "length": 500,
                    "color": "gray",
                    "cover_type": "snap-on"
                },
                "bounding_box": {"width": 500, "height": 50, "depth": 50}
            },
            
            # Вентиляторы
            {
                "article": "FAN-120MM-220V",
                "name": "Вентилятор 120мм 220В",
                "category": "internal",
                "subcategory": "cooling",
                "description": "Вентилятор для охлаждения шкафа",
                "price": 2650.0,
                "material": "plastic",
                "specifications": {
                    "size": "120mm",
                    "voltage": "220V",
                    "airflow": "85 CFM",
                    "noise_level": "35 dB",
                    "ip_rating": "IP44"
                },
                "bounding_box": {"width": 120, "height": 120, "depth": 38}
            }
        ]
        
        # Объединяем все компоненты
        all_components = (
            base_cabinets + 
            ip_components + 
            roof_components + 
            door_components + 
            back_wall_components + 
            flange_components + 
            base_components + 
            side_wall_components + 
            lug_components + 
            internal_components
        )
        
        # Создаем компоненты в БД
        created_components = []
        for component_data in all_components:
            component = CabinetComponent(**component_data)
            db.add(component)
            created_components.append(component)
        
        db.commit()
        print(f"✅ Создано {len(created_components)} компонентов")
        
        # Статистика по категориям
        categories_count = {}
        for comp in created_components:
            cat = comp.category
            categories_count[cat] = categories_count.get(cat, 0) + 1
        
        print("\n📊 Статистика по категориям:")
        for cat, count in sorted(categories_count.items()):
            print(f"  • {cat}: {count} шт.")
        
        # =========== 2. СОЗДАЕМ ПРАВИЛА ВАЛИДАЦИИ ===========
        
        print("\n" + "="*60)
        print("⚖️ СОЗДАНИЕ ПРАВИЛ ВАЛИДАЦИИ...")
        print("="*60)
        
        validation_rules = [
            {
                "rule_code": "DIM001",
                "name": "Минимальная ширина шкафа",
                "description": "Проверка минимальной ширины шкафа",
                "category": "dimension",
                "rule_type": "validation",
                "severity": "error",
                "condition": {
                    "field": "width", 
                    "operator": ">=", 
                    "value": 400
                },
                "error_message": "Ширина шкафа должна быть не менее 400 мм",
                "parameters": {"unit": "mm"},
                "applies_to": ["base_cabinet"],
                "priority": 100
            },
            {
                "rule_code": "DIM002",
                "name": "Максимальная высота шкафа",
                "description": "Проверка максимальной высоты шкафа",
                "category": "dimension",
                "rule_type": "validation",
                "severity": "error",
                "condition": {
                    "field": "height", 
                    "operator": "<=", 
                    "value": 2400
                },
                "error_message": "Высота шкафа не должна превышать 2400 мм",
                "parameters": {"unit": "mm"},
                "applies_to": ["base_cabinet"],
                "priority": 100
            },
            {
                "rule_code": "SHELL001",
                "name": "Совместимость типа оболочки",
                "description": "Проверка совместимости выбранных компонентов с типом оболочки",
                "category": "compatibility",
                "rule_type": "validation",
                "severity": "error",
                "condition": {
                    "operator": "in",
                    "field": "shell_type",
                    "value": ["scho70", "vru1", "amper_s", "amper_k", "amper_mmc"]
                },
                "error_message": "Все шкафы в установке должны быть одного типа оболочки",
                "applies_to": ["assembly"],
                "priority": 90
            },
            {
                "rule_code": "ROOF001",
                "name": "Совместимость крыш",
                "description": "Проверка совместимости крыши-накладки и козырька",
                "category": "compatibility",
                "rule_type": "validation",
                "severity": "warning",
                "condition": {
                    "operator": "not",
                    "condition": {
                        "operator": "and",
                        "conditions": [
                            {"field": "has_overlay_roof", "operator": "==", "value": True},
                            {"field": "has_canopy_roof", "operator": "==", "value": True}
                        ]
                    }
                },
                "error_message": "Не рекомендуется использовать одновременно крышу-накладку и козырек",
                "applies_to": ["roof_selection"],
                "priority": 80
            },
            {
                "rule_code": "CURRENT001",
                "name": "Ограничение тока по типу оболочки",
                "description": "Проверка номинального тока в зависимости от типа оболочки",
                "category": "electrical",
                "rule_type": "validation",
                "severity": "error",
                "condition": {
                    "operator": "or",
                    "conditions": [
                        {
                            "operator": "and",
                            "conditions": [
                                {"field": "shell_type", "operator": "==", "value": "scho70"},
                                {"field": "nominal_current", "operator": "<=", "value": 250}
                            ]
                        },
                        {
                            "operator": "and",
                            "conditions": [
                                {"field": "shell_type", "operator": "==", "value": "vru1"},
                                {"field": "nominal_current", "operator": "<=", "value": 400}
                            ]
                        },
                        {
                            "operator": "and",
                            "conditions": [
                                {"field": "shell_type", "operator": "==", "value": "amper_s"},
                                {"field": "nominal_current", "operator": "<=", "value": 1250}
                            ]
                        },
                        {
                            "operator": "and",
                            "conditions": [
                                {"field": "shell_type", "operator": "==", "value": "amper_k"},
                                {"field": "nominal_current", "operator": "<=", "value": 1250}
                            ]
                        },
                        {
                            "operator": "and",
                            "conditions": [
                                {"field": "shell_type", "operator": "==", "value": "amper_mmc"},
                                {"field": "nominal_current", "operator": "<=", "value": 6300}
                            ]
                        }
                    ]
                },
                "error_message": "Номинальный ток превышает допустимый для выбранного типа оболочки",
                "applies_to": ["cabinet_selection"],
                "priority": 95
            },
            {
                "rule_code": "DOOR001",
                "name": "Совместимость двери с задней стенкой",
                "description": "Проверка совместимости двери и задней стенки при двустороннем обслуживании",
                "category": "compatibility",
                "rule_type": "validation",
                "severity": "error",
                "condition": {
                    "operator": "implication",
                    "if": {"field": "service_type", "operator": "==", "value": "double_sided"},
                    "then": {"field": "back_wall_type", "operator": "==", "value": "door"}
                },
                "error_message": "Для двустороннего обслуживания требуется задняя дверь",
                "applies_to": ["back_wall_selection"],
                "priority": 90
            }
        ]
        
        # Создаем правила в БД
        created_rules = []
        for rule_data in validation_rules:
            rule = ValidationRule(**rule_data)
            db.add(rule)
            created_rules.append(rule)
        
        db.commit()
        print(f"✅ Создано {len(created_rules)} правил валидации")
        
        # =========== 3. СОЗДАЕМ ТЕСТОВЫЕ КОНФИГУРАЦИИ ===========
        
        print("\n" + "="*60)
        print("🏭 СОЗДАНИЕ ТЕСТОВЫХ КОНФИГУРАЦИЙ...")
        print("="*60)
        
        # Находим ID некоторых компонентов для тестовой конфигурации
        scho70_cabinet = db.query(CabinetComponent).filter(
            CabinetComponent.article == "ЩО70-ОД-600-2000-400"
        ).first()
        
        ip54_kit = db.query(CabinetComponent).filter(
            CabinetComponent.article == "IP54-KIT"
        ).first()
        
        door_single = db.query(CabinetComponent).filter(
            CabinetComponent.article == "DOOR-ST-600-ОД"
        ).first()
        
        # Создаем тестовую конфигурацию
        test_configuration = CabinetConfiguration(
            name="Тестовая конфигурация ЩО70",
            description="Пример конфигурации для тестирования",
            shell_type="scho70",
            wizard_step="frame_completed",
            nominal_current=100,
            service_type="single_sided",
            
            # Основные параметры
            width=600,
            height=2000,
            depth=400,
            ip_rating="IP54",
            material_type="steel",
            
            # Выбранные компоненты
            selected_base_cabinet_id=scho70_cabinet.id if scho70_cabinet else None,
            selected_ip_rating_id=ip54_kit.id if ip54_kit else None,
            selected_door_id=door_single.id if door_single else None,
            
            # Опции
            door_options={
                "hinge_type": "external",
                "window_type": "small",
                "handle_type": "standard"
            },
            
            # Расчеты
            total_price=35000.0,
            total_weight=85.0
        )
        
        db.add(test_configuration)
        db.commit()
        print("✅ Создана тестовая конфигурация")
        
        # =========== 4. СОЗДАЕМ ТЕСТОВЫЙ ПРОЕКТ ===========
        
        print("\n" + "="*60)
        print("📋 СОЗДАНИЕ ТЕСТОВОГО ПРОЕКТА...")
        print("="*60)
        
        test_project = Project(
            name="Тестовый проект электроустановки",
            description="Пример проекта для демонстрации функционала",
            status="in_progress",
            tags=["тест", "демо", "электроустановка"]
        )
        
        db.add(test_project)
        db.commit()
        print("✅ Создан тестовый проект")
        
        # =========== 5. ВЫВОД СВОДНОЙ ИНФОРМАЦИИ ===========
        
        print("\n" + "="*60)
        print("🎉 ДАННЫЕ УСПЕШНО СОЗДАНЫ!")
        print("="*60)
        
        print(f"\n📊 СВОДНАЯ СТАТИСТИКА:")
        print(f"  • Компоненты: {len(created_components)} шт.")
        print(f"  • Правила валидации: {len(created_rules)} шт.")
        print(f"  • Тестовая конфигурация: 1 шт.")
        print(f"  • Тестовый проект: 1 шт.")
        
        print(f"\n📋 ТИПЫ ОБОЛОЧЕК И КОЛИЧЕСТВО ШКАФОВ:")
        shell_types_count = {}
        for comp in created_components:
            if comp.shell_type:
                shell_types_count[comp.shell_type] = shell_types_count.get(comp.shell_type, 0) + 1
        
        for shell_type, count in shell_types_count.items():
            print(f"  • {shell_type}: {count} шкафов")
        
        print(f"\n🔗 ТЕСТОВЫЕ API ЭНДПОИНТЫ:")
        print(f"  • Все компоненты: GET http://localhost:8000/api/components/")
        print(f"  • Компоненты по категории: GET http://localhost:8000/api/components/?category=door")
        print(f"  • Компоненты по типу оболочки: GET http://localhost:8000/api/components/?shell_type=scho70")
        print(f"  • Правила валидации: GET http://localhost:8000/api/rules/")
        print(f"  • Документация API: GET http://localhost:8000/docs")
        
        print(f"\n🚀 ИНСТРУКЦИЯ ПО ЗАПУСКУ:")
        print(f"  1. Запуск бэкенда: uvicorn app.main:app --reload")
        print(f"  2. Запуск фронтенда: npm start (в папке frontend)")
        print(f"  3. Открыть в браузере: http://localhost:3000")
        
        print(f"\n🧪 ТЕСТОВЫЙ СЦЕНАРИЙ:")
        print(f"  1. Откройте мастер конфигурации")
        print(f"  2. Выберите тип оболочки 'ЩО70'")
        print(f"  3. Выберите шкаф 'ЩО70 однодверный'")
        print(f"  4. Пройдите все 9 шагов мастера")
        print(f"  5. Проверьте сохранение данных через API")
        
        print("\n" + "="*60)
        print("✅ СКРИПТ ВЫПОЛНЕН УСПЕШНО!")
        print("="*60)
        
    except Exception as e:
        db.rollback()
        print(f"\n❌ ОШИБКА ПРИ СОЗДАНИИ ДАННЫХ: {e}")
        import traceback
        traceback.print_exc()
        raise
    finally:
        db.close()

if __name__ == "__main__":
    seed_test_data()