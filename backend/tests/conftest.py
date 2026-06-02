import pytest
import asyncio
from typing import Generator, AsyncGenerator
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from fastapi.testclient import TestClient

from app.core.database import Base, get_db
from app.main import app
from app.models import CabinetComponent, ValidationRule

# Тестовая БД в памяти
TEST_DATABASE_URL = "sqlite:///./test.db"

engine = create_engine(
    TEST_DATABASE_URL, connect_args={"check_same_thread": False}
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(scope="session")
def db_engine():
    """Движок тестовой БД"""
    Base.metadata.create_all(bind=engine)
    yield engine
    Base.metadata.drop_all(bind=engine)

@pytest.fixture(scope="function")
def db_session(db_engine) -> Generator[Session, None, None]:
    """Сессия тестовой БД"""
    connection = db_engine.connect()
    transaction = connection.begin()
    session = TestingSessionLocal(bind=connection)
    
    yield session
    
    session.close()
    transaction.rollback()
    connection.close()

@pytest.fixture(scope="function")
def client(db_session) -> Generator[TestClient, None, None]:
    """Тестовый клиент FastAPI"""
    def override_get_db():
        try:
            yield db_session
        finally:
            pass
    
    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    app.dependency_overrides.clear()

@pytest.fixture
def sample_components(db_session):
    """Тестовые компоненты"""
    components = [
        CabinetComponent(
            article="FRAME-600x2000x400",
            name="Рама 600x2000x400 мм",
            category="frame",
            price=12500.0
        ),
        CabinetComponent(
            article="DOOR-SOLID-600x600", 
            name="Дверь глухая 600x600 мм",
            category="door",
            price=4500.0
        )
    ]
    
    db_session.add_all(components)
    db_session.commit()
    return components

@pytest.fixture
def sample_rules(db_session):
    """Тестовые правила"""
    rules = [
        ValidationRule(
            rule_code="DIM001",
            name="Минимальная ширина",
            category="dimension",
            rule_type="validation",
            severity="error",
            condition={
                "type": "range_check",
                "field": "width",
                "min": 400,
                "max": 1200
            },
            error_message="Ширина должна быть от {min} до {max} мм",
            priority=100,
            is_active=True
        ),
        ValidationRule(
            rule_code="COMP001",
            name="Обязательная рама",
            category="compatibility", 
            rule_type="validation",
            severity="error",
            condition={
                "type": "category_required",
                "category": "frame",
                "min_count": 1
            },
            error_message="Конфигурация должна содержать хотя бы одну раму",
            priority=90,
            is_active=True
        )
    ]
    
    db_session.add_all(rules)
    db_session.commit()
    return rules