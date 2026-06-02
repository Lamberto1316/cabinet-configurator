// frontend/src/components/CabinetWorkspace/EnclosureSVGViewer.jsx
import React, { useState, useEffect, useRef } from 'react';
import cabinetApi from '../../api/cabinetApi';

const EnclosureSVGViewer = ({ 
  enclosure, 
  scale = 1,
  showGrid = true,
  gridSize = 10,
  onComponentDrop,
  onPositionClick 
}) => {
  const [svgContent, setSvgContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewBox, setViewBox] = useState('0 0 800 2000');
  const svgRef = useRef(null);
  
  // Загрузка SVG шкафа
  useEffect(() => {
    const loadEnclosureSVG = async () => {
      if (!enclosure?.svg_url) {
        // Если нет SVG, создаем базовое представление
        createFallbackSVG();
        return;
      }
      
      setLoading(true);
      try {
        const response = await cabinetApi.getSvgFile(enclosure.svg_url);
        setSvgContent(response.data);
        
        // Парсим SVG для получения размеров
        const parser = new DOMParser();
        const svgDoc = parser.parseFromString(response.data, 'image/svg+xml');
        const svgElement = svgDoc.documentElement;
        
        const width = svgElement.getAttribute('width') || enclosure.width_mm || 800;
        const height = svgElement.getAttribute('height') || enclosure.height_mm || 2000;
        
        setViewBox(`0 0 ${width} ${height}`);
        setError(null);
      } catch (err) {
        console.error('Ошибка загрузки SVG шкафа:', err);
        setError('Не удалось загрузить SVG шкафа');
        createFallbackSVG();
      } finally {
        setLoading(false);
      }
    };
    
    loadEnclosureSVG();
  }, [enclosure]);
  
  // Создание fallback SVG
  const createFallbackSVG = () => {
    const width = enclosure?.width_mm || 800;
    const height = enclosure?.height_mm || 2000;
    
    const fallbackSVG = `
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
        <!-- Фон шкафа -->
        <rect x="0" y="0" width="${width}" height="${height}" fill="#f5f5f5" stroke="#ccc" stroke-width="2"/>
        
        <!-- Контур шкафа -->
        <rect x="20" y="20" width="${width - 40}" height="${height - 40}" fill="white" stroke="#999" stroke-width="1"/>
        
        <!-- Монтажные отверстия -->
        <g stroke="#666" stroke-width="0.5" fill="none">
          ${Array.from({length: Math.floor((height - 100) / 50)}).map((_, i) => `
            <circle cx="40" cy="${100 + i * 50}" r="2"/>
            <circle cx="${width - 40}" cy="${100 + i * 50}" r="2"/>
          `).join('')}
        </g>
        
        <!-- Текстовые метки -->
        <text x="${width/2}" y="50" text-anchor="middle" font-family="Arial" font-size="24" fill="#333">
          ${enclosure?.name || 'Шкаф'}
        </text>
        <text x="${width/2}" y="${height - 30}" text-anchor="middle" font-family="Arial" font-size="14" fill="#666">
          ${width} × ${height} мм
        </text>
        
        <!-- Маркеры для DIN-реек -->
        <g stroke="#4CAF50" stroke-width="1" stroke-dasharray="5,5">
          <line x1="50" y1="200" x2="${width - 50}" y2="200"/>
          <line x1="50" y1="400" x2="${width - 50}" y2="400"/>
          <line x1="50" y1="600" x2="${width - 50}" y2="600"/>
        </g>
      </svg>
    `;
    
    setSvgContent(fallbackSVG);
    setViewBox(`0 0 ${width} ${height}`);
  };
  
  // Обработчик клика по SVG для определения позиции
  const handleSvgClick = (e) => {
    if (!svgRef.current) return;
    
    const svgElement = svgRef.current;
    const point = svgElement.createSVGPoint();
    point.x = e.clientX;
    point.y = e.clientY;
    
    const svgPoint = point.matrixTransform(svgElement.getScreenCTM().inverse());
    
    // Позиция в мм (масштабирование)
    const position = {
      x: Math.round(svgPoint.x / scale),
      y: Math.round(svgPoint.y / scale)
    };
    
    if (onPositionClick) {
      onPositionClick(position);
    }
  };
  
  // Рендеринг сетки
  const renderGrid = () => {
    if (!showGrid) return null;
    
    const width = enclosure?.width_mm || 800;
    const height = enclosure?.height_mm || 2000;
    const gridLines = [];
    
    // Вертикальные линии
    for (let x = 0; x <= width; x += gridSize) {
      gridLines.push(
        <line
          key={`v-${x}`}
          x1={x}
          y1={0}
          x2={x}
          y2={height}
          stroke="#e0e0e0"
          strokeWidth="0.5"
          opacity="0.5"
        />
      );
    }
    
    // Горизонтальные линии
    for (let y = 0; y <= height; y += gridSize) {
      gridLines.push(
        <line
          key={`h-${y}`}
          x1={0}
          y1={y}
          x2={width}
          y2={y}
          stroke="#e0e0e0"
          strokeWidth="0.5"
          opacity="0.5"
        />
      );
    }
    
    return gridLines;
  };
  
  if (loading) {
    return (
      <div className="svg-viewer-loading">
        <div className="spinner"></div>
        <p>Загрузка шкафа...</p>
      </div>
    );
  }
  
  return (
    <div className="enclosure-svg-viewer">
      <div className="svg-container">
        <svg
          ref={svgRef}
          width={enclosure?.width_mm ? enclosure.width_mm * scale : 800 * scale}
          height={enclosure?.height_mm ? enclosure.height_mm * scale : 2000 * scale}
          viewBox={viewBox}
          onClick={handleSvgClick}
          style={{ cursor: 'crosshair' }}
        >
          {/* Сетка */}
          {showGrid && renderGrid()}
          
          {/* SVG контент шкафа */}
          {svgContent && (
            <g dangerouslySetInnerHTML={{ __html: svgContent }} />
          )}
          
          {/* Область для установленных компонентов */}
          <g id="installed-components-layer"></g>
        </svg>
      </div>
      
      {/* Информационная панель */}
      <div className="enclosure-info">
        <h4>{enclosure?.name || 'Шкаф'}</h4>
        <div className="enclosure-details">
          <span>Размер: {enclosure?.width_mm || 800} × {enclosure?.height_mm || 2000} мм</span>
          <span>Масштаб: {scale}x</span>
          <span>Сетка: {showGrid ? 'ВКЛ' : 'ВЫКЛ'}</span>
        </div>
      </div>
    </div>
  );
};

export default EnclosureSVGViewer;