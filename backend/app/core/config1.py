from pydantic_settings import BaseSettings
from typing import List, Optional
import os

class Settings(BaseSettings):
    # База данных
    database_url: str = os.getenv("DATABASE_URL")
    
    # Безопасность
    secret_key: str = os.getenv("SECRET_KEY", "your-secret-key")
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    
    # CORS
    allowed_origins: List[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]
    
    # Пути
    base_dir: str = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    static_dir: str = os.path.join(base_dir, "static")
    models_dir: str = os.path.join(static_dir, "models")
    
    # Настройки приложения
    debug: bool = os.getenv("DEBUG", "False").lower() == "true"
    project_name: str = "Cabinet Configurator API"
    version: str = "1.0.0"
    
    class Config:
        env_file = ".env"

settings = Settings()