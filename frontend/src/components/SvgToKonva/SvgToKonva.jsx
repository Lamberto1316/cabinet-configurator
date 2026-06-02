// frontend/src/components/SvgToKonva/SvgToKonva.jsx
import React, { useState, useEffect } from 'react';
import { Group, Path, Rect, Circle } from 'react-konva';

const SvgToKonva = ({ 
  svgUrl, 
  width, 
  height,
  isInternal = true 
}) => {
  const [elements, setElements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const parseSvg = async () => {
      if (!svgUrl) {
        setError(true);
        setLoading(false);
        return;
      }

      try {
        // Нормализуем URL
        let normalizedUrl = svgUrl;
        if (normalizedUrl.includes('/enclosures/enclosures/')) {
          normalizedUrl = normalizedUrl.replace('/enclosures/enclosures/', '/enclosures/');
        }
        
        if (!normalizedUrl.startsWith('/api') && !normalizedUrl.startsWith('http')) {
          normalizedUrl = `/api${normalizedUrl.startsWith('/') ? '' : '/'}${normalizedUrl}`;
        }

        console.log('📥 Загрузка SVG для парсинга:', normalizedUrl);

        const response = await fetch(normalizedUrl);
        const svgText = await response.text();
        
        if (!isMounted) return;

        // Парсим элементы SVG
        const parsedElements = [];
        
        // Ищем path элементы
        const pathRegex = /<path\s+([^>]*d=["']([^"']*)["'][^>]*)>/g;
        let pathMatch;
        while ((pathMatch = pathRegex.exec(svgText)) !== null) {
          const attrs = pathMatch[1];
          
          const dMatch = attrs.match(/d=["']([^"']*)["']/);
          const fillMatch = attrs.match(/fill=["']([^"']*)["']/);
          const strokeMatch = attrs.match(/stroke=["']([^"']*)["']/);
          const strokeWidthMatch = attrs.match(/stroke-width=["']([^"']*)["']/);
          
          if (dMatch) {
            parsedElements.push({
              type: 'path',
              d: dMatch[1],
              fill: fillMatch ? fillMatch[1] : 'none',
              stroke: strokeMatch ? strokeMatch[1] : 'none',
              strokeWidth: strokeWidthMatch ? parseFloat(strokeWidthMatch[1]) : 0
            });
          }
        }

        // Ищем circle элементы
        const circleRegex = /<circle\s+([^>]*)>/g;
        let circleMatch;
        while ((circleMatch = circleRegex.exec(svgText)) !== null) {
          const attrs = circleMatch[1];
          
          const cxMatch = attrs.match(/cx=["']([^"']*)["']/);
          const cyMatch = attrs.match(/cy=["']([^"']*)["']/);
          const rMatch = attrs.match(/r=["']([^"']*)["']/);
          const fillMatch = attrs.match(/fill=["']([^"']*)["']/);
          
          if (cxMatch && cyMatch && rMatch) {
            parsedElements.push({
              type: 'circle',
              cx: parseFloat(cxMatch[1]),
              cy: parseFloat(cyMatch[1]),
              r: parseFloat(rMatch[1]),
              fill: fillMatch ? fillMatch[1] : 'none'
            });
          }
        }

        // Ищем rect элементы
        const rectRegex = /<rect\s+([^>]*)>/g;
        let rectMatch;
        while ((rectMatch = rectRegex.exec(svgText)) !== null) {
          const attrs = rectMatch[1];
          
          const xMatch = attrs.match(/x=["']([^"']*)["']/);
          const yMatch = attrs.match(/y=["']([^"']*)["']/);
          const widthMatch = attrs.match(/width=["']([^"']*)["']/);
          const heightMatch = attrs.match(/height=["']([^"']*)["']/);
          const fillMatch = attrs.match(/fill=["']([^"']*)["']/);
          
          if (widthMatch && heightMatch) {
            parsedElements.push({
              type: 'rect',
              x: xMatch ? parseFloat(xMatch[1]) : 0,
              y: yMatch ? parseFloat(yMatch[1]) : 0,
              width: parseFloat(widthMatch[1]),
              height: parseFloat(heightMatch[1]),
              fill: fillMatch ? fillMatch[1] : 'none'
            });
          }
        }

        console.log(`✅ Найдено элементов: ${parsedElements.length}`);
        
        if (parsedElements.length === 0) {
          // Если не нашли элементы, создаем заглушку
          parsedElements.push({
            type: 'rect',
            x: 0,
            y: 0,
            width: 800,
            height: 2000,
            fill: isInternal ? '#e3f2fd' : '#f3e5f5'
          });
        }

        setElements(parsedElements);
        setLoading(false);
        setError(false);
        
      } catch (err) {
        console.error('❌ Ошибка парсинга SVG:', err);
        if (isMounted) {
          setError(true);
          setLoading(false);
        }
      }
    };

    parseSvg();

    return () => {
      isMounted = false;
    };
  }, [svgUrl, isInternal]);

  // Цвета для рамки
  const borderColor = isInternal ? '#1976d2' : '#9c27b0';

  if (loading) {
    return null;
  }

  if (error || elements.length === 0) {
    return (
      <Group>
        <Rect
          width={width}
          height={height}
          fill={isInternal ? '#e3f2fd' : '#f3e5f5'}
          stroke={borderColor}
          strokeWidth={2}
          cornerRadius={8}
          dash={[5, 5]}
        />
      </Group>
    );
  }

  // Масштабируем элементы под размер контейнера
  const scaleX = width / 800; // Предполагаем исходную ширину 800
  const scaleY = height / 2000; // Предполагаем исходную высоту 2000

  return (
    <Group>
      {/* Внешняя рамка */}
      <Rect
        width={width}
        height={height}
        fill="transparent"
        stroke={borderColor}
        strokeWidth={2}
        cornerRadius={8}
        dash={[5, 5]}
      />
      
      {/* Элементы SVG */}
      {elements.map((el, index) => {
        if (el.type === 'path') {
          return (
            <Path
              key={index}
              data={el.d}
              fill={el.fill}
              stroke={el.stroke}
              strokeWidth={el.strokeWidth}
              scaleX={scaleX}
              scaleY={scaleY}
              listening={false}
            />
          );
        } else if (el.type === 'circle') {
          return (
            <Circle
              key={index}
              x={el.cx * scaleX}
              y={el.cy * scaleY}
              radius={el.r * Math.min(scaleX, scaleY)}
              fill={el.fill}
              listening={false}
            />
          );
        } else if (el.type === 'rect') {
          return (
            <Rect
              key={index}
              x={el.x * scaleX}
              y={el.y * scaleY}
              width={el.width * scaleX}
              height={el.height * scaleY}
              fill={el.fill}
              listening={false}
            />
          );
        }
        return null;
      })}
    </Group>
  );
};

export default SvgToKonva;