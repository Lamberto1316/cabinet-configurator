import React, { useState, useEffect } from 'react';
import { Image as KonvaImage } from 'react-konva';

const CabinetSVGViewer = ({ svgUrl, width, height, isInternal, isDragging }) => {
  const [svgImage, setSvgImage] = useState(null);

  useEffect(() => {
    const loadSvg = async () => {
      try {
        if (!svgUrl) {
          // Если нет SVG, создаем простой прямоугольник
          createFallbackSvg();
          return;
        }

        // Пробуем загрузить SVG
        const response = await fetch(svgUrl);
        if (!response.ok) {
          throw new Error(`Ошибка загрузки SVG: ${response.status}`);
        }

        const svgText = await response.text();
        
        // Создаем временный canvas для рендеринга SVG
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        
        // Создаем изображение из SVG
        const img = new window.Image();
        const svgBlob = new Blob([svgText], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(svgBlob);
        
        img.onload = () => {
          ctx.drawImage(img, 0, 0, width, height);
          
          const konvaImage = new window.Image();
          konvaImage.src = canvas.toDataURL();
          konvaImage.onload = () => {
            setSvgImage(konvaImage);
            URL.revokeObjectURL(url);
          };
        };
        
        img.onerror = () => {
          console.error('Ошибка загрузки SVG изображения');
          createFallbackSvg();
          URL.revokeObjectURL(url);
        };
        
        img.src = url;
        
      } catch (error) {
        console.error('Ошибка обработки SVG:', error);
        createFallbackSvg();
      }
    };

    const createFallbackSvg = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      
      // Цвета в зависимости от типа
      const fillColor = isInternal ? '#e3f2fd' : '#f3e5f5';
      const strokeColor = isInternal ? '#1976d2' : '#9c27b0';
      
      // Рисуем прямоугольник
      ctx.fillStyle = fillColor;
      ctx.fillRect(0, 0, width, height);
      
      // Рамка
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, width - 4, height - 4);
      
      // Текст
      ctx.fillStyle = strokeColor;
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isInternal ? 'ВНУТРЕННИЙ' : 'ДВЕРЬ', width / 2, height / 2);
      
      // Центральная точка
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.strokeStyle = strokeColor;
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      
      // Центральная линия
      ctx.strokeStyle = strokeColor;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(width / 2, 0);
      ctx.lineTo(width / 2, height);
      ctx.stroke();
      
      const konvaImage = new window.Image();
      konvaImage.src = canvas.toDataURL();
      konvaImage.onload = () => {
        setSvgImage(konvaImage);
      };
    };

    loadSvg();

    // Очистка
    return () => {
      if (svgImage && svgImage.src) {
        URL.revokeObjectURL(svgImage.src);
      }
    };
  }, [svgUrl, width, height, isInternal]);

  if (!svgImage) {
    return null;
  }

  return (
    <KonvaImage
      image={svgImage}
      width={width}
      height={height}
      opacity={isDragging ? 0.8 : 1}
    />
  );
};

export default CabinetSVGViewer;