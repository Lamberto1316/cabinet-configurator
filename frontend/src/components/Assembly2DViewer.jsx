// frontend/src/components/Assembly2DViewer.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Stage, Layer, Rect, Text, Group, Line, Circle, Image as KonvaImage } from 'react-konva';
import { 
  Box, 
  Typography, 
  Paper, 
  Button, 
  Chip,
  CircularProgress,
  Alert,
  Snackbar,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Tooltip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField
} from '@mui/material';
import { 
  ZoomIn, 
  ZoomOut, 
  GridOn,
  GridOff,
  SwapHoriz,
  Compress,
  Straighten,
  Add,
  Delete,
  Info
} from '@mui/icons-material';
import cabinetApi from '../api/cabinetApi';
import ComponentPalette from './ComponentPalette/ComponentPalette';
import { DndProvider, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';

// Компонент для Drop зоны на панели
const PanelDropZone = ({ panel, onDropComponent, scale }) => {
  const [{ isOver }, drop] = useDrop({
    accept: 'COMPONENT',
    drop: (item, monitor) => {
      const offset = monitor.getClientOffset();
      if (offset && panel.ref) {
        const stage = panel.ref.getStage();
        const pos = stage.getPointerPosition();
        
        // Преобразуем экранные координаты в реальные относительно панели
        const panelPos = panel.ref.getAbsolutePosition();
        const relativeX = (pos.x - panelPos.x) / scale;
        const relativeY = (pos.y - panelPos.y) / scale;
        
        onDropComponent(panel.id, { x: relativeX, y: relativeY }, item);
        return { name: panel.name };
      }
    },
    collect: (monitor) => ({
      isOver: !!monitor.isOver()
    })
  });

  return (
    <Rect
      ref={drop}
      width={panel.width * scale}
      height={panel.height * scale}
      fill={isOver ? 'rgba(100, 255, 100, 0.1)' : 'transparent'}
      stroke={isOver ? '#4caf50' : 'transparent'}
      strokeWidth={2}
      dash={[5, 5]}
    />
  );
};

// Компонент для отображения добавленных компонентов
const AddedComponent = ({ component, panel, scale, onDelete }) => {
  const [image, setImage] = useState(null);
  
  // Загружаем SVG как изображение
  useEffect(() => {
    if (component.svg_url) {
      const img = new window.Image();
      img.src = component.svg_url;
      img.onload = () => {
        setImage(img);
      };
      img.onerror = () => {
        console.warn('Не удалось загрузить SVG:', component.svg_url);
      };
    }
  }, [component.svg_url]);

  const handleClick = () => {
    if (window.confirm(`Удалить компонент "${component.name}"?`)) {
      onDelete(component.id);
    }
  };

  return (
    <Group
      x={panel.x * scale + component.x * scale}
      y={panel.y * scale + component.y * scale}
      onClick={handleClick}
      onTap={handleClick}
    >
      {/* Фон компонента */}
      <Rect
        width={component.width * scale}
        height={component.height * scale}
        fill="rgba(255, 255, 255, 0.9)"
        stroke="#1976d2"
        strokeWidth={1}
        cornerRadius={2}
        shadowColor="rgba(0,0,0,0.2)"
        shadowBlur={3}
        shadowOffset={{ x: 1, y: 1 }}
      />
      
      {/* SVG изображение */}
      {image && (
        <KonvaImage
          image={image}
          width={component.width * scale * 0.8}
          height={component.height * scale * 0.8}
          x={component.width * scale * 0.1}
          y={component.height * scale * 0.1}
        />
      )}
      
      {/* Название компонента */}
      <Text
        x={component.width * scale / 2}
        y={component.height * scale - 15}
        text={component.name}
        fontSize={10}
        fill="#1976d2"
        align="center"
        width={component.width * scale - 10}
        ellipsis={true}
      />
      
      {/* Крестик для удаления */}
      <Group
        x={component.width * scale - 12}
        y={2}
        onClick={handleClick}
      >
        <Circle
          radius={6}
          fill="#f44336"
        />
        <Text
          text="×"
          fontSize={10}
          fill="white"
          x={-3}
          y={-5}
        />
      </Group>
    </Group>
  );
};

const Assembly2DViewer = ({ assemblyId }) => {
  const [assembly, setAssembly] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cabinets, setCabinets] = useState([]);
  const [scale, setScale] = useState(0.1);
  const [error, setError] = useState(null);
  const [draggingCabinet, setDraggingCabinet] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [swapCandidate, setSwapCandidate] = useState(null);
  const [originalPositions, setOriginalPositions] = useState({});
  
  // Состояние для управления
  const [gridEnabled, setGridEnabled] = useState(true);
  const [gridSize, setGridSize] = useState(100);
  const [autoSwapEnabled, setAutoSwapEnabled] = useState(true);
  const [showDimensions, setShowDimensions] = useState(true);
  
  // Состояние для компонентов
  const [addedComponents, setAddedComponents] = useState([]);
  const [showComponentDialog, setShowComponentDialog] = useState(false);
  const [selectedPanel, setSelectedPanel] = useState(null);
  const [selectedPosition, setSelectedPosition] = useState({ x: 0, y: 0 });
  
  const stageRef = useRef(null);
  const panelRefs = useRef({});

  // Константы
  const CABINET_WIDTH = 600;
  const CABINET_HEIGHT = 1800;
  const MIN_SPACING = 50;

  // Границы сборки
  const BOUNDARIES = {
    minX: 0,
    minY: 0,
    maxX: 5000,
    maxY: 3000
  };

  // Координаты для отрисовки
  const stageWidth = 1200;
  const stageHeight = 600;
  const baseX = 80;
  const baseY = 30;

  // Загрузка данных
  useEffect(() => {
    const loadAssemblyData = async () => {
      try {
        setLoading(true);
        const response = await cabinetApi.getAssemblyById(assemblyId);
        setAssembly(response.data);
        
        if (response.data.cabinet_configurations) {
          const mappedCabinets = response.data.cabinet_configurations.map((cabinet, idx) => ({
            id: cabinet.id,
            name: cabinet.name || `Шкаф ${idx + 1}`,
            x: idx * (CABINET_WIDTH + MIN_SPACING),
            y: 0,
            width: CABINET_WIDTH,
            height: CABINET_HEIGHT,
            data: cabinet
          }));
          
          setCabinets(mappedCabinets);
          const positions = {};
          mappedCabinets.forEach(cabinet => {
            positions[cabinet.id] = cabinet.x;
          });
          setOriginalPositions(positions);
        }
      } catch (error) {
        setError(`Ошибка загрузки: ${error.message}`);
      } finally {
        setLoading(false);
      }
    };

    if (assemblyId) loadAssemblyData();
  }, [assemblyId]);

  // Загрузка добавленных компонентов
  const loadAddedComponents = async () => {
    try {
      // TODO: Добавить API для загрузки компонентов с панелей
      // Пока используем mock данные
      const mockComponents = [
        {
          id: 'comp1',
          panelId: cabinets[0]?.id,
          componentId: 'test-comp',
          name: 'Авт. выкл. 16A',
          article: 'ABB-S201',
          x: 100,
          y: 100,
          width: 18,
          height: 90,
          svg_url: '/api/dwg-templates/components/circuit_breakers/OptiDin ВМ63 - 1 полюс.svg',
          price: 1450
        }
      ];
      setAddedComponents(mockComponents);
    } catch (error) {
      console.error('Ошибка загрузки компонентов:', error);
    }
  };

  useEffect(() => {
    if (cabinets.length > 0) {
      loadAddedComponents();
    }
  }, [cabinets]);

  // Функция привязки к сетке
  const snapToGrid = (value) => {
    if (!gridEnabled) return value;
    return Math.round(value / gridSize) * gridSize;
  };

  // Расчет центра панели
  const getCabinetCenter = (cabinet) => {
    return cabinet.x + cabinet.width / 2;
  };

  // Проверка пересечения центра
  const checkCenterCrossed = (draggingCabinet, targetCabinet, currentX) => {
    const draggingCenter = currentX + CABINET_WIDTH / 2;
    const targetCenter = getCabinetCenter(targetCabinet);
    const originalCenter = getCabinetCenter(draggingCabinet);
    
    if (originalCenter < targetCenter) {
      return draggingCenter > targetCenter;
    } else {
      return draggingCenter < targetCenter;
    }
  };

  // Конвертация координат
  const realToScreen = (realX) => baseX + realX * scale;
  const screenToReal = (screenX) => (screenX - baseX) / scale;

  // Обработка добавления компонента на панель
  const handleAddComponent = (panelId, position, component) => {
    console.log('Добавление компонента:', { panelId, position, component });
    
    const panel = cabinets.find(p => p.id === panelId);
    if (!panel) return;
    
    // Проверяем, помещается ли компонент
    if (position.x + component.width_mm > panel.width) {
      setError(`Компонент не помещается по ширине. Максимум: ${panel.width - position.x}мм`);
      return;
    }
    
    if (position.y + component.height_mm > panel.height) {
      setError(`Компонент не помещается по высоте. Максимум: ${panel.height - position.y}мм`);
      return;
    }
    
    const newComponent = {
      id: `comp_${Date.now()}`,
      panelId,
      componentId: component.id,
      name: component.name,
      article: component.article,
      x: snapToGrid(position.x),
      y: snapToGrid(position.y),
      width: component.width_mm,
      height: component.height_mm,
      svg_url: component.svg_url,
      svg_file: component.svg_file,
      price: component.price
    };
    
    setAddedComponents(prev => [...prev, newComponent]);
    setSuccessMessage(`Компонент "${component.name}" добавлен на панель`);
    setShowSuccess(true);
    
    // TODO: Сохранить в БД через API
    // saveComponentToPanel(newComponent);
  };

  // Удаление компонента
  const handleDeleteComponent = (componentId) => {
    setAddedComponents(prev => prev.filter(c => c.id !== componentId));
    setSuccessMessage('Компонент удален');
    setShowSuccess(true);
    
    // TODO: Удалить из БД
  };

  // Обновление позиции панели
  const updateCabinetPosition = async (cabinetId, newRealX, isSwapped = false, swapWithId = null) => {
    try {
      const draggingCabinet = cabinets.find(c => c.id === cabinetId);
      if (!draggingCabinet) return;

      let finalCabinets;
      
      if (isSwapped && swapWithId) {
        // ОБМЕН ПАНЕЛЯМИ
        const swapCabinet = cabinets.find(c => c.id === swapWithId);
        
        const newCabinets = [...cabinets];
        const draggedIndex = newCabinets.findIndex(c => c.id === cabinetId);
        const swapIndex = newCabinets.findIndex(c => c.id === swapWithId);
        
        const draggedX = newCabinets[draggedIndex].x;
        const swapX = newCabinets[swapIndex].x;
        
        newCabinets[draggedIndex] = { ...newCabinets[draggedIndex], x: swapX };
        newCabinets[swapIndex] = { ...newCabinets[swapIndex], x: draggedX };
        
        const sortedCabinets = [...newCabinets].sort((a, b) => a.x - b.x);
        finalCabinets = [];
        let currentX = BOUNDARIES.minX;
        
        sortedCabinets.forEach(cabinet => {
          finalCabinets.push({
            ...cabinet,
            x: currentX
          });
          currentX += cabinet.width + MIN_SPACING;
        });
        
        setSuccessMessage(`Панели "${draggingCabinet.name}" и "${swapCabinet.name}" поменялись местами`);
        
      } else {
        // ВОЗВРАТ В ИСХОДНОЕ ПОЛОЖЕНИЕ
        finalCabinets = [...cabinets];
        setSuccessMessage(`Панель "${draggingCabinet.name}" возвращена в исходное положение`);
      }
      
      if (finalCabinets.length > 0) {
        const lastCabinet = finalCabinets[finalCabinets.length - 1];
        if (lastCabinet.x + lastCabinet.width > BOUNDARIES.maxX) {
          throw new Error(`Недостаточно места. Максимум: ${BOUNDARIES.maxX}мм`);
        }
        
        const savePromises = finalCabinets.map(cabinet => 
          cabinetApi.updateCabinetPosition(assemblyId, cabinet.id, {
            x: cabinet.x,
            y: 0,
            rotation: 0
          })
        );
        
        await Promise.all(savePromises);
        
        setCabinets(finalCabinets);
        const newPositions = {};
        finalCabinets.forEach(cabinet => {
          newPositions[cabinet.id] = cabinet.x;
        });
        setOriginalPositions(newPositions);
        setShowSuccess(true);
      }
      
    } catch (error) {
      console.error('❌ Ошибка сохранения:', error);
      setError(`Ошибка: ${error.response?.data?.detail || error.message}`);
    }
  };

  // Обработчики Drag&Drop для панелей
  const handleDragStart = (cabinet, e) => {
    setDraggingCabinet(cabinet);
    setSwapCandidate(null);
    
    setOriginalPositions(prev => ({
      ...prev,
      [cabinet.id]: cabinet.x
    }));
    
    e.target.setAttrs({
      shadowOffset: { x: 10, y: 10 },
      shadowBlur: 15,
      shadowOpacity: 0.5
    });
  };

  const handleDragMove = (cabinet, e) => {
    const node = e.target;
    const newScreenX = node.x();
    const newRealX = screenToReal(newScreenX);
    
    if (autoSwapEnabled) {
      const otherCabinets = cabinets.filter(c => c.id !== cabinet.id);
      let candidate = null;
      
      otherCabinets.forEach(otherCabinet => {
        if (checkCenterCrossed(cabinet, otherCabinet, newRealX)) {
          candidate = otherCabinet;
        }
      });
      
      if (candidate && candidate.id !== swapCandidate?.id) {
        setSwapCandidate(candidate);
      } else if (!candidate && swapCandidate) {
        setSwapCandidate(null);
      }
    }
  };

  const handleDragEnd = (cabinet, e) => {
    const node = e.target;
    
    node.setAttrs({
      shadowOffset: { x: 2, y: 2 },
      shadowBlur: 5,
      shadowOpacity: 0.3
    });
    
    node.position({ x: realToScreen(cabinet.x), y: baseY });
    
    if (swapCandidate) {
      updateCabinetPosition(cabinet.id, cabinet.x, true, swapCandidate.id);
    } else {
      updateCabinetPosition(cabinet.id, cabinet.x, false);
    }
    
    setDraggingCabinet(null);
    setSwapCandidate(null);
  };

  const handleZoomIn = () => setScale(prev => Math.min(prev * 1.2, 0.5));
  const handleZoomOut = () => setScale(prev => Math.max(prev / 1.2, 0.05));

  // Уплотнение ряда
  const handleCompactLayout = async () => {
    try {
      const allCabinets = [...cabinets].sort((a, b) => a.x - b.x);
      const compacted = [];
      let currentX = BOUNDARIES.minX;
      
      allCabinets.forEach(cabinet => {
        compacted.push({
          ...cabinet,
          x: currentX
        });
        currentX += cabinet.width + MIN_SPACING;
      });
      
      const savePromises = compacted.map(cabinet => 
        cabinetApi.updateCabinetPosition(assemblyId, cabinet.id, {
          x: cabinet.x,
          y: 0,
          rotation: 0
        })
      );
      
      await Promise.all(savePromises);
      setCabinets(compacted);
      const newPositions = {};
      compacted.forEach(cabinet => {
        newPositions[cabinet.id] = cabinet.x;
      });
      setOriginalPositions(newPositions);
      setSuccessMessage('Все панели уплотнены в ряд');
      setShowSuccess(true);
    } catch (error) {
      setError(`Ошибка уплотнения: ${error.message}`);
    }
  };

  // Отрисовка размерных шкал
  const renderDimensionScales = () => {
    const scales = [];
    
    // Горизонтальная шкала
    const step = 500;
    for (let i = 0; i <= BOUNDARIES.maxX; i += step) {
      const x = realToScreen(i);
      scales.push(
        <Line
          key={`h-scale-${i}`}
          points={[x, baseY - 15, x, baseY - 5]}
          stroke="#666"
          strokeWidth={1}
        />
      );
      scales.push(
        <Text
          key={`h-label-${i}`}
          x={x}
          y={baseY - 25}
          text={`${i}мм`}
          fontSize={10}
          fill="#666"
          align="center"
        />
      );
    }
    
    scales.push(
      <Line
        key="h-line-main"
        points={[realToScreen(0), baseY - 10, realToScreen(BOUNDARIES.maxX), baseY - 10]}
        stroke="#666"
        strokeWidth={1}
      />
    );
    
    // Вертикальная шкала
    const vStep = 500;
    for (let i = 0; i <= CABINET_HEIGHT; i += vStep) {
      const y = baseY + i * scale;
      scales.push(
        <Line
          key={`v-scale-${i}`}
          points={[baseX - 15, y, baseX - 5, y]}
          stroke="#666"
          strokeWidth={1}
        />
      );
      scales.push(
        <Text
          key={`v-label-${i}`}
          x={baseX - 20}
          y={y}
          text={`${i}мм`}
          fontSize={10}
          fill="#666"
          align="right"
          verticalAlign="middle"
        />
      );
    }
    
    scales.push(
      <Line
        key="v-line-main"
        points={[baseX - 10, baseY, baseX - 10, baseY + CABINET_HEIGHT * scale]}
        stroke="#666"
        strokeWidth={1}
      />
    );
    
    return scales;
  };

  if (loading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <CircularProgress />
        <Typography sx={{ mt: 2 }}>Загрузка 2D-визуализации...</Typography>
      </Box>
    );
  }

  return (
    <DndProvider backend={HTML5Backend}>
      <Box sx={{ display: 'flex', height: 'calc(100vh - 100px)' }}>
        {/* Левая панель - выбор компонентов */}
        <Box sx={{ width: 350, borderRight: '1px solid #e0e0e0' }}>
          <ComponentPalette />
        </Box>
        
        {/* Основная область */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <Paper elevation={2} sx={{ p: 2, mb: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">
                2D-визуализация сборки панелей
                {assembly?.name && `: ${assembly.name}`}
              </Typography>
              <Box>
                <Button size="small" onClick={handleZoomOut}><ZoomOut /></Button>
                <Chip label={`${(scale * 100).toFixed(0)}%`} size="small" sx={{ mx: 1 }} />
                <Button size="small" onClick={handleZoomIn}><ZoomIn /></Button>
              </Box>
            </Box>

            {/* Панель управления */}
            <Box sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 2,
              mb: 2,
              p: 1.5,
              bgcolor: 'rgba(25, 118, 210, 0.05)',
              borderRadius: 1
            }}>
              <Tooltip title="Привязка к сетке">
                <IconButton size="small" onClick={() => setGridEnabled(!gridEnabled)}>
                  {gridEnabled ? <GridOn color="primary" /> : <GridOff />}
                </IconButton>
              </Tooltip>
              
              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel>Сетка</InputLabel>
                <Select 
                  value={gridSize} 
                  label="Сетка" 
                  onChange={(e) => setGridSize(e.target.value)}
                  disabled={!gridEnabled}
                >
                  <MenuItem value={50}>50 мм</MenuItem>
                  <MenuItem value={100}>100 мм</MenuItem>
                  <MenuItem value={200}>200 мм</MenuItem>
                </Select>
              </FormControl>
              
              <Tooltip title="Автоматический обмен">
                <IconButton size="small" onClick={() => setAutoSwapEnabled(!autoSwapEnabled)}>
                  <SwapHoriz color={autoSwapEnabled ? "primary" : "inherit"} />
                </IconButton>
              </Tooltip>
              
              <Tooltip title="Размерные шкалы">
                <IconButton size="small" onClick={() => setShowDimensions(!showDimensions)}>
                  <Straighten color={showDimensions ? "primary" : "inherit"} />
                </IconButton>
              </Tooltip>
              
              <Chip 
                size="small"
                label={`Обмен: ${autoSwapEnabled ? 'ВКЛ' : 'ВЫКЛ'}`}
                color={autoSwapEnabled ? "primary" : "default"}
                variant="outlined"
              />
              
              <Button
                size="small"
                variant="outlined"
                startIcon={<Compress />}
                onClick={handleCompactLayout}
              >
                Уплотнить
              </Button>
            </Box>

            {error && (
              <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
                {error}
              </Alert>
            )}

            {cabinets.length === 0 ? (
              <Alert severity="info">
                В сборке нет панелей. Добавьте первую панель.
              </Alert>
            ) : (
              <>
                <Box sx={{ 
                  border: '2px solid #e0e0e0', 
                  borderRadius: 1, 
                  overflow: 'auto',
                  backgroundColor: '#fafafa',
                  p: 1,
                  position: 'relative'
                }}>
                  {/* Индикаторы */}
                  {draggingCabinet && swapCandidate && (
                    <Box sx={{
                      position: 'absolute',
                      top: 10,
                      left: 10,
                      bgcolor: 'rgba(76, 175, 80, 0.9)',
                      color: 'white',
                      px: 2,
                      py: 1,
                      borderRadius: 1,
                      zIndex: 1000
                    }}>
                      <Typography variant="caption">
                        Отпустите для обмена с: {swapCandidate.name}
                      </Typography>
                    </Box>
                  )}
                  
                  {draggingCabinet && !swapCandidate && (
                    <Box sx={{
                      position: 'absolute',
                      top: 10,
                      left: 10,
                      bgcolor: 'rgba(25, 118, 210, 0.9)',
                      color: 'white',
                      px: 2,
                      py: 1,
                      borderRadius: 1,
                      zIndex: 1000
                    }}>
                      <Typography variant="caption">
                        Перетаскивание: {draggingCabinet.name} (подведите к центру другой панели для обмена)
                      </Typography>
                    </Box>
                  )}
                  
                  <Stage 
                    width={stageWidth} 
                    height={stageHeight} 
                    ref={stageRef}
                    style={{ backgroundColor: '#f8f8f8' }}
                  >
                    <Layer>
                      {/* Сетка */}
                      {gridEnabled && (
                        <>
                          {Array.from({ length: Math.ceil(stageWidth / (gridSize * scale)) + 1 }).map((_, i) => (
                            <Line
                              key={`grid-v-${i}`}
                              points={[i * gridSize * scale, 0, i * gridSize * scale, stageHeight]}
                              stroke="#1976d2"
                              strokeWidth={0.5}
                              opacity={0.15}
                            />
                          ))}
                          
                          {Array.from({ length: Math.ceil(stageHeight / (gridSize * scale)) + 1 }).map((_, i) => (
                            <Line
                              key={`grid-h-${i}`}
                              points={[0, i * gridSize * scale, stageWidth, i * gridSize * scale]}
                              stroke="#1976d2"
                              strokeWidth={0.5}
                              opacity={0.15}
                            />
                          ))}
                        </>
                      )}
                      
                      {/* Размерные шкалы */}
                      {showDimensions && renderDimensionScales()}
                      
                      {/* Границы сборки */}
                      <Rect
                        x={realToScreen(BOUNDARIES.minX)}
                        y={baseY}
                        width={BOUNDARIES.maxX * scale}
                        height={CABINET_HEIGHT * scale}
                        stroke="#90a4ae"
                        strokeWidth={2}
                        dash={[10, 5]}
                        fill="transparent"
                      />
                      
                      {/* Панели */}
                      {cabinets.map((cabinet, index) => {
                        const screenX = realToScreen(cabinet.x);
                        const screenY = baseY;
                        const screenWidth = CABINET_WIDTH * scale;
                        const screenHeight = CABINET_HEIGHT * scale;
                        
                        const isDragging = draggingCabinet?.id === cabinet.id;
                        const isSwapCandidate = swapCandidate?.id === cabinet.id;
                        
                        return (
                          <Group
                            key={cabinet.id}
                            x={screenX}
                            y={screenY}
                            draggable={true}
                            dragBoundFunc={(pos) => {
                              const minScreenX = realToScreen(BOUNDARIES.minX);
                              const maxScreenX = realToScreen(BOUNDARIES.maxX - CABINET_WIDTH);
                              const boundedX = Math.max(minScreenX, Math.min(maxScreenX, pos.x));
                              return { x: boundedX, y: screenY };
                            }}
                            onDragStart={(e) => handleDragStart(cabinet, e)}
                            onDragMove={(e) => handleDragMove(cabinet, e)}
                            onDragEnd={(e) => handleDragEnd(cabinet, e)}
                            ref={(ref) => {
                              if (ref) {
                                panelRefs.current[cabinet.id] = ref;
                              }
                            }}
                          >
                            {/* Панель */}
                            <Rect
                              width={screenWidth}
                              height={screenHeight}
                              fill={
                                isDragging ? "rgba(187, 222, 251, 0.8)" : 
                                isSwapCandidate ? "rgba(200, 230, 201, 0.8)" : "#e3f2fd"
                              }
                              stroke={
                                isDragging ? "#1565c0" : 
                                isSwapCandidate ? "#4caf50" : "#1976d2"
                              }
                              strokeWidth={isDragging || isSwapCandidate ? 3 : 2}
                              cornerRadius={4}
                              shadowColor="rgba(0,0,0,0.2)"
                              shadowBlur={5}
                              shadowOffset={{ x: 2, y: 2 }}
                              shadowOpacity={0.3}
                            />
                            
                            {/* Drop зона для компонентов */}
                            <PanelDropZone
                              panel={{
                                id: cabinet.id,
                                ref: panelRefs.current[cabinet.id],
                                width: CABINET_WIDTH,
                                height: CABINET_HEIGHT,
                                name: cabinet.name
                              }}
                              onDropComponent={handleAddComponent}
                              scale={scale}
                            />
                            
                            {/* Центр панели */}
                            <Circle
                              x={screenWidth/2}
                              y={screenHeight/2}
                              radius={4}
                              fill={isSwapCandidate ? "#4caf50" : "#1976d2"}
                              opacity={isDragging || isSwapCandidate ? 1 : 0.5}
                            />
                            
                            {/* Линия центра */}
                            <Line
                              points={[screenWidth/2, 0, screenWidth/2, screenHeight]}
                              stroke={isSwapCandidate ? "#4caf50" : "#1976d2"}
                              strokeWidth={1}
                              dash={[5, 5]}
                              opacity={isDragging || isSwapCandidate ? 0.8 : 0.3}
                            />
                            
                            <Text
                              x={screenWidth/2}
                              y={10}
                              text={`${index + 1}`}
                              fontSize={14}
                              fill={
                                isDragging ? "#0d47a1" : 
                                isSwapCandidate ? "#2e7d32" : "#1565c0"
                              }
                              align="center"
                              fontWeight="bold"
                            />
                            
                            <Text
                              x={screenWidth/2}
                              y={screenHeight/2 - 10}
                              text={cabinet.name}
                              fontSize={12}
                              fill={
                                isDragging ? "#0d47a1" : 
                                isSwapCandidate ? "#2e7d32" : "#1565c0"
                              }
                              align="center"
                              width={screenWidth - 20}
                            />
                            
                            <Text
                              x={screenWidth/2}
                              y={screenHeight - 40}
                              text={`X: ${cabinet.x}мм`}
                              fontSize={10}
                              fill="#666"
                              align="center"
                            />
                            
                            {isSwapCandidate && (
                              <Text
                                x={screenWidth/2}
                                y={screenHeight - 10}
                                text="Пересечение центра!"
                                fontSize={10}
                                fill="#2e7d32"
                                align="center"
                                fontWeight="bold"
                              />
                            )}
                          </Group>
                        );
                      })}
                      
                      {/* Добавленные компоненты */}
                      {addedComponents.map(component => {
                        const panel = cabinets.find(p => p.id === component.panelId);
                        if (!panel) return null;
                        
                        return (
                          <AddedComponent
                            key={component.id}
                            component={component}
                            panel={panel}
                            scale={scale}
                            onDelete={handleDeleteComponent}
                          />
                        );
                      })}
                    </Layer>
                  </Stage>
                </Box>
                
                {/* Информация */}
                <Box sx={{ mt: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="subtitle2">
                      Панели в сборке ({cabinets.length}):
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Компонентов на панелях: {addedComponents.length}
                    </Typography>
                  </Box>
                  
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                    {cabinets.map((cabinet, index) => (
                      <Chip
                        key={cabinet.id}
                        label={`${index + 1}. ${cabinet.name} (X:${cabinet.x}мм)`}
                        size="small"
                        variant="outlined"
                        icon={<Info />}
                        onClick={() => {
                          const comps = addedComponents.filter(c => c.panelId === cabinet.id);
                          alert(`На панели "${cabinet.name}" ${comps.length} компонентов`);
                        }}
                      />
                    ))}
                  </Box>
                  
                  <Alert severity="info" icon={<SwapHoriz />}>
                    <Typography variant="body2">
                      <strong>Инструкция:</strong><br/>
                      1. Перетащите компонент из левой панели на любую панель<br/>
                      2. Перетащите панель так, чтобы её центр пересек центр другой панели для обмена<br/>
                      3. Кликните на компоненте для удаления<br/>
                      4. Автообмен: <strong>{autoSwapEnabled ? 'ВКЛ' : 'ВЫКЛ'}</strong>
                    </Typography>
                  </Alert>
                </Box>
              </>
            )}
          </Paper>
        </Box>
      </Box>

      <Snackbar
        open={showSuccess}
        autoHideDuration={3000}
        onClose={() => setShowSuccess(false)}
        message={successMessage}
      />
    </DndProvider>
  );
};

export default Assembly2DViewer;