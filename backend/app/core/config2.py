from pydantic_settings import BaseSettings
from typing import List, Optional, Union
import os
from pydantic import Field, validator

class Settings(BaseSettings):
    # База данных
    database_url: str = Field(..., env="DATABASE_URL")
    
    # Безопасность
    secret_key: str = Field("your-secret-key-change-in-production", env="SECRET_KEY")
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    
    # CORS - ДОБАВЬТЕ ЭТИ ПОЛЯ
    allowed_hosts: Union[str, List[str]] = Field("localhost,127.0.0.1", env="ALLOWED_HOSTS")
    frontend_url: str = Field("http://localhost:3000", env="FRONTEND_URL")
    
    # Пути
    base_dir: str = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    static_dir: str = os.path.join(base_dir, "static")
    models_dir: str = os.path.join(static_dir, "models")
    
    # Настройки приложения
    debug: bool = Field(False, env="DEBUG")
    project_name: str = "Cabinet Configurator API"
    version: str = "1.0.0"
    
    # Валидаторы для преобразования строк в списки
    @validator('allowed_hosts', pre=True)
    def parse_allowed_hosts(cls, v):
        if isinstance(v, str):
            return [host.strip() for host in v.split(',')]
        return v
    
    @validator('debug', pre=True)
    def parse_debug(cls, v):
        if isinstance(v, str):
            return v.lower() == 'true'
        return v
    
    class Config:
        env_file = ".env"
        extra = "ignore"  # ← ВАЖНО: игнорировать лишние поля

settings = Settings()