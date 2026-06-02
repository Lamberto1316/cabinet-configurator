// frontend/src/components/ScaledSVGViewer/ScaledSVGViewer.jsx
import React, { useState, useEffect } from 'react';
import { Group, Rect } from 'react-konva';
import { Html } from 'react-konva-utils';
import cabinetApi from '../../api/cabinetApi'; // Импортируем API

const ScaledSVGViewer = ({ 
  svgUrl, 
  containerWidth, 
  containerHeight,
  isInternal = true
}) => {
  const [svgContent, setSvgContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [usingFallback, setUsingFallback] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadSvg = async () => {
      if (!svgUrl) {
        setError(true);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(false);
        
        console.log(`📥 Загрузка SVG через cabinetApi:`, svgUrl);
        
        // Используем новый метод из cabinetApi
        const result = await cabinetApi.loadSvgWithFallback(svgUrl, !isInternal);
        
        if (isMounted) {
          setSvgContent(result.content);
          setUsingFallback(result.usedFallback);
          setLoading(false);
          setError(false);
        }
        
      } catch (error) {
        console.error(`❌ Ошибка загрузки SVG:`, error);
        if (isMounted) {
          setError(true);
          setLoading(false);
        }
      }
    };

    loadSvg();

    return () => {
      isMounted = false;
    };
  }, [svgUrl, isInternal]);

  const borderColor = isInternal ? '#1976d2' : '#9c27b0';

  if (loading) {
    return (
      <Group>
        <Rect
          width={containerWidth}
          height={containerHeight}
          fill="transparent"
          stroke={borderColor}
          strokeWidth={2}
          cornerRadius={8}
          dash={[5, 5]}
        />
        <Html divProps={{ 
          style: { 
            width: containerWidth, 
            height: containerHeight,
            pointerEvents: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          } 
        }}>
          <div style={{
            width: '30px',
            height: '30px',
            border: '2px solid #f3f3f3',
            borderTop: `2px solid ${borderColor}`,
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }} />
        </Html>
      </Group>
    );
  }

  if (error || !svgContent) {
    return (
      <Group>
        <Rect
          width={containerWidth}
          height={containerHeight}
          fill="transparent"
          stroke={borderColor}
          strokeWidth={2}
          cornerRadius={8}
          dash={[5, 5]}
        />
      </Group>
    );
  }

  return (
    <Group>
      <Rect
        width={containerWidth}
        height={containerHeight}
        fill="transparent"
        stroke={borderColor}
        strokeWidth={2}
        cornerRadius={8}
        dash={[5, 5]}
      />
      
      <Html divProps={{ 
        style: { 
          width: containerWidth, 
          height: containerHeight,
          pointerEvents: 'none',
          backgroundColor: 'transparent',
          overflow: 'hidden'
        } 
      }}>
        <div 
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
          dangerouslySetInnerHTML={{ __html: svgContent }}
        />
      </Html>
      
      {usingFallback && (
        <Html divProps={{ 
          style: { 
            width: containerWidth, 
            height: containerHeight,
            pointerEvents: 'none',
            position: 'absolute',
            top: 0,
            left: 0
          } 
        }}>
          <div style={{
            position: 'absolute',
            bottom: '5px',
            right: '5px',
            fontSize: '10px',
            color: '#999',
            backgroundColor: 'rgba(255,255,255,0.7)',
            padding: '2px 4px',
            borderRadius: '2px'
          }}>
            (обычный)
          </div>
        </Html>
      )}
    </Group>
  );
};

export default ScaledSVGViewer;