# backend/app/api/three_d.py
from fastapi import APIRouter

router = APIRouter(prefix="/three-d", tags=["3d"])

@router.post("/generate/{config_id}")
async def generate_3d_model():
    """Генерация 3D модели (заглушка)"""
    return {"message": "3D генерация будет реализован позже"}