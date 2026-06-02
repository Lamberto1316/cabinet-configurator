from pydantic_settings import BaseSettings
from typing import List
import os

class Settings(BaseSettings):
    # ===== ОСНОВНЫЕ НАСТРОЙКИ =====
    
    # Обязательно из .env
    database_url: str
    
    # CORS
    allowed_origins: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000", 
        "http://localhost:8000",
        "http://127.0.0.1:8000"
    ]
    
    # ===== НАСТРОЙКИ ПРИЛОЖЕНИЯ =====
    
    # Для FastAPI app()
    project_name: str = "Cabinet Configurator API"
    version: str = "1.0.0"
    
    # Безопасность
    secret_key: str = "dev-secret-key-change-this-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    
    # Режим
    debug: bool = True  # Включаем для разработки
    
    # Фронтенд
    frontend_url: str = "http://localhost:3000"
    
    # ===== ПУТИ (вычисляемые) =====
    
    @property
    def base_dir(self):
        """Базовый каталог проекта"""
        return os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    
    @property
    def static_dir(self):
        """Каталог статических файлов"""
        return os.path.join(self.base_dir, "static")
    
    @property
    def models_dir(self):
        """Каталог 3D моделей"""
        return os.path.join(self.static_dir, "models")
    
    class Config:
        env_file = ".env"
        extra = "ignore"  # Игнорируем лишние поля в .env

settings = Settings()