import React, { useState, useEffect } from 'react';
import { Image as KonvaImage } from 'react-konva';
import cabinetApi from '../../api/cabinetApi';

const CabinetSVGViewer = ({ svgUrl, width, height, isInternal, isDragging }) => {
  const [svgImage, setSvgImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadSvg = async () => {
      try {
        setLoading(true);
        setError(null);
        
        if (!svgUrl) {
          createFallbackSvg();
          return;
        }

        console.log('🔄 Загрузка SVG:', svgUrl);
        
        // Проверяем, является ли URL полным
        let fullSvgUrl = svgUrl;
        if (!svgUrl.startsWith('http')) {
          // Добавляем базовый URL
          fullSvgUrl = `http://localhost:8000${svgUrl}`;
        }
        
        console.log('📥 Полный URL:', fullSvgUrl);

        // Используем API для загрузки SVG
        try {
          const response = await cabinetApi.getSvgFile(svgUrl);
          console.log('✅ SVG загружен, размер:', response.data?.length);
          
          if (response.data) {
            renderSvgString(response.data);
          } else {
            throw new Error('Пустой ответ от сервера');
          }
        } catch (apiError) {
          console.warn('⚠️ API не смог загрузить, пробуем напрямую:', apiError.message);
          
          // Пробуем напрямую через fetch
          const response = await fetch(fullSvgUrl);
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
          }
          
          const svgText = await response.text();
          renderSvgString(svgText);
        }
        
      } catch (error) {
        console.error('❌ Ошибка загрузки SVG:', error.message);
        setError(error.message);
        createFallbackSvg();
      } finally {
        setLoading(false);
      }
    };

    const renderSvgString = (svgText) => {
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
        // Очищаем canvas
        ctx.clearRect(0, 0, width, height);
        
        // Рисуем SVG
        ctx.drawImage(img, 0, 0, width, height);
        
        const konvaImage = new window.Image();
        konvaImage.src = canvas.toDataURL();
        konvaImage.onload = () => {
          setSvgImage(konvaImage);
          URL.revokeObjectURL(url);
          console.log('🎨 SVG отрисован');
        };
      };
      
      img.onerror = (e) => {
        console.error('❌ Ошибка загрузки изображения SVG:', e);
        URL.revokeObjectURL(url);
        createFallbackSvg();
      };
      
      img.src = url;
    };

    const createFallbackSvg = () => {
      console.log('🔄 Создание fallback SVG');
      
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      
      // Цвета в зависимости от типа
      const fillColor = isInternal ? '#e3f2fd' : '#f3e5f5';
      const strokeColor = isInternal ? '#1976d2' : '#9c27b0';
      
      // Градиентный фон
      const gradient = ctx.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, fillColor);
      gradient.addColorStop(1, isInternal ? '#bbdefb' : '#e1bee7');
      
      // Рисуем прямоугольник с закругленными углами
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.roundRect(0, 0, width, height, 10);
      ctx.fill();
      
      // Рамка
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2;
      ctx.stroke();
      
      // Надпись
      ctx.fillStyle = strokeColor;
      ctx.font = 'bold 16px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isInternal ? 'ЩО-70' : 'ДВЕРЬ', width / 2, height / 2);
      
      // Размеры
      ctx.font = '12px Arial';
      ctx.fillText(`${width}×${height} мм`, width / 2, height / 2 + 30);
      
      // Центральная точка
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.strokeStyle = strokeColor;
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      
      const konvaImage = new window.Image();
      konvaImage.src = canvas.toDataURL();
      konvaImage.onload = () => {
        setSvgImage(konvaImage);
      };
    };

    loadSvg();

    return () => {
      if (svgImage && svgImage.src && svgImage.src.startsWith('blob:')) {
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