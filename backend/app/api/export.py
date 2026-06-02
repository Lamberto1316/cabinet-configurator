# backend/app/api/export.py
from fastapi import APIRouter

router = APIRouter(prefix="/export", tags=["export"])

@router.post("/3d/{config_id}")
async def export_3d_model():
    """Экспорт 3D модели (заглушка)"""
    return {"message": "3D экспорт будет реализован позже"}

@router.post("/drawing/{config_id}")
async def export_drawing():
    """Экспорт чертежей (заглушка)"""
    return {"message": "Экспорт чертежей будет реализован позже"}