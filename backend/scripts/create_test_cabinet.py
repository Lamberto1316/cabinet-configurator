import requests
import json

url = "http://localhost:8000/api/configurations/"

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
    }
]

for cabinet in cabinets:
    response = requests.post(url, json=cabinet)
    if response.status_code == 200:
        print(f"✅ Создан: {cabinet['name']}")
    else:
        print(f"❌ Ошибка {response.status_code}: {response.text}")