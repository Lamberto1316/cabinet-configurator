// frontend/src/utils/configConverter.js

/**
 * Преобразует данные из формата мастера в формат 2D-визуализатора
 */
export const wizardTo2DConverter = (wizardState, cabinetModel) => {
  const { selectedComponents = {}, selectedCabinetModel } = wizardState;
  
  // Базовый контур шкафа
  const cabinetOutline = {
    type: 'cabinet_outline',
    id: 'cabinet-outline',
    x: 50,
    y: 50,
    width: cabinetModel?.width || 600,
    height: cabinetModel?.height || 1800,
    depth: cabinetModel?.depth || 400,
    color: '#e0e0e0',
    stroke: '#666'
  };

  const layoutItems = [cabinetOutline];

  // Добавляем компоненты каркаса
  
  // 1. Дверь (передняя панель)
  if (selectedComponents.door) {
    layoutItems.push({
      type: 'door',
      id: 'door-1',
      x: 50,
      y: 50,
      width: cabinetOutline.width,
      height: cabinetOutline.height,
      color: '#90caf9',
      stroke: '#1976d2',
      componentId: selectedComponents.door,
      category: 'door'
    });
  }

  // 2. Задняя стенка
  if (selectedComponents.back_wall) {
    layoutItems.push({
      type: 'back_wall',
      id: 'back-wall-1',
      x: 50 + cabinetOutline.depth,
      y: 50,
      width: cabinetOutline.width,
      height: cabinetOutline.height,
      color: '#ffcc80',
      stroke: '#f57c00',
      componentId: selectedComponents.back_wall,
      category: 'back_wall'
    });
  }

  // 3. Боковые стенки
  if (selectedComponents.side_walls) {
    // Левая стенка
    layoutItems.push({
      type: 'side_wall',
      id: 'side-wall-left',
      x: 50,
      y: 50,
      width: 20,
      height: cabinetOutline.height,
      color: '#a5d6a7',
      stroke: '#388e3c',
      componentId: selectedComponents.side_walls,
      category: 'side_wall',
      side: 'left'
    });

    // Правая стенка
    layoutItems.push({
      type: 'side_wall',
      id: 'side-wall-right',
      x: 50 + cabinetOutline.width - 20,
      y: 50,
      width: 20,
      height: cabinetOutline.height,
      color: '#a5d6a7',
      stroke: '#388e3c',
      componentId: selectedComponents.side_walls,
      category: 'side_wall',
      side: 'right'
    });
  }

  // 4. Основание
  if (selectedComponents.base) {
    layoutItems.push({
      type: 'base',
      id: 'base-1',
      x: 50,
      y: 50 + cabinetOutline.height - 100,
      width: cabinetOutline.width,
      height: 100,
      color: '#b39ddb',
      stroke: '#7b1fa2',
      componentId: selectedComponents.base,
      category: 'base'
    });
  }

  // 5. Крыша
  if (selectedComponents.ip_roof) {
    layoutItems.push({
      type: 'roof',
      id: 'roof-1',
      x: 50,
      y: 50,
      width: cabinetOutline.width,
      height: 50,
      color: '#ef9a9a',
      stroke: '#d32f2f',
      componentId: selectedComponents.ip_roof,
      category: 'ip_roof'
    });
  }

  return {
    version: '2.0',
    cabinetId: cabinetModel?.id,
    timestamp: new Date().toISOString(),
    items: layoutItems,
    metadata: {
      totalComponents: layoutItems.length,
      lastUpdated: new Date().toLocaleString(),
      source: 'wizard_converter'
    }
  };
};

/**
 * Обновляет 2D-схему при изменениях в мастере
 */
export const update2DLayoutFromWizard = async (cabinetId, wizardState, cabinetModel) => {
  try {
    const newLayout = wizardTo2DConverter(wizardState, cabinetModel);
    console.log('📐 Новый 2D-лейаут:', newLayout);
    return newLayout;
  } catch (error) {
    console.error('❌ Ошибка преобразования данных:', error);
    return null;
  }
};