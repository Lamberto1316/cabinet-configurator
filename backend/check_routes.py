# backend/check_routes.py
from app.main import app

print("Зарегистрированные маршруты:")
print("=" * 50)

for route in app.routes:
    if hasattr(route, "path"):
        methods = route.methods if hasattr(route, "methods") else []
        print(f"{route.path:40} {methods}")