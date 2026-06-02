// frontend/src/components/DualView2DVisualizer/DualView2DVisualizer.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Stage, Layer, Rect, Text, Group, Line, Image } from 'react-konva';
import { DndProvider, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { 
  Box, 
  Paper, 
  Typography, 
  ToggleButton, 
  ToggleButtonGroup,
  Button,
  IconButton,
  Tooltip,
  Divider,
  CircularProgress,
  Alert
} from '@mui/material';
import { 
  ViewSidebar, 
  ViewStream,
  ContentCopy,
  Compress,
  GridOn,
  Download,
  Undo,
  Redo,
  ZoomIn,
  ZoomOut
} from '@mui/icons-material';
import EnhancedComponentPalette from '../EnhancedComponentPalette/EnhancedComponentPalette';
import DinRailSystem, { snapToDinRail, compactRail, DIN_RAIL_CONSTANTS } from './DinRailSystem';
import ComponentPropertiesPanel from './ComponentPropertiesPanel';
import cabinetApi from '../../api/cabinetApi';
import './DualView2DVisualizer.css';

// Компонент области компоновки
// В DualView2DVisualizer.jsx ЗАМЕНИТЕ компонент AssemblyArea на более простой:

// Компонент области компоновки (без переключателя активности)
const AssemblyArea = ({ 
  type, 
  title, 
  panels = [], 
  components = [], 
  scale, 
  onDrop, 
  onComponentClick 
}) => {
  const stageRef = useRef(null);
  
  const [{ isOver }, drop] = useDrop({
    accept: 'COMPONENT',
    drop: (item, monitor) => {
      const offset = monitor.getClientOffset();
      if (offset && stageRef.current) {
        const stage = stageRef.current.getStage();
        const pos = stage.getPointerPosition();
        
        const stagePos = stage.getAbsolutePosition();
        const realX = (pos.x - stagePos.x) / scale;
        const realY = (pos.y - stagePos.y) / scale;
        
        onDrop(type, { x: realX, y: realY }, item);
      }
      return { name: `${type}Area` };
    },
    collect: (monitor) => ({
      isOver: !!monitor.isOver()
    })
  });

  return (
    <Paper 
      elevation={2} 
      className={`assembly-area ${isOver ? 'drag-over' : ''}`}
      ref={drop}
      sx={{ mb: 3 }} // Отступ между областями
    >
      <Box className="area-header" sx={{ bgcolor: type === 'internal' ? '#e3f2fd' : '#f3e5f5' }}>
        <Typography variant="subtitle1" fontWeight="bold">
          {title}
          <span className="component-count"> ({components.length})</span>
        </Typography>
        {type === 'door' && (
          <Typography variant="caption" color="text.secondary">
            Секционные двери
          </Typography>
        )}
      </Box>
      
      <div className="stage-container">
        <Stage 
          width={800} 
          height={400} // Уменьшили высоту для двух областей
          ref={stageRef}
          className="konva-stage"
        >
          <Layer>
            {/* Фон области */}
            <Rect
              width={800}
              height={400}
              fill={isOver ? 'rgba(225, 245, 254, 0.3)' : '#fafafa'}
              stroke={type === 'internal' ? '#1976d2' : '#9c27b0'}
              strokeWidth={2}
              dash={isOver ? [5, 5] : []}
            />
            
            {/* Панели */}
            {panels.map(panel => (
              <PanelRenderer 
                key={panel.id} 
                panel={panel} 
                scale={scale}
                type={type}
              />
            ))}
            
            {/* Компоненты */}
            {components.map(component => (
              <ComponentRenderer
                key={component.id}
                component={component}
                panel={panels.find(p => p.id === component.panelId)}
                scale={scale}
                onClick={onComponentClick}
                type={type}
              />
            ))}
          </Layer>
        </Stage>
      </div>
    </Paper>
  );
};

// Рендерер панели
const PanelRenderer = ({ panel, scale, isActive }) => {
  const screenWidth = panel.width * scale;
  const screenHeight = panel.height * scale;
  
  return (
    <Group x={panel.x * scale} y={panel.y * scale}>
      {/* Контур панели */}
      <Rect
        width={screenWidth}
        height={screenHeight}
        fill={isActive ? '#e3f2fd' : '#f5f5f5'}
        stroke={isActive ? '#1976d2' : '#bdbdbd'}
        strokeWidth={isActive ? 2 : 1}
        cornerRadius={4}
        shadowColor="rgba(0,0,0,0.1)"
        shadowBlur={5}
        shadowOffset={{ x: 2, y: 2 }}
        shadowEnabled={isActive}
      />
      
      {/* Название панели */}
      <Text
        x={screenWidth / 2}
        y={10}
        text={panel.name}
        fontSize={12}
        fill={isActive ? '#1565c0' : '#757575'}
        align="center"
        fontStyle="bold"
      />
      
      {/* Размеры */}
      <Text
        x={screenWidth / 2}
        y={screenHeight - 20}
        text={`${panel.width} × ${panel.height} мм`}
        fontSize={10}
        fill="#9e9e9e"
        align="center"
      />
      
      {/* Для дверей - дополнительная маркировка */}
      {panel.type === 'door' && (
        <>
          <Line
            points={[10, 10, screenWidth - 10, 10]}
            stroke="#ff9800"
            strokeWidth={2}
            dash={[5, 5]}
          />
          <Text
            x={screenWidth / 2}
            y={25}
            text="ДВЕРЬ"
            fontSize={10}
            fill="#ff9800"
            align="center"
            fontStyle="italic"
          />
        </>
      )}
    </Group>
  );
};

// Рендерер компонента
const ComponentRenderer = ({ component, panel, scale, onClick, isActive }) => {
  const [image, setImage] = useState(null);
  
  // Загрузка SVG
  useEffect(() => {
    if (component.svg_url) {
      const img = new window.Image();
      img.src = component.svg_url;
      img.onload = () => setImage(img);
      img.onerror = () => console.warn('Не удалось загрузить SVG:', component.svg_url);
    }
  }, [component.svg_url]);
  
  if (!panel) return null;
  
  const screenX = panel.x * scale + component.x * scale;
  const screenY = panel.y * scale + component.y * scale;
  const screenWidth = component.width * scale;
  const screenHeight = component.height * scale;
  
  const handleClick = (e) => {
    e.cancelBubble = true;
    onClick(component);
  };
  
  return (
    <Group
      x={screenX}
      y={screenY}
      onClick={handleClick}
      onTap={handleClick}
    >
      {/* Фон компонента */}
      <Rect
        width={screenWidth}
        height={screenHeight}
        fill="rgba(255, 255, 255, 0.9)"
        stroke={isActive ? '#2196f3' : '#90caf9'}
        strokeWidth={1}
        cornerRadius={2}
        shadowColor="rgba(0,0,0,0.1)"
        shadowBlur={3}
        shadowOffset={{ x: 1, y: 1 }}
        shadowEnabled={isActive}
      />
      
      {/* SVG изображение */}
      {image && (
        <Image
          image={image}
          width={screenWidth * 0.8}
          height={screenHeight * 0.8}
          x={screenWidth * 0.1}
          y={screenHeight * 0.1}
        />
      )}
      
      {/* Название (укороченное) */}
      <Text
        x={screenWidth / 2}
        y={screenHeight - 15}
        text={component.name.length > 15 ? component.name.substring(0, 15) + '...' : component.name}
        fontSize={9}
        fill="#424242"
        align="center"
        width={screenWidth - 10}
      />
      
      {/* Индикатор DIN рейки */}
      {component.din_rail_number && (
        <Text
          x={5}
          y={5}
          text={`D${component.din_rail_number}`}
          fontSize={8}
          fill="#ff9800"
          fontStyle="bold"
        />
      )}
    </Group>
  );
};

// Сетка
const GridRenderer = ({ scale }) => {
  const gridSize = 18 * scale; // 18мм = 1 модуль
  const lines = [];
  
  // Вертикальные линии
  for (let i = 0; i < 800; i += gridSize) {
    lines.push(
      <Line
        key={`v-${i}`}
        points={[i, 0, i, 500]}
        stroke="#e0e0e0"
        strokeWidth={0.5}
      />
    );
  }
  
  // Горизонтальные линии
  for (let i = 0; i < 500; i += gridSize) {
    lines.push(
      <Line
        key={`h-${i}`}
        points={[0, i, 800, i]}
        stroke="#e0e0e0"
        strokeWidth={0.5}
      />
    );
  }
  
  return <>{lines}</>;
};

// Основной компонент
const DualView2DVisualizer = ({ masterConfigId, assemblyId }) => {
  const [activeArea, setActiveArea] = useState('internal');
  const [scale, setScale] = useState(0.1);
  const [selectedComponent, setSelectedComponent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Состояния для двух областей
  const [internalPanels, setInternalPanels] = useState([]);
  const [doorPanels, setDoorPanels] = useState([]);
  const [internalComponents, setInternalComponents] = useState([]);
  const [doorComponents, setDoorComponents] = useState([]);
  
  // История для undo/redo
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Загрузка конфигурации
  useEffect(() => {
    if (masterConfigId) {
      loadMasterConfiguration(masterConfigId);
    } else if (assemblyId) {
      loadAssemblyData(assemblyId);
    } else {
      loadTestData();
    }
  }, [masterConfigId, assemblyId]);

  // Функция загрузки данных сборки
  const loadAssemblyData = async (assemblyId) => {
    try {
      setLoading(true);
      setError(null);
      const response = await cabinetApi.getAssemblyById(assemblyId);
      transformAssemblyToDualView(response.data);
    } catch (error) {
      console.error('Ошибка загрузки сборки:', error);
      setError(`Ошибка загрузки данных сборки: ${error.message}`);
      loadTestData();
    } finally {
      setLoading(false);
    }
  };

  // Функция преобразования данных сборки
  const transformAssemblyToDualView = (assemblyData) => {
    if (!assemblyData?.cabinet_configurations) {
      console.warn('Нет данных о шкафах в сборке');
      loadTestData();
      return;
    }

    const internalPanels = assemblyData.cabinet_configurations.map((cabinet, idx) => ({
      id: cabinet.id,
      name: cabinet.name || `Шкаф ${idx + 1}`,
      type: 'enclosure',
      width: 600,
      height: 1800,
      x: cabinet.position_in_assembly?.x || idx * 700,
      y: cabinet.position_in_assembly?.y || 0,
      rotation: cabinet.position_in_assembly?.rotation || 0,
      hasDoor: true,
      doorHeight: 1800,
      data: cabinet
    }));

    const doorPanels = internalPanels.map(panel => ({
      ...panel,
      id: `${panel.id}-door`,
      type: 'door',
      name: `${panel.name} (дверь)`
    }));

    setInternalPanels(internalPanels);
    setDoorPanels(doorPanels);
    
    // Если есть предустановленные компоненты - загружаем их
    if (assemblyData.preset_components) {
      loadPresetComponents(assemblyData.preset_components);
    }
  };

  // Функция загрузки предустановленных компонентов
  const loadPresetComponents = (presetComponents) => {
    if (!presetComponents || presetComponents.length === 0) return;
    
    const internalComps = [];
    const doorComps = [];
    
    presetComponents.forEach(comp => {
      const newComponent = {
        id: `preset-${comp.id || Date.now()}`,
        panelId: comp.panelId || 'panel-1',
        name: comp.name || 'Компонент',
        x: comp.x || 50,
        y: comp.y || 50,
        width: comp.width_mm || 18,
        height: comp.height_mm || 90,
        svg_url: comp.svg_url,
        area: comp.area || 'internal',
        din_rail_number: comp.din_rail_number,
        properties: comp.properties || {}
      };
      
      if (newComponent.area === 'internal') {
        internalComps.push(newComponent);
      } else {
        doorComps.push(newComponent);
      }
    });
    
    setInternalComponents(internalComps);
    setDoorComponents(doorComps);
  };

  const loadTestData = () => {
    // Тестовые панели
    const testPanels = [
      {
        id: 'panel-1',
        name: 'ЩО-70 600x1800',
        type: 'enclosure',
        width: 600,
        height: 1800,
        x: 100,
        y: 100,
        hasDoor: true,
        doorHeight: 1800
      }
    ];
    
    setInternalPanels(testPanels);
    setDoorPanels([
      ...testPanels.map(p => ({ 
        ...p, 
        id: `${p.id}-door`,
        type: 'door',
        name: `${p.name} (дверь)`
      }))
    ]);
  };

  // 1. Функция поиска ближайшей панели
  const findNearestPanel = (panels, position) => {
    if (panels.length === 0) return null;
    
    let nearestPanel = panels[0];
    let minDistance = Infinity;
    
    panels.forEach(panel => {
      // Проверяем, находится ли позиция внутри панели
      const isInside = position.x >= panel.x && 
                       position.x <= panel.x + panel.width &&
                       position.y >= panel.y && 
                       position.y <= panel.y + panel.height;
      
      if (isInside) {
        nearestPanel = panel;
        return;
      }
      
      // Иначе считаем расстояние до центра панели
      const centerX = panel.x + panel.width / 2;
      const centerY = panel.y + panel.height / 2;
      const distance = Math.sqrt(
        Math.pow(position.x - centerX, 2) + Math.pow(position.y - centerY, 2)
      );
      
      if (distance < minDistance) {
        minDistance = distance;
        nearestPanel = panel;
      }
    });
    
    return nearestPanel;
  };

  // 2. Функция привязки к DIN рейке
  const snapToDinRail = (component, panel) => {
    // Базовая реализация
    const dinRailHeight = 35; // высота DIN рейки
    const topMargin = 50; // отступ сверху
    
    // Проверяем, попадает ли компонент на DIN рейку
    const rails = Math.floor((panel.height - topMargin) / (dinRailHeight * 2));
    
    for (let i = 0; i < rails; i++) {
      const railY = topMargin + i * (dinRailHeight * 2);
      if (component.y >= railY && component.y <= railY + dinRailHeight) {
        return {
          x: component.x,
          y: railY,
          dinRail: i + 1,
          snapped: true
        };
      }
    }
    
    // Если не попал на рейку, размещаем на первой рейке
    return {
      x: component.x,
      y: topMargin,
      dinRail: 1,
      snapped: true
    };
  };

  // 3. Функция уплотнения компонентов на панели
  const compactComponentsOnPanel = (components, panel) => {
    if (components.length === 0) return components;
    
    // Группируем компоненты по DIN-рейкам
    const rails = {};

    
    components.forEach(comp => {
      const railNum = comp.din_rail_number || 1;
      if (!rails[railNum]) {
        rails[railNum] = [];
      }
      rails[railNum].push(comp);
    });
  
    // Уплотняем каждую рейку
    const allCompacted = [];
  
    Object.keys(rails).forEach(railNum => {
      const railComponents = rails[railNum];
      const compacted = compactRail(panel, parseInt(railNum), railComponents, scale);
      allCompacted.push(...compacted);
    });
  
    return allCompacted;
  };

  // 4. Функция применения состояния из истории
  const applyHistoryState = (historyItem) => {
    if (!historyItem) return;
    
    switch (historyItem.action) {
      case 'add_component':
        if (historyItem.data.area === 'internal') {
          setInternalComponents(prev => 
            prev.filter(c => c.id !== historyItem.data.component.id)
          );
        } else {
          setDoorComponents(prev => 
            prev.filter(c => c.id !== historyItem.data.component.id)
          );
        }
        break;
        
      case 'copy_component':
        if (historyItem.data.component.area === 'internal') {
          setInternalComponents(prev => 
            prev.filter(c => c.id !== historyItem.data.component.id)
          );
        } else {
          setDoorComponents(prev => 
            prev.filter(c => c.id !== historyItem.data.component.id)
          );
        }
        break;
        
      case 'copy_panel':
        if (historyItem.data.area === 'internal') {
          setInternalPanels(prev => 
            prev.filter(p => p.id !== historyItem.data.panel.id)
          );
        } else {
          setDoorPanels(prev => 
            prev.filter(p => p.id !== historyItem.data.panel.id)
          );
        }
        break;
        
      case 'compact_din_rails':
        console.log('Восстановление после уплотнения');
        break;
    }
  };

  // 5. Функция загрузки конфигурации из мастера
  const loadMasterConfiguration = async (configId) => {
    try {
      setLoading(true);
      // TODO: Реализовать API запрос для загрузки конфигурации мастера
      console.log('Загрузка конфигурации мастера:', configId);
      loadTestData(); // Пока используем тестовые данные
    } catch (error) {
      console.error('Ошибка загрузки конфигурации:', error);
      setError(`Ошибка загрузки конфигурации: ${error.message}`);
      loadTestData();
    } finally {
      setLoading(false);
    }
  };

  // Обработка добавления компонента
  const handleDropComponent = useCallback((area, position, component) => {
    console.log('Drop в область:', area, position, component);
    
    // Находим ближайшую панель
    const panels = area === 'internal' ? internalPanels : doorPanels;
    const nearestPanel = findNearestPanel(panels, position);
    
    if (!nearestPanel) {
      console.warn('Нет подходящей панели для размещения компонента');
      return;
    }
    
    const newComponent = {
      id: `comp-${Date.now()}`,
      panelId: nearestPanel.id,
      name: component.name,
      article: component.article,
      x: position.x - nearestPanel.x,
      y: position.y - nearestPanel.y,
      width: component.width_mm || 18,
      height: component.height_mm || 90,
      svg_url: component.svg_url,
      area: area,
      properties: {
        manufacturer: component.manufacturer,
        rated_current: component.rated_current,
        price: component.price,
        ...component.properties
      }
    };
    
    // Автоматическая привязка к DIN рейке
    const snapped = DinRailSystem.snapComponent(
      newComponent, 
      nearestPanel, 
      newComponent.x, 
      newComponent.y, 
      scale, 
      area === 'internal' ? internalComponents : doorComponents
    );
    if (snapped.snapped) {
      newComponent.x = snapped.x;
      newComponent.y = snapped.y;
      newComponent.din_rail_number = snapped.dinRail;
    }
    
    // Добавляем в соответствующую область
    if (area === 'internal') {
      setInternalComponents(prev => [...prev, newComponent]);
    } else {
      setDoorComponents(prev => [...prev, newComponent]);
    }
    
    // Сохраняем в историю
    saveToHistory('add_component', { component: newComponent, area });
  }, [internalPanels, doorPanels]);

  // Копирование компонента между областями
  const copyComponentToArea = useCallback((component, targetArea) => {
    const newComponent = {
      ...component,
      id: `comp-copy-${Date.now()}`,
      area: targetArea,
      x: component.x + 20, // Сдвигаем немного
      y: component.y + 20
    };
    
    if (targetArea === 'internal') {
      setInternalComponents(prev => [...prev, newComponent]);
    } else {
      setDoorComponents(prev => [...prev, newComponent]);
    }
    
    saveToHistory('copy_component', { component: newComponent });
  }, []);

  // Копирование панели
  const copyPanel = useCallback((panel, area) => {
    const newPanel = {
      ...panel,
      id: `${panel.id}-copy-${Date.now()}`,
      x: panel.x + panel.width + 50 // Сдвигаем вправо
    };
    
    if (area === 'internal') {
      setInternalPanels(prev => [...prev, newPanel]);
    } else {
      setDoorPanels(prev => [...prev, newPanel]);
    }
    
    saveToHistory('copy_panel', { panel: newPanel, area });
  }, []);

  // Уплотнение DIN реек
  const compactDinRails = useCallback((area) => {
    const panels = area === 'internal' ? internalPanels : doorPanels;
    const components = area === 'internal' ? internalComponents : doorComponents;
    
    panels.forEach(panel => {
      const panelComponents = components.filter(c => c.panelId === panel.id);
      const compacted = compactComponentsOnPanel(panelComponents, panel);
      
      // Обновляем компоненты
      if (area === 'internal') {
        setInternalComponents(prev => 
          prev.map(c => 
            c.panelId === panel.id 
              ? compacted.find(cc => cc.id === c.id) || c 
              : c
          )
        );
      } else {
        setDoorComponents(prev => 
          prev.map(c => 
            c.panelId === panel.id 
              ? compacted.find(cc => cc.id === c.id) || c 
              : c
          )
        );
      }
    });
    
    saveToHistory('compact_din_rails', { area });
  }, [internalPanels, doorPanels, internalComponents, doorComponents, scale]);

  // Экспорт в Excel
  const exportToExcel = useCallback(async () => {
    try {
      const allComponents = [...internalComponents, ...doorComponents];
      
      // TODO: Реализовать реальный API запрос
      console.log('Экспорт данных:', {
        components: allComponents,
        panels: [...internalPanels, ...doorPanels]
      });
      
      // Временная реализация для тестирования
      const dataStr = JSON.stringify({
        components: allComponents,
        panels: [...internalPanels, ...doorPanels],
        exportDate: new Date().toISOString()
      }, null, 2);
      
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = window.URL.createObjectURL(dataBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `конфигурация-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
    } catch (error) {
      console.error('Ошибка экспорта:', error);
      setError(`Ошибка экспорта: ${error.message}`);
    }
  }, [internalComponents, doorComponents, internalPanels, doorPanels]);

  // Сохранение в историю
  const saveToHistory = (action, data) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push({ action, data, timestamp: Date.now() });
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  // Undo/Redo
  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(prev => prev - 1);
      applyHistoryState(history[historyIndex - 1]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(prev => prev + 1);
      applyHistoryState(history[historyIndex + 1]);
    }
  };

  // Увеличение/уменьшение масштаба
  const handleZoomIn = () => {
    setScale(prev => Math.min(prev * 1.2, 0.5));
  };

  const handleZoomOut = () => {
    setScale(prev => Math.max(prev / 1.2, 0.05));
  };

  if (loading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <CircularProgress />
        <Typography sx={{ mt: 2 }}>Загрузка DualView2DVisualizer...</Typography>
      </Box>
    );
  }

  return (
    <DndProvider backend={HTML5Backend}>
      <Box className="dual-view-container">
        {error && (
          <Alert severity="error" sx={{ mb: 2, width: '100%' }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}
        
        {/* Левая панель - компоненты */}
        <Box className="palette-sidebar">
          <EnhancedComponentPalette />
        </Box>
        
        {/* Основная область */}
        <Box className="main-workspace">
          {/* Панель инструментов */}
          <Paper elevation={2} className="toolbar">
            <Box className="toolbar-content">
              <ToggleButtonGroup
                value={activeArea}
                exclusive
                onChange={(e, newArea) => newArea && setActiveArea(newArea)}
                size="small"
              >
                <ToggleButton value="internal">
                  <ViewStream fontSize="small" />
                  <Typography variant="caption" sx={{ ml: 1 }}>
                    Внутренняя компоновка
                  </Typography>
                </ToggleButton>
                <ToggleButton value="door">
                  <ViewSidebar fontSize="small" />
                  <Typography variant="caption" sx={{ ml: 1 }}>
                    Дверная компоновка
                  </Typography>
                </ToggleButton>
              </ToggleButtonGroup>
              
              <Divider orientation="vertical" flexItem sx={{ mx: 2 }} />
              
              <Tooltip title="Копировать выделенное">
                <IconButton 
                  size="small" 
                  disabled={!selectedComponent}
                  onClick={() => copyComponentToArea(selectedComponent, activeArea)}
                >
                  <ContentCopy fontSize="small" />
                </IconButton>
              </Tooltip>
              
              <Tooltip title="Уплотнить DIN рейки">
                <IconButton size="small" onClick={() => compactDinRails(activeArea)}>
                  <Compress fontSize="small" />
                </IconButton>
              </Tooltip>
              
              <Tooltip title="Сетка">
                <IconButton size="small">
                  <GridOn fontSize="small" />
                </IconButton>
              </Tooltip>
              
              <Divider orientation="vertical" flexItem sx={{ mx: 2 }} />
              
              <Tooltip title="Отменить">
                <IconButton size="small" onClick={handleUndo} disabled={historyIndex <= 0}>
                  <Undo fontSize="small" />
                </IconButton>
              </Tooltip>
              
              <Tooltip title="Повторить">
                <IconButton size="small" onClick={handleRedo} disabled={historyIndex >= history.length - 1}>
                  <Redo fontSize="small" />
                </IconButton>
              </Tooltip>
              
              <Divider orientation="vertical" flexItem sx={{ mx: 2 }} />
              
              <Tooltip title="Увеличить">
                <IconButton size="small" onClick={handleZoomIn}>
                  <ZoomIn fontSize="small" />
                </IconButton>
              </Tooltip>
              
              <Tooltip title="Уменьшить">
                <IconButton size="small" onClick={handleZoomOut}>
                  <ZoomOut fontSize="small" />
                </IconButton>
              </Tooltip>
              
              <Typography variant="caption" sx={{ mx: 1 }}>
                {Math.round(scale * 100)}%
              </Typography>
              
              <Divider orientation="vertical" flexItem sx={{ mx: 2 }} />
              
              <Button
                variant="contained"
                size="small"
                startIcon={<Download />}
                onClick={exportToExcel}
                sx={{ ml: 'auto' }}
              >
                Экспорт
              </Button>
            </Box>
          </Paper>
          
          {/* Две области компоновки */}
          <Box className="view-areas-container">
            <AssemblyArea
              type="internal"
              title="Внутренняя компоновка"
    	      panels={internalPanels}
              components={internalComponents}
              scale={scale}
              onDrop={handleDropComponent}
              onComponentClick={setSelectedComponent}
            />
            
            <AssemblyArea
              type="door"
              title="Дверная компоновка"
              panels={doorPanels}
              components={doorComponents}
              scale={scale}
              onDrop={handleDropComponent}
              onComponentClick={setSelectedComponent}
            />
          </Box>
        </Box>
        
        {/* Правая панель - свойства */}
        <Box className="properties-sidebar">
          <ComponentPropertiesPanel
            component={selectedComponent}
            onPropertiesChange={(properties) => {
              // Обновляем свойства компонента
              const updateComponents = (setter) => 
                setter(prev => prev.map(c => 
                  c.id === selectedComponent.id 
                    ? { ...c, properties: { ...c.properties, ...properties } } 
                    : c
                ));
              
              if (selectedComponent.area === 'internal') {
                updateComponents(setInternalComponents);
              } else {
                updateComponents(setDoorComponents);
              }
              
              saveToHistory('update_component', { 
                componentId: selectedComponent.id, 
                properties 
              });
            }}
            onDelete={() => {
              if (selectedComponent.area === 'internal') {
                setInternalComponents(prev => 
                  prev.filter(c => c.id !== selectedComponent.id)
                );
              } else {
                setDoorComponents(prev => 
                  prev.filter(c => c.id !== selectedComponent.id)
                );
              }
              setSelectedComponent(null);
              saveToHistory('delete_component', { component: selectedComponent });
            }}
          />
        </Box>
      </Box>
    </DndProvider>
  );
};

export default DualView2DVisualizer;