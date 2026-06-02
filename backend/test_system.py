import requests
import json

BASE_URL = "http://localhost:8000"

def test_endpoints():
    print("Тестирование системы Cabinet Configurator")
    print("=" * 50)
    
    endpoints = [
        ("GET", "/health", "Проверка здоровья"),
        ("GET", "/docs", "Документация API"),
        ("GET", "/api/components/", "Список компонентов"),
        ("GET", "/api/configurations/", "Список конфигураций"),
        ("GET", "/api/rules/", "Список правил"),
    ]
    
    for method, endpoint, description in endpoints:
        try:
            if method == "GET":
                response = requests.get(f"{BASE_URL}{endpoint}")
            elif method == "POST":
                response = requests.post(f"{BASE_URL}{endpoint}")
            
            status = "✅" if response.status_code in [200, 201] else "⚠️"
            print(f"{status} {description:30} {endpoint:25} [{response.status_code}]")
            
            if response.status_code != 200 and response.status_code != 201:
                print(f"   Ответ: {response.text[:100]}...")
                
        except Exception as e:
            print(f"❌ {description:30} {endpoint:25} [Ошибка: {e}]")
    
    print("\n" + "=" * 50)
    print("Сервер должен быть запущен: uvicorn app.main:app --reload")
    print("Документация: http://localhost:8000/docs")

if __name__ == "__main__":
    test_endpoints()