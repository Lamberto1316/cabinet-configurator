import json
import os
from pathlib import Path
from typing import Dict, List, Optional
from pygltflib import GLTF2, Scene, Node, Mesh, Primitive, Buffer, BufferView, Accessor
import numpy as np
from ..core.config import settings

class ThreeDBuilder:
    """Сервис для сборки 3D моделей шкафов"""
    
    def _init_(self):
        self.models_dir = Path(settings.models_dir)
        self.components_cache = {}
    
    async def build_cabinet_scene(self, config: Dict) -> str:
        """Собрать 3D сцену шкафа из компонентов"""
        
        # 1. Создаем базовую структуру glTF
        gltf = GLTF2()
        gltf.scene = 0
        gltf.scenes = [Scene(nodes=[])]
        gltf.nodes = []
        gltf.meshes = []
        
        # 2. Загружаем и добавляем компоненты
        components = config.get("components", {})
        positions = config.get("positions", {})
        
        node_index = 0
        for comp_id, component in components.items():
            # Получаем позицию компонента
            position = positions.get(comp_id, {"x": 0, "y": 0, "z": 0})
            
            # Загружаем модель компонента
            model_path = self.models_dir / f"{component['article']}.glb"
            if model_path.exists():
                # В реальности здесь будет сложная логика загрузки и объединения
                node = self._create_node_from_model(
                    model_path, 
                    position,
                    node_index
                )
                if node:
                    gltf.nodes.append(node)
                    gltf.scenes[0].nodes.append(node_index)
                    node_index += 1
        
        # 3. Сохраняем временный файл
        output_path = self.models_dir / f"temp_{config['id']}.glb"
        gltf.save(output_path)
        
        return str(output_path.relative_to(settings.static_dir))
    
    def _create_node_from_model(self, model_path: Path, position: Dict, index: int) -> Optional[Node]:
        """Создать узел из модели"""
        # Упрощенная реализация
        # В реальности здесь будет загрузка и обработка glTF
        return Node(
            name=f"component_{index}",
            mesh=0,  # В реальности будет индекс соответствующего mesh
            translation=[position.get("x", 0), position.get("y", 0), position.get("z", 0)],
            scale=[1.0, 1.0, 1.0],
            rotation=[0.0, 0.0, 0.0, 1.0]
        )
    
    def calculate_bounding_box(self, config: Dict) -> Dict:
        """Рассчитать габариты шкафа"""
        components = config.get("components", {})
        
        max_x, max_y, max_z = 0, 0, 0
        min_x, min_y, min_z = 0, 0, 0
        
        for comp in components.values():
            bbox = comp.get("bounding_box", {})
            pos = comp.get("position", {"x": 0, "y": 0, "z": 0})
            
            width = bbox.get("width", 0)
            height = bbox.get("height", 0)
            depth = bbox.get("depth", 0)
            
            max_x = max(max_x, pos["x"] + width/2)
            min_x = min(min_x, pos["x"] - width/2)
            max_y = max(max_y, pos["y"] + height/2)
            min_y = min(min_y, pos["y"] - height/2)
            max_z = max(max_z, pos["z"] + depth/2)
            min_z = min(min_z, pos["z"] - depth/2)
        
        return {
            "width": max_x - min_x,
            "height": max_y - min_y,
            "depth": max_z - min_z,
            "volume": (max_x - min_x) * (max_y - min_y) * (max_z - min_z) / 1e9,  # в м³
            "center": {
                "x": (max_x + min_x) / 2,
                "y": (max_y + min_y) / 2,
                "z": (max_z + min_z) / 2
            }
        }