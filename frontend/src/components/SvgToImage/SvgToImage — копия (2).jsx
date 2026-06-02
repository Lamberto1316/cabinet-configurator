// frontend/src/components/SvgToImage/SvgToImage.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Image } from 'react-konva';

const SvgToImage = ({ 
  svgUrl, 
  width, 
  height,
  realWidthMm = 800,
  realHeightMm = 2000,
  isInternal = true,
  onLoad
}) => {
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const imageRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(false);

    const loadSvgAsImage = async () => {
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

        console.log('📥 Загрузка SVG как изображения:', normalizedUrl);
        console.log('📏 Целевой размер контейнера:', width, 'x', height);
        console.log('📏 Реальный размер в мм:', realWidthMm, 'x', realHeightMm);

        // Загружаем SVG и модифицируем его viewBox для правильного масштабирования
        const response = await fetch(normalizedUrl);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        let svgText = await response.text();
        
        // Модифицируем SVG: устанавливаем viewBox в реальные размеры
        // и убираем встроенные width/height
        let modifiedSvg = svgText
          .replace(/width="[^"]*"/gi, '')
          .replace(/height="[^"]*"/gi, '')
          .replace(/<svg/, `<svg viewBox="0 0 ${realWidthMm} ${realHeightMm}"`);
        
        // Если viewBox уже есть, заменяем его
        modifiedSvg = modifiedSvg.replace(/viewBox="[^"]*"/gi, `viewBox="0 0 ${realWidthMm} ${realHeightMm}"`);
        
        console.log('✅ SVG модифицирован');

        // Создаем Blob из модифицированного SVG
        const blob = new Blob([modifiedSvg], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);

        // Создаем изображение
        const img = new window.Image();
        img.crossOrigin = 'anonymous';
        
        img.onload = () => {
          if (isMounted) {
            console.log('✅ Изображение загружено, оригинальные размеры:', img.width, 'x', img.height);
            
            // Создаем canvas для дополнительного контроля масштабирования (опционально)
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            
            // Создаем новое изображение из canvas
            const scaledImg = new window.Image();
            scaledImg.onload = () => {
              if (isMounted) {
                setImage(scaledImg);
                setLoading(false);
                setError(false);
                if (onLoad) onLoad();
              }
            };
            scaledImg.src = canvas.toDataURL();
          }
          URL.revokeObjectURL(url);
        };

        img.onerror = (err) => {
          console.error('❌ Ошибка загрузки изображения:', err);
          if (isMounted) {
            setError(true);
            setLoading(false);
          }
          URL.revokeObjectURL(url);
        };

        img.src = url;
      } catch (err) {
        console.error('❌ Ошибка:', err);
        if (isMounted) {
          setError(true);
          setLoading(false);
        }
      }
    };

    loadSvgAsImage();

    return () => {
      isMounted = false;
    };
  }, [svgUrl, width, height, realWidthMm, realHeightMm, onLoad]);

  if (loading) {
    return null;
  }

  if (error || !image) {
    return null;
  }

  return (
    <Image
      ref={imageRef}
      image={image}
      width={width}
      height={height}
      listening={false}
    />
  );
};

export default SvgToImage;