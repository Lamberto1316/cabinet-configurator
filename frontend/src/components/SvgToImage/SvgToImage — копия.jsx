// frontend/src/components/SvgToImage/SvgToImage.jsx
import React, { useState, useEffect } from 'react';
import { Image } from 'react-konva';

const SvgToImage = ({ 
  svgUrl, 
  width, 
  height,
  isInternal = true,
  onLoad
}) => {
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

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

        // Загружаем SVG
        const response = await fetch(normalizedUrl);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const svgText = await response.text();
        
        // Создаем Blob из SVG
        const blob = new Blob([svgText], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);

        // Создаем изображение
        const img = new window.Image();
        img.crossOrigin = 'anonymous';
        
        img.onload = () => {
          if (isMounted) {
            console.log('✅ Изображение загружено:', img.width, 'x', img.height);
            setImage(img);
            setLoading(false);
            setError(false);
            if (onLoad) onLoad();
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
  }, [svgUrl, onLoad]);

  // Цвета для рамки
  const borderColor = isInternal ? '#1976d2' : '#9c27b0';

  if (loading) {
    return (
      <Image
        image={null}
        width={width}
        height={height}
        listening={false}
      />
    );
  }

  if (error || !image) {
    return (
      <Image
        image={null}
        width={width}
        height={height}
        listening={false}
      />
    );
  }

  return (
    <Image
      image={image}
      width={width}
      height={height}
      listening={false}
    />
  );
};

export default SvgToImage;