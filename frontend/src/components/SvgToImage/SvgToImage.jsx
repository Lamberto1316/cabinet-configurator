// frontend/src/components/SvgToImage/SvgToImage.jsx
import React, { useState, useEffect } from 'react';
import { Group, Rect, Image } from 'react-konva';

const SvgToImage = ({ svgUrl, width, height, isInternal = true }) => {
  const [image, setImage] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadSvgAsImage = async () => {
      if (!svgUrl) {
        setError(true);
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

        console.log('📥 Загрузка SVG:', normalizedUrl);

        const response = await fetch(normalizedUrl);
        const svgText = await response.text();
        
        // Просто создаем Blob из оригинального SVG
        const blob = new Blob([svgText], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        
        const img = new window.Image();
        
        img.onload = () => {
          if (isMounted) {
            console.log('✅ Изображение загружено:', img.width, 'x', img.height);
            setImage(img);
          }
          URL.revokeObjectURL(url);
        };
        
        img.onerror = (err) => {
          console.error('❌ Ошибка загрузки изображения:', err);
          if (isMounted) {
            setError(true);
          }
          URL.revokeObjectURL(url);
        };
        
        img.src = url;
      } catch (err) {
        console.error('❌ Ошибка загрузки SVG:', err);
        if (isMounted) {
          setError(true);
        }
      }
    };

    loadSvgAsImage();

    return () => {
      isMounted = false;
    };
  }, [svgUrl]);

  // Цвета
  const bgColor = isInternal ? '#e3f2fd' : '#f3e5f5';
  const borderColor = isInternal ? '#1976d2' : '#9c27b0';

  if (error || !image) {
    return (
      <Group>
        <Rect
          width={width}
          height={height}
          fill={bgColor}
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
        width={width}
        height={height}
        fill="#ffffff"
        stroke={borderColor}
        strokeWidth={2}
        cornerRadius={8}
        dash={[5, 5]}
      />
      <Image
        image={image}
        width={width}
        height={height}
        x={0}
        y={0}
      />
    </Group>
  );
};

export default SvgToImage;