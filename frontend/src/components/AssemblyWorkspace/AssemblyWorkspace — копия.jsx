import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { Stage, Layer, Rect, Text, Group, Line, Circle, Image as KonvaImage } from 'react-konva';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { 
  Box, 
  Paper, 
  Typography, 
  Button,
  IconButton,
  Tooltip,
  Chip,
  CircularProgress,
  Alert,
  Switch,
  FormControlLabel,
  Divider,
  Snackbar,
  Slide,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText
} from '@mui/material';
import { 
  ZoomIn, 
  ZoomOut, 
  GridOn,
  GridOff,
  Compress,
  Link,
  LinkOff,
  Download,
  Save,
  Undo,
  Redo,
  Info,
  Delete,
  Add,
  Remove,
  ContentCopy,
  SwapHoriz,
  Settings
} from '@mui/icons-material';
import cabinetApi from '../../api/cabinetApi';
import layersApi from '../../api/layersApi';
import EnhancedComponentPalette from '../EnhancedComponentPalette/EnhancedComponentPalette';
import ScaledSVGViewer from '../ScaledSVGViewer/ScaledSVGViewer';
import DeleteConfirmationModal from '../DeleteConfirmationModal/DeleteConfirmationModal';
import SvgToImage from '../SvgToImage/SvgToImage';
import SvgToKonva from '../SvgToKonva/SvgToKonva';
import CabinetContextMenu from '../CabinetContextMenu/CabinetContextMenu';
import LayeredCabinet from '../LayeredCabinet/LayeredCabinet';

// Константы
const CABINET_WIDTH = 600;
const CABINET_HEIGHT = 1800;
const DOOR_OFFSET = CABINET_HEIGHT + 200;

// Функция для поиска ближайшего центра панели
const findNearestPanelCenter = (draggingPanel, otherPanels, threshold = CABINET_WIDTH / 2) => {
  let nearestPanel = null;
  let minDistance = Infinity;
  let insertIndex = -1;
  
  const draggingCenterX = draggingPanel.x + CABINET_WIDTH / 2;
  
  otherPanels.forEach((panel, index) => {
    if (panel.id === draggingPanel.id) return;
    
    const panelCenterX = panel.x + CABINET_WIDTH / 2;
    const distance = Math.abs(draggingCenterX - panelCenterX);
    
    if (distance < minDistance && distance < threshold) {
      minDistance = distance;
      nearestPanel = panel;
      insertIndex = index;
    }
  });
  
  return { nearestPanel, insertIndex, distance: minDistance };
};

// Функция для реорганизации панелей после перемещения
const reorganizePanels = (panels, movedPanelId, newPosition) => {
  if (panels.length <= 1) return panels;
  
  const otherPanels = panels.filter(p => p.id !== movedPanelId);
  
  const { nearestPanel, insertIndex } = findNearestPanelCenter(
    { ...panels.find(p => p.id === movedPanelId), x: newPosition.x, y: newPosition.y },
    otherPanels
  );
  
  if (!nearestPanel) {
    return panels;
  }
  
  const sortedPanels = [...otherPanels].sort((a, b) => a.x - b.x);
  let finalPanels = [];
  
  if (insertIndex === 0) {
    finalPanels = [
      { ...panels.find(p => p.id === movedPanelId), x: 0, y: newPosition.y },
      ...sortedPanels.map((p, idx) => ({ ...p, x: (idx + 1) * CABINET_WIDTH, y: p.y }))
    ];
  } else if (insertIndex === sortedPanels.length - 1) {
    finalPanels = [
      ...sortedPanels.map((p, idx) => ({ ...p, x: idx * CABINET_WIDTH, y: p.y })),
      { ...panels.find(p => p.id === movedPanelId), x: sortedPanels.length * CABINET_WIDTH, y: newPosition.y }
    ];
  } else {
    const beforePanels = sortedPanels.slice(0, insertIndex);
    const afterPanels = sortedPanels.slice(insertIndex);
    
    finalPanels = [
      ...beforePanels.map((p, idx) => ({ ...p, x: idx * CABINET_WIDTH, y: p.y })),
      { ...panels.find(p => p.id === movedPanelId), x: beforePanels.length * CABINET_WIDTH, y: newPosition.y },
      ...afterPanels.map((p, idx) => ({ 
        ...p, 
        x: (beforePanels.length + 1 + idx) * CABINET_WIDTH, 
        y: p.y 
      }))
    ];
  }
  
  return finalPanels.map((panel, index) => ({
    ...panel,
    x: index * CABINET_WIDTH,
    y: 0
  }));
};

// Функция для компактного расположения панелей
const compactPanels = (panels) => {
  if (panels.length === 0) return panels;
  
  const sorted = [...panels].sort((a, b) => a.x - b.x);
  
  return sorted.map((panel, index) => ({
    ...panel,
    x: index * CABINET_WIDTH,
    y: 0
  }));
};

// Функция для получения SVG пути
const getSvgPathForCabinet = (cabinet, isDoor = false) => {
  // Получаем имя из данных
  let name = cabinet.name || cabinet.data?.name || 'ЩО-70';
  
  // Убираем возможные суффиксы
  name = name.replace(' (дверь)', '').trim();
  
  // Формируем имя файла
  const fileName = isDoor ? `${name}-дверь.svg` : `${name}.svg`;
  const encodedFileName = encodeURIComponent(fileName);
  
  console.log(`📁 Генерация пути для ${isDoor ? 'двери' : 'внутренней'}:`, {
    name,
    fileName,
    path: `/api/dwg-templates/enclosures/${encodedFileName}`
  });
  
  return `/api/dwg-templates/enclosures/${encodedFileName}`;
};

// ОБНОВЛЕННЫЙ КОМПОНЕНТ CabinetRenderer
const CabinetRenderer = ({ 
  cabinet, 
  scale, 
  isInternal,
  isDragging,
  onDragStart,
  onDragMove,
  onDragEnd,
  onClick,
  onContextMenu,
  isLinked,
  boundaries
}) => {
  // ВАЖНО: используем cabinet.width, а не константу!
  const realWidth = cabinet.width || cabinet.width_mm || 800;
  const realHeight = cabinet.height || cabinet.height_mm || 2000;
  
  // Масштабируем к экранным пикселям
  const screenWidth = realWidth * scale;
  const screenHeight = realHeight * scale;
  
  // Для дверных панелей добавляем смещение по Y
  const yOffset = isInternal ? 0 : DOOR_OFFSET * scale;
  const screenX = 50 + (cabinet.x || 0) * scale;
  const screenY = 50 + ((cabinet.y || 0) * scale) + yOffset;

  // Логируем для отладки
  console.log(`📏 Рендер ${isInternal ? 'внутр' : 'дверь'}:`, {
    name: cabinet.name,
    realWidth,
    realHeight,
    screenWidth,
    screenHeight,
    x: cabinet.x,
    y: cabinet.y,
    scale
  });

  const handleDragStart = (e) => {
    e.cancelBubble = true;
    onDragStart(cabinet, e, isInternal);
  };

  const handleDragMove = (e) => {
    e.cancelBubble = true;
    onDragMove(cabinet, e, isInternal);
  };

  const handleDragEnd = (e) => {
    e.cancelBubble = true;
    onDragEnd(cabinet, e, isInternal);
  };

  const handleClick = (e) => {
    e.cancelBubble = true;
    onClick(cabinet, isInternal);
  };

  const handleContextMenu = (e) => {
    e.cancelBubble = true;
    e.evt.preventDefault();
    
    const stage = e.target.getStage();
    const stagePos = stage.getAbsolutePosition();
    const mousePos = stage.getPointerPosition();
    
    if (onContextMenu && mousePos) {
      onContextMenu(cabinet, isInternal, {
        x: stagePos.x + mousePos.x,
        y: stagePos.y + mousePos.y
      });
    }
  };

  return (
    <Group
      x={screenX}
      y={screenY}
      draggable={true}
      dragBoundFunc={(pos) => {
        const minX = 50;
        const minY = 50 + (isInternal ? 0 : DOOR_OFFSET) * scale;
        const maxX = 50 + (boundaries.maxX - realWidth) * scale;
        const maxY = 50 + (boundaries.maxY - realHeight + (isInternal ? 0 : DOOR_OFFSET)) * scale;

        return {
          x: Math.max(minX, Math.min(maxX, pos.x)),
          y: Math.max(minY, Math.min(maxY, pos.y))
        };
      }}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragEnd={handleDragEnd}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
    >
      {/* Используем ScaledSVGViewer */}
      <ScaledSVGViewer
        svgUrl={cabinet.svg_file}
        containerWidth={screenWidth}
        containerHeight={screenHeight}
        isInternal={isInternal}
      />
      
      {/* Заголовок панели */}
      <Text
        x={screenWidth / 2 - 50}
        y={10}
        width={100}
        text={cabinet.name || (isInternal ? 'Внутренняя' : 'Дверная')}
        fontSize={12 * scale}
        fontStyle="bold"
        fill={isInternal ? "#1976d2" : "#9c27b0"}
        align="center"
        listening={false}
      />
      
      {/* Индикатор синхронизации */}
      {isLinked && (
        <Group>
          <Circle
            x={screenWidth - 20}
            y={20}
            radius={8}
            fill="#4CAF50"
            stroke="#fff"
            strokeWidth={2}
            listening={false}
          />
          <Text
            x={screenWidth - 20}
            y={20}
            text="✓"
            fontSize={10}
            fill="#fff"
            align="center"
            verticalAlign="middle"
            listening={false}
          />
        </Group>
      )}

      {/* Центр для прилипания */}
      <Circle
        x={screenWidth / 2}
        y={screenHeight / 2}
        radius={8 * scale}
        fill="rgba(255, 165, 0, 0.2)"
        stroke="rgba(255, 165, 0, 0.8)"
        strokeWidth={2}
        listening={false}
      />
    </Group>
  );
};

// Основной компонент
const AssemblyWorkspace = () => {
  const { id: assemblyId } = useParams();
  const stageRef = useRef(null);
  
  const [assembly, setAssembly] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scale, setScale] = useState(0.1);
  const [error, setError] = useState(null);
  const [draggingCabinet, setDraggingCabinet] = useState(null);
  const [draggingIsInternal, setDraggingIsInternal] = useState(true);
  
  // Данные
  const [internalCabinets, setInternalCabinets] = useState([]);
  const [doorCabinets, setDoorCabinets] = useState([]);
  
  // Новые состояния для слоев
  const [cabinets, setCabinets] = useState([]);
  const [selectedCabinet, setSelectedCabinet] = useState(null);
  
  // Настройки отображения
  const [showGrid, setShowGrid] = useState(true);
  const [showInternal, setShowInternal] = useState(true);
  const [showDoors, setShowDoors] = useState(true);
  const [syncMovement, setSyncMovement] = useState(true);
  
  // Установленные компоненты
  const [installedComponents, setInstalledComponents] = useState([]);
  
  // Уведомления
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });

  // Границы рабочей области
  const [boundaries, setBoundaries] = useState({
    minX: 0,
    minY: 0,
    maxX: 5000,
    maxY: 3000
  });

  // Состояния для удаления
  const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false);
  const [cabinetToDelete, setCabinetToDelete] = useState(null);
  const [cascadeItems, setCascadeItems] = useState([]);

  // История изменений
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Состояние для контекстного меню
  const [contextMenu, setContextMenu] = useState({
    open: false,
    position: { x: 0, y: 0 },
    cabinet: null,
    isInternal: false
  });

  // ========== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ==========

  const showSnackbar = (message, severity = 'info') => {
    setSnackbar({
      open: true,
      message,
      severity
    });
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const addToHistory = (newInternal, newDoors) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push({ 
      internal: [...newInternal], 
      doors: [...newDoors],
      timestamp: Date.now() 
    });
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevState = history[historyIndex - 1];
      setInternalCabinets(prevState.internal);
      setDoorCabinets(prevState.doors);
      setHistoryIndex(historyIndex - 1);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextState = history[historyIndex + 1];
      setInternalCabinets(nextState.internal);
      setDoorCabinets(nextState.doors);
      setHistoryIndex(historyIndex + 1);
    }
  };

  // ========== ЗАГРУЗКА ДАННЫХ ==========

  useEffect(() => {
    const testLayersApi = async () => {
      try {
        console.log('🧪 Тестируем API слоев...');
      
        // Тест 1: Получаем шаблоны (без параметров)
        const templates = await layersApi.getTemplates();
        console.log('📋 Шаблоны получены:', templates.data);
      
        // Тест 2: Получаем шаблоны с параметром
        const activeTemplates = await layersApi.getTemplates({ active_only: true });
        console.log('📋 Активные шаблоны:', activeTemplates.data);
      
      } catch (error) {
        console.error('❌ Тест API не удался:', {
          message: error.message,
          response: error.response?.data,
          status: error.response?.status
        });
      }
    };
  
    testLayersApi();
  }, []);

  // Загрузка шкафов для сборки
  useEffect(() => {
    const loadCabinets = async () => {
      if (!assemblyId) {
        console.error('❌ assemblyId не найден');
        return;
      }
      
      try {
        console.log('📦 Загрузка шкафов для сборки:', assemblyId);
        const response = await cabinetApi.getAssemblyById(assemblyId);
        const cabinetsData = response.data.cabinet_configurations || [];
        setCabinets(cabinetsData);
        
        if (cabinetsData.length > 0) {
          setSelectedCabinet(cabinetsData[0].id);
        }
      } catch (error) {
        console.error('❌ Ошибка загрузки шкафов:', error);
      }
    };
    
    loadCabinets();
  }, [assemblyId]);

  // ========== НОВЫЕ ОБРАБОТЧИКИ ДЛЯ СЛОЕВ ==========

  const handleLayerClick = (layer) => {
    console.log('Клик по слою:', layer);
  };

  const handleLayerDrag = async (layer, newPosition) => {
    console.log('Перемещение слоя:', layer.name, newPosition);
    
    try {
      await layersApi.updateLayer(layer.id, {
        position_x: Math.round(newPosition.x),
        position_y: Math.round(newPosition.y)
      });
      console.log('✅ Позиция сохранена');
    } catch (error) {
      console.error('❌ Ошибка сохранения позиции:', error);
    }
  };

  // ========== ОБРАБОТЧИКИ DRAG & DROP ==========

  const syncPanelMovement = (updatedPanels, isInternal) => {
    if (!syncMovement || !updatedPanels) return;

    if (isInternal) {
      const syncedDoors = doorCabinets.map((doorCabinet) => {
        const correspondingInternal = updatedPanels.find(
          panel => panel.originalId === doorCabinet.originalId
        );
        if (correspondingInternal) {
          return {
            ...doorCabinet,
            x: correspondingInternal.x,
            y: correspondingInternal.y
          };
        }
        return doorCabinet;
      });
      setDoorCabinets(syncedDoors);
    } else {
      const syncedInternal = internalCabinets.map((internalCabinet) => {
        const correspondingDoor = updatedPanels.find(
          panel => panel.originalId === internalCabinet.originalId
        );
        if (correspondingDoor) {
          return {
            ...internalCabinet,
            x: correspondingDoor.x,
            y: correspondingDoor.y
          };
        }
        return internalCabinet;
      });
      setInternalCabinets(syncedInternal);
    }
  };

  const handleCabinetDragStart = (cabinet, e, isInternal) => {
    setDraggingCabinet(cabinet);
    setDraggingIsInternal(isInternal);
  };

  const handleCabinetDragMove = (cabinet, e, isInternal) => {
    const currentPos = e.target.position();
    const currentX = Math.round((currentPos.x - 50) / scale);
    const currentY = Math.round((currentPos.y - 50) / scale);

    const currentPanels = isInternal ? internalCabinets : doorCabinets;
    const otherPanels = currentPanels.filter(p => p.id !== cabinet.id);
    
    const draggingCenterX = currentX + CABINET_WIDTH / 2;
    
    otherPanels.forEach(panel => {
      const panelCenterX = panel.x + CABINET_WIDTH / 2;
      const distance = Math.abs(draggingCenterX - panelCenterX);
      
      if (distance < CABINET_WIDTH / 2) {
        const targetElement = e.target.findOne('Circle');
        if (targetElement) {
          targetElement.setAttrs({
            stroke: '#FF9800',
            strokeWidth: 3
          });
        }
      }
    });
  };

  const handleCabinetDragEnd = async (cabinet, e, isInternal) => {
    if (!draggingCabinet) return;

    const newPos = e.target.position();
    const newX = Math.round((newPos.x - 50) / scale);
    const newY = Math.round((newPos.y - 50) / scale);
    const adjustedY = isInternal ? newY : newY - DOOR_OFFSET;

    const currentPanels = isInternal ? internalCabinets : doorCabinets;
    
    const { nearestPanel, distance } = findNearestPanelCenter(
      { ...cabinet, x: newX, y: adjustedY },
      currentPanels.filter(p => p.id !== cabinet.id)
    );

    let updatedPanels;
    
    if (nearestPanel && distance < CABINET_WIDTH / 2) {
      updatedPanels = reorganizePanels(currentPanels, cabinet.id, { x: newX, y: adjustedY });
      
      const movedCabinet = updatedPanels.find(p => p.id === cabinet.id);
      if (movedCabinet) {
        e.target.to({
          x: 50 + movedCabinet.x * scale,
          y: 50 + (movedCabinet.y + (isInternal ? 0 : DOOR_OFFSET)) * scale,
          duration: 0.3
        });
      }
    } else {
      const originalCabinet = currentPanels.find(p => p.id === cabinet.id);
      if (originalCabinet) {
        e.target.to({
          x: 50 + originalCabinet.x * scale,
          y: 50 + (originalCabinet.y + (isInternal ? 0 : DOOR_OFFSET)) * scale,
          duration: 0.3
        });
      }
      updatedPanels = currentPanels;
    }

    if (isInternal) {
      setInternalCabinets(updatedPanels);
    } else {
      setDoorCabinets(updatedPanels);
    }

    if (updatedPanels !== currentPanels) {
      syncPanelMovement(updatedPanels, isInternal);
      addToHistory(
        isInternal ? updatedPanels : internalCabinets,
        isInternal ? doorCabinets : updatedPanels
      );
    }

    // Сохраняем позиции
    try {
      const panelsToSave = isInternal ? updatedPanels : doorCabinets;
      for (const panel of panelsToSave) {
        await cabinetApi.updateCabinetPosition(
          assemblyId, 
          panel.originalId, 
          { x: panel.x, y: panel.y, rotation: 0 }
        );
      }
      
      showSnackbar('Позиции панелей сохранены', 'success');
    } catch (error) {
      console.error('Ошибка сохранения позиции:', error);
      showSnackbar('Ошибка сохранения позиции', 'error');
    }

    setDraggingCabinet(null);
  };

  // ========== ОБРАБОТЧИКИ КОНТЕКСТНОГО МЕНЮ ==========

  const handleCabinetContextMenu = (cabinet, isInternal, position) => {
    console.log('📋 Открытие контекстного меню для:', cabinet.name);
    setContextMenu({
      open: true,
      position,
      cabinet,
      isInternal
    });
  };

  const handleCloseContextMenu = () => {
    setContextMenu({
      ...contextMenu,
      open: false
    });
  };

  // Обработчики действий контекстного меню
  const handleDeleteFromMenu = () => {
    if (contextMenu.cabinet) {
      handleDeleteCabinet(contextMenu.cabinet, contextMenu.isInternal);
    }
    handleCloseContextMenu();
  };

  const handleCopyCabinet = () => {
    console.log('📋 Копирование:', contextMenu.cabinet?.name);
    // Здесь будет логика копирования
    showSnackbar(`Копирование "${contextMenu.cabinet?.name}" пока не реализовано`, 'info');
    handleCloseContextMenu();
  };

  const handleReplaceCabinet = () => {
    console.log('🔄 Замена:', contextMenu.cabinet?.name);
    // Здесь будет логика замены
    showSnackbar(`Замена пока не реализована`, 'info');
    handleCloseContextMenu();
  };

  const handlePropertiesCabinet = () => {
    console.log('ℹ️ Свойства:', contextMenu.cabinet?.name);
    // Здесь будет логика показа свойств
    showSnackbar(`Свойства "${contextMenu.cabinet?.name}"`, 'info');
    handleCloseContextMenu();
  };

  // ========== ОБРАБОТЧИКИ КОМПОНЕНТОВ ==========

  const handleComponentSelect = (component) => {
    console.log('⚙️ Выбран компонент:', component.name);
    showSnackbar(`Выбран компонент: ${component.name}`, 'info');
  };

  const handleEnclosureSelect = (enclosure) => {
    console.log('🏠 Выбрана оболочка:', enclosure);
    
    if (!assembly) {
      showSnackbar('Сначала загрузите сборку', 'warning');
      return;
    }
    
    // Вычисляем позицию для новой панели (в конец ряда)
    const totalWidth = internalCabinets.reduce((sum, panel) => {
      return sum + (panel.width_mm || panel.width || 800);
    }, 0);
    
    addCabinetToAssembly(enclosure, { x: totalWidth + 20, y: 0 });
  };

  const addCabinetToAssembly = async (enclosure, position = { x: 0, y: 0 }) => {
    try {
      console.log('🔍 Добавление оболочки:', {
        name: enclosure.name,
        width: enclosure.width_mm,
        height: enclosure.height_mm,
        position
      });
    
      if (!assembly) {
        showSnackbar('Сначала загрузите сборку', 'warning');
        return;
      }
    
      // ПРОВЕРКА ШИРИНЫ
      const maxWidth = boundaries.maxX;
      const newPanelWidth = enclosure.width_mm || 800;
      
      const currentTotalWidth = internalCabinets.reduce((sum, panel) => {
        return sum + (panel.width_mm || panel.width || 800) + 20; // +20mm gap
      }, 0);
      
      if (currentTotalWidth + newPanelWidth > maxWidth) {
        showSnackbar(
          `❌ Превышение ширины сборки! Текущая: ${Math.round(currentTotalWidth)} мм, ` +
          `Максимальная: ${maxWidth} мм, Новая панель: ${newPanelWidth} мм`,
          'error'
        );
        return;
      }
    
      // Вызываем API
      const response = await cabinetApi.addCabinetToAssembly(
        assemblyId, 
        enclosure.id,
        { x: position.x, y: position.y, rotation: 0 }
      );
    
      const result = response.data;
      console.log('✅ Ответ API:', result);
    
      // Используем реальные размеры из БД
      const cabinetWidth = enclosure.width_mm || 800;
      const cabinetHeight = enclosure.height_mm || 2000;
    
      // Создаем новую панель
      const newCabinet = {
        id: result.cabinet_config_id,
        originalId: result.cabinet_config_id,
        name: enclosure.name || result.name || 'Шкаф',
        x: position.x,
        y: position.y,
        rotation: 0,
        width: cabinetWidth,
        height: cabinetHeight,
        width_mm: cabinetWidth,
        height_mm: cabinetHeight,
        svg_file: getSvgPathForCabinet({ name: enclosure.name }, false),
        data: {
          ...enclosure,
          width_mm: cabinetWidth,
          height_mm: cabinetHeight
        },
        type: enclosure.enclosure_type || result.shell_type || 'scho70'
      };
    
      // Обновляем состояние
      const newInternal = [...internalCabinets, newCabinet];
      setInternalCabinets(newInternal);
    
      // Создаем дверную панель с ТЕМИ ЖЕ размерами
      const newDoor = {
        ...newCabinet,
        id: `${newCabinet.id}-door`,
        name: `${newCabinet.name} (дверь)`,
        width: cabinetWidth, // ТА ЖЕ ШИРИНА
        height: cabinetHeight, // ТА ЖЕ ВЫСОТА
        width_mm: cabinetWidth,
        height_mm: cabinetHeight,
        svg_file: getSvgPathForCabinet({ name: enclosure.name }, true),
      };
    
      const newDoors = [...doorCabinets, newDoor];
      setDoorCabinets(newDoors);
      
      addToHistory(newInternal, newDoors);
    
      showSnackbar(`✅ Добавлен шкаф: ${newCabinet.name} (${cabinetWidth}×${cabinetHeight} мм)`, 'success');
    
    } catch (error) {
      console.error('❌ Ошибка добавления оболочки:', error);
      const errorMsg = error.response?.data?.detail || error.message;
      showSnackbar(`❌ Ошибка: ${errorMsg}`, 'error');
    }
  };

  const handleRemoveComponent = async (componentId) => {
    try {
      console.log('Удаление компонента:', componentId);
      showSnackbar('Компонент удален', 'success');
    } catch (error) {
      console.error('Ошибка удаления компонента:', error);
      showSnackbar('Ошибка удаления компонента', 'error');
    }
  };

  // ========== ОБРАБОТЧИКИ УДАЛЕНИЯ ==========

  const handleDeleteCabinet = (cabinet, isInternal) => {
    console.log('🗑️ Запрос на удаление:', cabinet.name);
    
    // Проверяем, есть ли установленные компоненты
    const componentsInCabinet = installedComponents.filter(
      comp => comp.enclosure_id === cabinet.originalId
    );
    
    if (componentsInCabinet.length > 0) {
      setCascadeItems(componentsInCabinet.map(comp => ({
        name: comp.component?.name || 'Компонент',
        type: comp.component?.component_type || 'unknown',
        count: 1
      })));
    } else {
      setCascadeItems([]);
    }
    
    setCabinetToDelete({ cabinet, isInternal });
    setDeleteConfirmationOpen(true);
  };

  const handleConfirmDelete = async (cascadeDelete) => {
    if (!cabinetToDelete) return;
    
    const { cabinet, isInternal } = cabinetToDelete;
    
    try {
      // Если есть компоненты и не выбран каскад
      const componentsInCabinet = installedComponents.filter(
        comp => comp.enclosure_id === cabinet.originalId
      );
      
      if (componentsInCabinet.length > 0 && !cascadeDelete) {
        showSnackbar('Удаление отменено: есть установленные компоненты', 'warning');
        return;
      }
      
      // Удаляем компоненты если выбрано каскадное удаление
      if (cascadeDelete) {
        for (const comp of componentsInCabinet) {
          await handleRemoveComponent(comp.id);
        }
      }
      
      // Удаляем панель
      let newInternal, newDoors;
      
      if (isInternal) {
        newInternal = internalCabinets.filter(c => c.id !== cabinet.id);
        newDoors = doorCabinets.filter(c => c.id !== `${cabinet.id}-door`);
      } else {
        newDoors = doorCabinets.filter(c => c.id !== cabinet.id);
        const internalId = cabinet.id.replace('-door', '');
        newInternal = internalCabinets.filter(c => c.id !== internalId);
      }
      
      // Уплотняем оставшиеся панели
      const compactedInternal = compactPanels(newInternal);
      const compactedDoors = compactPanels(newDoors);
      
      setInternalCabinets(compactedInternal);
      setDoorCabinets(compactedDoors);
      addToHistory(compactedInternal, compactedDoors);
      
      // Удаляем из БД
      try {
        await cabinetApi.removeCabinetFromAssembly(assemblyId, cabinet.originalId);
        showSnackbar(`Шкаф "${cabinet.name}" удален`, 'success');
      } catch (dbError) {
        console.error('Ошибка удаления из БД:', dbError);
        showSnackbar('Шкаф удален, но ошибка удаления из БД', 'warning');
      }
      
    } catch (error) {
      console.error('Ошибка удаления шкафа:', error);
      showSnackbar('Ошибка удаления шкафа', 'error');
    } finally {
      setDeleteConfirmationOpen(false);
      setCabinetToDelete(null);
      setCascadeItems([]);
    }
  };

  // ========== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ==========

  const handleZoomIn = () => setScale(prev => Math.min(prev * 1.2, 0.5));
  const handleZoomOut = () => setScale(prev => Math.max(prev / 1.2, 0.05));
  
  const handleCompactPanels = () => {
    const compactedInternal = compactPanels(internalCabinets);
    const compactedDoors = compactPanels(doorCabinets);

    setInternalCabinets(compactedInternal);
    setDoorCabinets(compactedDoors);
    addToHistory(compactedInternal, compactedDoors);
    syncPanelMovement(compactedInternal, true);

    showSnackbar('Панели уплотнены!', 'success');
  };

  const handleCabinetClick = (cabinet, isInternal) => {
    console.log('🎯 Клик по панели:', cabinet.name, isInternal ? 'внутренняя' : 'дверная');
  };

  // Рендеринг сетки
  const renderGrid = () => {
    if (!showGrid) return null;
    
    const gridSize = 100 * scale;
    const lines = [];
    const stageWidth = 1200;
    const stageHeight = 800;
    
    for (let i = 0; i < stageWidth; i += gridSize) {
      lines.push(
        <Line
          key={`v-${i}`}
          points={[i, 0, i, stageHeight]}
          stroke="#e0e0e0"
          strokeWidth={0.5}
          opacity={0.5}
        />
      );
    }
    
    for (let i = 0; i < stageHeight; i += gridSize) {
      lines.push(
        <Line
          key={`h-${i}`}
          points={[0, i, stageWidth, i]}
          stroke="#e0e0e0"
          strokeWidth={0.5}
          opacity={0.5}
        />
      );
    }
    
    return lines;
  };

  // Рендеринг линейки
  const renderRuler = () => {
    const marks = [];
    const rulerHeight = 20;
    
    for (let i = 0; i < 1200; i += 100 * scale) {
      if (i % (500 * scale) === 0) {
        marks.push(
          <Text
            key={`x-${i}`}
            x={i}
            y={5}
            text={`${Math.round(i / scale)} мм`}
            fontSize={10}
            fill="#666"
          />
        );
      }
      
      marks.push(
        <Line
          key={`mark-x-${i}`}
          points={[i, 0, i, i % (500 * scale) === 0 ? 15 : 10]}
          stroke="#999"
          strokeWidth={1}
        />
      );
    }
    
    for (let i = 0; i < 800; i += 100 * scale) {
      if (i % (500 * scale) === 0) {
        marks.push(
          <Text
            key={`y-${i}`}
            x={5}
            y={i + 10}
            text={`${Math.round(i / scale)} мм`}
            fontSize={10}
            fill="#666"
            rotation={-90}
          />
        );
      }
      
      marks.push(
        <Line
          key={`mark-y-${i}`}
          points={[0, i, i % (500 * scale) === 0 ? 15 : 10, i]}
          stroke="#999"
          strokeWidth={1}
        />
      );
    }
    
    return (
      <Group>
        <Rect x={0} y={0} width={1200} height={rulerHeight} fill="#f5f5f5" />
        <Rect x={0} y={0} width={rulerHeight} height={800} fill="#f5f5f5" />
        {marks}
      </Group>
    );
  };

  // ========== RENDER ==========

  if (loading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <CircularProgress />
        <Typography sx={{ mt: 2 }}>Загрузка рабочей области...</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 4 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  return (
    <DndProvider backend={HTML5Backend}>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
        {/* Панель инструментов */}
        <Paper sx={{ p: 2, mb: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography variant="h6" sx={{ flex: 1 }}>
            {assembly?.name || 'Сборка'} - {assembly?.shell_type || 'ЩО70'}
            {assembly?.layout_width && assembly?.layout_height && 
              ` (${assembly.layout_width}×${assembly.layout_height} мм)`}
          </Typography>
          
          <Tooltip title="Отменить">
            <IconButton onClick={handleUndo} disabled={historyIndex <= 0}>
              <Undo />
            </IconButton>
          </Tooltip>
          
          <Tooltip title="Повторить">
            <IconButton onClick={handleRedo} disabled={historyIndex >= history.length - 1}>
              <Redo />
            </IconButton>
          </Tooltip>
          
          <Tooltip title="Увеличить">
            <IconButton size="small" onClick={handleZoomIn}>
              <ZoomIn />
            </IconButton>
          </Tooltip>
          
          <Tooltip title="Уменьшить">
            <IconButton size="small" onClick={handleZoomOut}>
              <ZoomOut />
            </IconButton>
          </Tooltip>
          
          <Chip label={`${(scale * 100).toFixed(0)}%`} size="small" />
          
          <Tooltip title="Сетка">
            <IconButton 
              size="small" 
              onClick={() => setShowGrid(!showGrid)}
              color={showGrid ? "primary" : "default"}
            >
              {showGrid ? <GridOn /> : <GridOff />}
            </IconButton>
          </Tooltip>
          
          <Tooltip title="Уплотнить панели">
            <IconButton size="small" onClick={handleCompactPanels}>
              <Compress />
            </IconButton>
          </Tooltip>
          
          <Tooltip title={syncMovement ? "Синхронизация включена" : "Синхронизация выключена"}>
            <IconButton 
              size="small" 
              onClick={() => setSyncMovement(!syncMovement)}
              color={syncMovement ? "primary" : "default"}
            >
              {syncMovement ? <Link /> : <LinkOff />}
            </IconButton>
          </Tooltip>
          
          <Divider orientation="vertical" flexItem />
          
          <FormControlLabel
            control={
              <Switch
                checked={showInternal}
                onChange={(e) => setShowInternal(e.target.checked)}
                size="small"
              />
            }
            label="Внутренние"
          />
          
          <FormControlLabel
            control={
              <Switch
                checked={showDoors}
                onChange={(e) => setShowDoors(e.target.checked)}
                size="small"
              />
            }
            label="Двери"
          />
          
          <Box sx={{ flexGrow: 1 }} />
          
          <Tooltip title="Экспорт">
            <IconButton size="small">
              <Download />
            </IconButton>
          </Tooltip>
          
          <Button 
            variant="contained" 
            size="small"
            startIcon={<Save />}
            onClick={() => {
              showSnackbar('Сборка сохранена', 'success');
            }}
          >
            Сохранить
          </Button>
        </Paper>

        {/* Основное содержимое */}
        <Box sx={{ display: 'flex', flex: 1, gap: 2, p: 2 }}>
          {/* Левая панель - компоненты */}
          <Paper sx={{ width: '300px', p: 2, display: 'flex', flexDirection: 'column' }}>
            <EnhancedComponentPalette 
              onComponentSelect={handleComponentSelect}
              onEnclosureSelect={handleEnclosureSelect}
            />
          </Paper>
          
          {/* Центральная рабочая область */}
          <Paper 
            sx={{ flex: 1, position: 'relative', overflow: 'auto' }}
            onDragOver={(e) => e.preventDefault()}
          >
            <Stage width={1200} height={800} ref={stageRef}>
              <Layer>
                <Rect width={1200} height={800} fill="#fafafa" />
                
                {renderRuler()}
                
                {renderGrid()}
                
                {/* Границы рабочей области */}
                <Rect
                  x={50}
                  y={50}
                  width={boundaries.maxX * scale}
                  height={(boundaries.maxY) * scale}
                  stroke="#90a4ae"
                  strokeWidth={1}
                  dash={[5, 5]}
                  fill="rgba(240, 240, 240, 0.1)"
                />
                
                {/* Разделительная линия между видами */}
                <Line
                  points={[0, 50 + (CABINET_HEIGHT + 100) * scale, 1200, 50 + (CABINET_HEIGHT + 100) * scale]}
                  stroke="#9c27b0"
                  strokeWidth={2}
                  dash={[10, 5]}
                />
                
                <Text
                  x={10}
                  y={40 + (CABINET_HEIGHT + 50) * scale}
                  text="← Внутренняя компоновка | Дверная компоновка →"
                  fontSize={11}
                  fill="#9c27b0"
                  fontStyle="italic"
                />
                
                {/* Внутренние панели */}
                {showInternal && internalCabinets.map(cabinet => (
                  <CabinetRenderer
                    key={cabinet.id}
                    cabinet={cabinet}
                    scale={scale}
                    isInternal={true}
                    isDragging={draggingCabinet?.id === cabinet.id && draggingIsInternal}
                    isLinked={syncMovement}
                    onDragStart={handleCabinetDragStart}
                    onDragMove={handleCabinetDragMove}
                    onDragEnd={handleCabinetDragEnd}
                    onClick={handleCabinetClick}
                    onContextMenu={handleCabinetContextMenu}
                    boundaries={boundaries}
                  />
                ))}
                
                {/* Дверные панели */}
                {showDoors && doorCabinets.map(cabinet => (
                  <CabinetRenderer
                    key={cabinet.id}
                    cabinet={cabinet}
                    scale={scale}
                    isInternal={false}
                    isDragging={draggingCabinet?.id === cabinet.id && !draggingIsInternal}
                    isLinked={syncMovement}
                    onDragStart={handleCabinetDragStart}
                    onDragMove={handleCabinetDragMove}
                    onDragEnd={handleCabinetDragEnd}
                    onClick={handleCabinetClick}
                    onContextMenu={handleCabinetContextMenu}
                    boundaries={boundaries}
                  />
                ))}

                {/* Шкафы со слоями */}
                {cabinets.map(cabinet => {
                  // Получаем позицию шкафа из position_in_assembly
                  const position = cabinet.position_in_assembly || { x: 0, y: 0 };
                  
                  return (
                    <Group
                      key={cabinet.id}
                      x={50 + position.x * scale}
                      y={50 + position.y * scale}
                    >
                      <LayeredCabinet
                        cabinetId={cabinet.id}
                        width={cabinet.width || 800}
                        height={cabinet.height || 2000}
                        scale={scale}
                        onLayerClick={handleLayerClick}
                        onLayerDrag={handleLayerDrag}
                        showGrid={showGrid}
                        showBorders={true}
                      />
                    </Group>
                  );
                })}
              </Layer>
            </Stage>
            
            {/* Контекстное меню - используем импортированный компонент */}
            <CabinetContextMenu
              open={contextMenu.open}
              position={contextMenu.position}
              onClose={handleCloseContextMenu}
              onDelete={handleDeleteFromMenu}
              onCopy={handleCopyCabinet}
              onReplace={handleReplaceCabinet}
              onProperties={handlePropertiesCabinet}
              cabinetName={contextMenu.cabinet?.name}
            />
            
            {/* Легенда */}
            <Box sx={{ position: 'absolute', bottom: 10, left: 10, bgcolor: 'white', p: 1, borderRadius: 1, boxShadow: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <Box sx={{ width: 20, height: 20, bgcolor: '#e3f2fd', border: '2px solid #1976d2', borderRadius: '4px' }} />
                <Typography variant="caption">Внутренние панели</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ width: 20, height: 20, bgcolor: '#f3e5f5', border: '2px solid #9c27b0', borderRadius: '4px' }} />
                <Typography variant="caption">Дверные панели</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                <Box sx={{ width: 16, height: 16, borderRadius: '50%', border: '1px solid #1976d2', bgcolor: 'rgba(255,255,255,0.5)' }} />
                <Typography variant="caption">Центр прилипания</Typography>
              </Box>
              {syncMovement && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                  <Box sx={{ width: 16, height: 16, borderRadius: '50%', bgcolor: '#4CAF50' }} />
                  <Typography variant="caption">Синхронизировано</Typography>
                </Box>
              )}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                <Box sx={{ width: 16, height: 16, borderRadius: '50%', bgcolor: '#ff4444' }} />
                <Typography variant="caption">Удаление</Typography>
              </Box>
            </Box>
          </Paper>
          
          {/* Правая панель - свойства */}
          <Paper sx={{ width: '300px', p: 2 }}>
            <Typography variant="subtitle2" gutterBottom>
              Свойства сборки
            </Typography>
            <Box sx={{ mb: 2 }}>
              <Typography variant="body2" color="text.secondary">
                <strong>Тип корпуса:</strong> {assembly?.shell_type || 'ЩО70'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                <strong>Размеры:</strong> {assembly?.layout_width || 5000}×{assembly?.layout_height || 3000} мм
              </Typography>
              <Typography variant="body2" color="text.secondary">
                <strong>Количество шкафов:</strong> {internalCabinets.length}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                <strong>Занятая ширина:</strong> {
                  internalCabinets.reduce((sum, panel) => 
                    sum + (panel.width_mm || panel.width || 800) + 20, 0
                  ) - 20
                } мм
              </Typography>
              <Typography variant="body2" color="text.secondary">
                <strong>Статус:</strong> {assembly?.status || 'В разработке'}
              </Typography>
            </Box>
            <Divider sx={{ my: 2 }} />
            <Typography variant="subtitle2" gutterBottom>
              Выбранный элемент
            </Typography>
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Info sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
              <Typography variant="body2" color="text.secondary">
                Выберите элемент для просмотра свойств
              </Typography>
            </Box>
          </Paper>
        </Box>
        
        {/* Статус бар */}
        <Paper sx={{ mx: 2, mb: 2, p: 1.5 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="caption" color="text.secondary">
              Перетаскивайте панели для изменения компоновки | Границы: {boundaries.maxX}×{boundaries.maxY} мм
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Панелей: {internalCabinets.length + doorCabinets.length} | 
              Масштаб: {scale.toFixed(2)} | 
              Синхронизация: {syncMovement ? 'ВКЛ' : 'ВЫКЛ'}
            </Typography>
          </Box>
        </Paper>

        {/* Snackbar для уведомлений */}
        <Snackbar
          open={snackbar.open}
          autoHideDuration={3000}
          onClose={handleCloseSnackbar}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          TransitionComponent={Slide}
        >
          <Alert 
            onClose={handleCloseSnackbar} 
            severity={snackbar.severity}
            sx={{ width: '100%' }}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>

        {/* Модальное окно подтверждения удаления */}
        <DeleteConfirmationModal
          open={deleteConfirmationOpen}
          onClose={() => {
            setDeleteConfirmationOpen(false);
            setCabinetToDelete(null);
            setCascadeItems([]);
          }}
          onConfirm={handleConfirmDelete}
          title="Удаление шкафа"
          itemName={cabinetToDelete?.cabinet?.name || 'Шкаф'}
          itemType="шкаф"
          cascadeItems={cascadeItems}
          warningMessage={
            cascadeItems.length > 0 
              ? `В шкафе установлено ${cascadeItems.length} компонентов. Они также будут удалены.`
              : null
          }
        />
      </Box>
    </DndProvider>
  );
};

export default AssemblyWorkspace;