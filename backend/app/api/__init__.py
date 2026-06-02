# backend/app/api/__init__.py
from .components import router as components_router
from .configurations import router as configurations_router
from .rules import router as rules_router
from .rule_management import router as rule_management_router
from .assemblies import router as assemblies_router
from .export import router as export_router
from .three_d import router as three_d_router
from .dwg_templates import router as dwg_templates_router
from .layers import router as layers_router


__all__ = [
    "components_router",
    "configurations_router", 
    "rules_router",
    "rule_management_router",
    "assemblies_router",
    "export_router",
    "three_d_router",
    "dwg_templates_router",
    "layers_router"
]