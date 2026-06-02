// frontend/src/components/CabinetWorkspace/ComponentLayer.jsx
import React, { useState, useEffect } from 'react';
import cabinetApi from '../../api/cabinetApi';

const ComponentLayer = ({ 
  installedComponents, 
  scale = 1,
  selectedComponentId,
  onComponentSelect,
  onComponentRemove 
}) => {
  const [componentSVGs, setComponentSVGs] = useState({});

  // Загрузка SVG для каждого компонента
  useEffect(() => {
    const loadComponentSVGs = async () => {
      const svgMap = {};
      
      for (const item of installedComponents) {
        const component = item.component;
        if (component.svg_url && !svgMap[component.id]) {
          try {
            const response = await cabinetApi.getSvgFile(component.svg_url);
            svgMap[component.id] = response.data;
          } catch (error) {
            console.error(`Ошибка загрузки SVG для ${component.name}:`, error);
            svgMap[component.id] = createFallbackComponentSVG(component);
          }
        } else if (!svgMap[component.id]) {
          svgMap[component.id] = createFallbackComponentSVG(component);
        }
      }
      
      setComponentSVGs(svgMap);
    };
    
    if (installedComponents.length > 0) {
      loadComponentSVGs();
    }
  }, [installedComponents]);

  // Создание fallback SVG для компонента
  const createFallbackComponentSVG = (component) => {
    const width = component.width_mm || 50;
    const height = component.height_mm || 50;
    
    return `
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="${width}" height="${height}" fill="#4a90e2" stroke="#2c3e50" stroke-width="1" rx="3"/>
        <text x="${width/2}" y="${height/2}" text-anchor="middle" fill="white" font-size="10" font-family="Arial">
          ${component.name.substring(0, 15)}
        </text>
        <rect x="0" y="0" width="${width}" height="${height}" fill="transparent" stroke="#ff9800" stroke-width="2" stroke-dasharray="3,3" opacity="0"/>
      </svg>
    `;
  };

  // Обработчик клика по компоненту
  const handleComponentClick = (componentId, e) => {
    e.stopPropagation();
    onComponentSelect?.(componentId);
  };

  if (installedComponents.length === 0) {
    return null;
  }

  return (
    <div className="component-layer">
      {installedComponents.map(item => {
        const component = item.component;
        const position = item.position;
        const width = (component.width_mm || 50) * scale;
        const height = (component.height_mm || 50) * scale;
        const x = position.x * scale;
        const y = position.y * scale;
        const isSelected = selectedComponentId === item.id;

        return (
          <div
            key={item.id}
            className={`component-instance ${isSelected ? 'selected' : ''}`}
            style={{
              position: 'absolute',
              left: `${x}px`,
              top: `${y}px`,
              width: `${width}px`,
              height: `${height}px`,
              cursor: 'pointer',
              zIndex: isSelected ? 100 : 10,
            }}
            onClick={(e) => handleComponentClick(item.id, e)}
            title={`${component.name}\n${position.x}, ${position.y} мм`}
          >
            {/* SVG компонента */}
            {componentSVGs[component.id] && (
              <div
                dangerouslySetInnerHTML={{ 
                  __html: componentSVGs[component.id] 
                }}
                style={{
                  width: '100%',
                  height: '100%',
                  transform: `scale(${scale})`,
                  transformOrigin: '0 0',
                }}
              />
            )}
            
            {/* Выделение выбранного компонента */}
            {isSelected && (
              <div className="selection-overlay">
                <div className="selection-border"></div>
                <div className="selection-handles">
                  <div className="handle top-left"></div>
                  <div className="handle top-right"></div>
                  <div className="handle bottom-left"></div>
                  <div className="handle bottom-right"></div>
                </div>
              </div>
            )}
            
            {/* Кнопка удаления */}
            <button
              className="component-remove-btn"
              onClick={(e) => {
                e.stopPropagation();
                onComponentRemove?.(item.id);
              }}
              title="Удалить компонент"
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default ComponentLayer;