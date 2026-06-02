# Верните старый main.py (без префиксов /api в include_router)
# backend/app/main.py - ВАРИАНТ БЕЗ ПРЕФИКСОВ
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import (
    components_router, 
    configurations_router,
    rules_router,
    rule_management_router,
    assemblies_router,
    export_router,
    three_d_router,
    dwg_templates_router,
    layers_router
)

app = FastAPI(
    title="Cabinet Configurator API",
    description="API для конфигуратора шкафов управления",
    version="2.5.0"
)

# Настройка CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Подключаем роутеры БЕЗ ПРЕФИКСОВ
app.include_router(components_router, prefix="/api")
app.include_router(configurations_router, prefix="/api")
app.include_router(rules_router, prefix="/api")
app.include_router(rule_management_router, prefix="/api")
app.include_router(assemblies_router, prefix="/api")
app.include_router(export_router, prefix="/api")
app.include_router(three_d_router, prefix="/api")
app.include_router(dwg_templates_router, prefix="/api")
app.include_router(layers_router, prefix="/api")

@app.get("/")
async def root():
    return {
        "message": "Cabinet Configurator API",
        "version": "2.5.0",
        "docs": "/docs",
        "redoc": "/redoc"
    }

@app.get("/health")
async def health_check():
    return {"status": "healthy"}