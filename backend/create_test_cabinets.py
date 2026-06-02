# create_test_cabinets.py
import urllib.request
import json

url = "http://localhost:8000/configurations/"  # Правильный URL

cabinets = [
    {
        "name": "Шкаф ЩО70 600x2000",
        "shell_type": "scho70",
        "width": 600,
        "height": 2000,
        "depth": 400,
        "description": "Базовый шкаф ЩО70"
    },
    {
        "name": "Шкаф ЩО70 800x2200", 
        "shell_type": "scho70",
        "width": 800,
        "height": 2200,
        "depth": 400,
        "description": "Широкий шкаф ЩО70"
    },
    {
        "name": "Шкаф ВРУ-1 600x1800",
        "shell_type": "vru1",
        "width": 600,
        "height": 1800,
        "depth": 400,
        "description": "Шкаф ВРУ-1 для теста ошибки"
    }
]

for cabinet in cabinets:
    data = json.dumps(cabinet, ensure_ascii=False).encode('utf-8')
    req = urllib.request.Request(
        url,
        data=data,
        headers={'Content-Type': 'application/json'},
        method='POST'
    )
    
    try:
        with urllib.request.urlopen(req) as response:
            result = json.loads(response.read().decode('utf-8'))
            print(f"✅ Создан: {cabinet['name']} (тип: {cabinet['shell_type']})")
    except urllib.error.HTTPError as e:
        error_body = e.read().decode('utf-8')
        print(f"❌ Ошибка {e.code}: {error_body}")