// frontend/src/components/LayeredCabinet/LayeredCabinet.jsx
import React, { useState, useEffect } from 'react';
import { Group, Rect, Text, Line } from 'react-konva';
import { Html } from 'react-konva-utils';
import layersApi from '../../api/layersApi';
import cabinetApi from '../../api/cabinetApi';

// Цвета рамок для разных типов слоев
const LAYER_COLORS = {
  base: '#000000',
  door: '#9c27b0',
  component: '#1976d2',
  functional_block: '#ff9800',
  mmc_module: '#4caf50',
  default: '#cccccc'
};

const LayeredCabinet = ({ 
  cabinetId,
  width = 800,
  height = 2000,
  scale = 1,
  onLayerClick,
  onLayerDrag,
  showGrid = true,
  showBorders = true
}) => {
  const [layers, setLayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cabinetSvg, setCabinetSvg] = useState(null);
  const [cabinetInfo, setCabinetInfo] = useState(null);

  // Загрузка информации о шкафе и его SVG
  useEffect(() => {
    const loadCabinetInfo = async () => {
      if (!cabinetId) return;
      
      try {
        // Получаем конфигурацию шкафа
        const response = await cabinetApi.getConfigurationById(cabinetId);
        const cabinet = response.data;
        setCabinetInfo(cabinet);
        
        // Генерируем путь к SVG
        const name = cabinet.name || 'Шкаф';
        const encodedName = encodeURIComponent(name);
        const svgUrl = `/api/dwg-templates/enclosures/${encodedName}.svg`;
        
        // Загружаем SVG
        const svgResponse = await fetch(`http://localhost:8000${svgUrl}`);
        if (svgResponse.ok) {
          const svgText = await svgResponse.text();
          setCabinetSvg(svgText);
        }
      } catch (error) {
        console.error('Ошибка загрузки информации о шкафе:', error);
      }
    };
    
    loadCabinetInfo();
  }, [cabinetId]);

  // Загрузка слоев
  useEffect(() => {
    const loadLayers = async () => {
      if (!cabinetId) return;
      
      try {
        setLoading(true);
        console.log(`📦 Загрузка слоев для шкафа ${cabinetId}`);
        
        const response = await layersApi.getCabinetLayers(cabinetId);
        const layersData = response.data;
        
        console.log(`✅ Загружено слоев: ${layersData.length}`);
        setLayers(layersData);
        setError(null);
      } catch (err) {
        console.error('❌ Ошибка загрузки слоев:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadLayers();
  }, [cabinetId]);

  // Сортировка слоев по z-index
  const sortedLayers = [...layers].sort((a, b) => a.z_index - b.z_index);

  // Рендеринг сетки
  const renderGrid = () => {
    if (!showGrid) return null;
    
    const gridSize = 50 * scale;
    const gridLines = [];
    
    for (let i = 0; i <= width * scale; i += gridSize) {
      gridLines.push(
        <Line
          key={`v-${i}`}
          points={[i, 0, i, height * scale]}
          stroke="#e0e0e0"
          strokeWidth={0.5}
        />
      );
    }
    
    for (let i = 0; i <= height * scale; i += gridSize) {
      gridLines.push(
        <Line
          key={`h-${i}`}
          points={[0, i, width * scale, i]}
          stroke="#e0e0e0"
          strokeWidth={0.5}
        />
      );
    }
    
    return gridLines;
  };

  if (loading && !cabinetSvg) {
    return (
      <Group>
        <Rect
          width={width * scale}
          height={height * scale}
          fill="#f5f5f5"
          stroke="#ccc"
          strokeWidth={1}
        />
        <Text
          x={width * scale / 2 - 50}
          y={height * scale / 2}
          text="Загрузка..."
          fontSize={14}
          fill="#666"
        />
      </Group>
    );
  }

  return (
    <Group>
      {/* Контур шкафа */}
      <Rect
        width={width * scale}
        height={height * scale}
        fill="transparent"
        stroke="#000"
        strokeWidth={2}
      />
      
      {/* Сетка */}
      {renderGrid()}
      
      {/* Базовый SVG шкафа (если есть) */}
      {cabinetSvg && (
        <Html divProps={{ 
          style: { 
            width: width * scale, 
            height: height * scale,
            pointerEvents: 'none',
            position: 'absolute',
            top: 0,
            left: 0
          } 
        }}>
          <div 
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'transparent'
            }}
            dangerouslySetInnerHTML={{ __html: cabinetSvg }}
          />
        </Html>
      )}
      
      {/* Слои */}
      {sortedLayers.map(layer => {
        const layerColor = LAYER_COLORS[layer.layer_type] || LAYER_COLORS.default;
        const isVisible = layer.is_visible !== false;
        
        if (!isVisible) return null;
        
        return (
          <Layer
            key={layer.id}
            layer={layer}
            scale={scale}
            color={layerColor}
            onClick={() => onLayerClick?.(layer)}
            onDragEnd={(pos) => onLayerDrag?.(layer, pos)}
            isLocked={layer.is_locked}
            showBorder={showBorders}
          />
        );
      })}
      
      {/* Если нет ни SVG, ни слоев */}
      {!cabinetSvg && sortedLayers.length === 0 && (
        <Text
          x={width * scale / 2 - 70}
          y={height * scale / 2}
          text={cabinetInfo?.name || 'Шкаф'}
          fontSize={14}
          fill="#999"
        />
      )}
    </Group>
  );
};

// Компонент отдельного слоя
const Layer = ({ layer, scale, color, onClick, onDragEnd, isLocked, showBorder }) => {
  const screenX = (layer.position_x || 0) * scale;
  const screenY = (layer.position_y || 0) * scale;
  const screenWidth = (layer.width || 100) * scale;
  const screenHeight = (layer.height || 100) * scale;

  const handleDragEnd = (e) => {
    if (isLocked) return;
    
    const newX = (e.target.x() - screenX) / scale;
    const newY = (e.target.y() - screenY) / scale;
    
    onDragEnd?.({ x: Math.round(newX), y: Math.round(newY) });
  };

  return (
    <Group
      x={screenX}
      y={screenY}
      draggable={!isLocked}
      onDragEnd={handleDragEnd}
      onClick={onClick}
    >
      {showBorder && (
        <Rect
          width={screenWidth}
          height={screenHeight}
          fill="transparent"
          stroke={color}
          strokeWidth={2}
          dash={layer.layer_type === 'base' ? [] : [5, 5]}
          cornerRadius={4}
        />
      )}
      
      <Rect
        width={screenWidth}
        height={screenHeight}
        fill={`${color}20`}
        stroke="transparent"
      />
      
      <Text
        x={5}
        y={5}
        text={layer.name || layer.layer_type}
        fontSize={10 * scale}
        fill={color}
        listening={false}
      />
      
      {isLocked && (
        <Text
          x={screenWidth - 15}
          y={5}
          text="🔒"
          fontSize={10 * scale}
          fill="#999"
          listening={false}
        />
      )}
    </Group>
  );
};

export default LayeredCabinet;