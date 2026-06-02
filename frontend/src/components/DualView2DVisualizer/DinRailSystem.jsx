// frontend/src/components/DualView2DVisualizer/DinRailSystem.jsx
import React from 'react';
import { Group, Rect, Text, Line } from 'react-konva';

/**
 * Система DIN-реек для панели.
 * Обеспечивает визуализацию реек, привязку компонентов и их уплотнение.
 */
const DinRailSystem = ({ panel, scale, onSnap, onCompact, components = [] }) => {
  // Константы системы (в мм)
  const DIN_RAIL_WIDTH = 35;
  const MODULE_WIDTH = 18;
  const MODULE_HEIGHT = 90;
  const SNAP_TOLERANCE_PX = 5;
  const MIN_SPACING_MM = 5;

  // Рассчитываем, сколько реек помещается на панели
  const calculateRails = () => {
    const rails = [];
    const maxRails = Math.floor(panel.height / (DIN_RAIL_WIDTH * 2));

    for (let i = 0; i < maxRails; i++) {
      const y = i * (DIN_RAIL_WIDTH * 2) + DIN_RAIL_WIDTH;
      rails.push({
        number: i + 1,
        y: y,
        width: panel.width,
        height: DIN_RAIL_WIDTH
      });
    }
    return rails;
  };

  // Отрисовка DIN-рейки
  const renderDinRail = (rail) => {
    const screenY = rail.y * scale;
    const screenHeight = DIN_RAIL_WIDTH * scale;

    return (
      <Group key={`rail-${panel.id}-${rail.number}`}>
        <Rect
          x={0}
          y={screenY}
          width={panel.width * scale}
          height={screenHeight}
          fill="rgba(255, 243, 224, 0.4)"
          stroke="#FF9800"
          strokeWidth={1}
          dash={[4, 2]}
        />
        <Text
          x={5}
          y={screenY + screenHeight / 2 - 6}
          text={`DIN-рейка ${rail.number}`}
          fontSize={10}
          fill="#E65100"
          fontStyle="bold"
        />
      </Group>
    );
  };

  const rails = calculateRails();

  return (
    <>
      {rails.map(rail => renderDinRail(rail))}
    </>
  );
};

// 📌 Вспомогательные функции для использования вне компонента

// Функция прилипания к DIN-рейке
export const snapToDinRail = (component, panel, targetXmm, targetYmm, scale = 0.1, components = []) => {
  const DIN_RAIL_WIDTH = 35;
  const SNAP_TOLERANCE_PX = 5;
  const toleranceMm = SNAP_TOLERANCE_PX / scale;

  // Рассчитываем рейки
  const maxRails = Math.floor(panel.height / (DIN_RAIL_WIDTH * 2));
  const rails = [];
  
  for (let i = 0; i < maxRails; i++) {
    const y = i * (DIN_RAIL_WIDTH * 2) + DIN_RAIL_WIDTH;
    rails.push({
      number: i + 1,
      y: y,
      width: panel.width,
      height: DIN_RAIL_WIDTH
    });
  }

  // Ищем подходящую рейку
  for (const rail of rails) {
    if (targetYmm >= rail.y - toleranceMm && targetYmm <= rail.y + DIN_RAIL_WIDTH + toleranceMm) {
      
      let snappedX = targetXmm;
      let snappedY = rail.y;

      // Поиск последнего компонента на этой рейке
      const componentsOnRail = components.filter(comp => 
        comp.din_rail_number === rail.number && comp.panelId === panel.id
      );
      
      if (componentsOnRail.length > 0) {
        const lastComp = componentsOnRail.reduce((prev, current) => 
          (prev.x + prev.width_mm) > (current.x + current.width_mm) ? prev : current
        );
        
        const snapPosition = lastComp.x + lastComp.width_mm + (component.din_rail_offset_left || 0);
        if (Math.abs(targetXmm - snapPosition) < toleranceMm) {
          snappedX = snapPosition;
        }
      }

      // Прилипание к левому краю
      if (Math.abs(targetXmm - 0) < toleranceMm) {
        snappedX = component.din_rail_offset_left || 0;
      }

      // Прилипание к правому краю рейки
      const railRightEdge = panel.width - component.width_mm;
      if (Math.abs(targetXmm - railRightEdge) < toleranceMm) {
        snappedX = railRightEdge - (component.din_rail_offset_right || 0);
      }

      return {
        x: snappedX,
        y: snappedY,
        dinRail: rail.number,
        snapped: true
      };
    }
  }
  
  return { snapped: false, x: targetXmm, y: targetYmm };
};

// Функция уплотнения компонентов на рейке
export const compactRail = (panel, railNumber, components, scale = 0.1) => {
  const MIN_SPACING_MM = 5;
  
  const componentsOnRail = components
    .filter(comp => comp.din_rail_number === railNumber && comp.panelId === panel.id)
    .sort((a, b) => a.x - b.x);

  let currentX = 0;
  const compactedComponents = [];

  componentsOnRail.forEach(comp => {
    const newComp = { ...comp, x: currentX };
    compactedComponents.push(newComp);
    
    currentX += comp.width_mm + MIN_SPACING_MM;
    if (comp.din_rail_offset_right) {
      currentX += comp.din_rail_offset_right;
    }
  });

  return compactedComponents;
};

// Экспорт констант
export const DIN_RAIL_CONSTANTS = {
  DIN_RAIL_WIDTH: 35,
  MODULE_WIDTH: 18,
  MODULE_HEIGHT: 90,
  SNAP_TOLERANCE_PX: 5,
  MIN_SPACING_MM: 5
};

export default DinRailSystem;