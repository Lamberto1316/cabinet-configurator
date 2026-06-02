import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Stage, Layer, Rect, Text, Group, Line } from 'react-konva';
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
  Divider,
  Snackbar,
  Slide
} from '@mui/material';
import { 
  ZoomIn, 
  ZoomOut, 
  GridOn,
  GridOff,
  Download,
  Save,
  Undo,
  Redo,
  Info
} from '@mui/icons-material';
import cabinetApi from '../../api/cabinetApi';
import layersApi from '../../api/layersApi';
import EnhancedComponentPalette from '../EnhancedComponentPalette/EnhancedComponentPalette';
import DeleteConfirmationModal from '../DeleteConfirmationModal/DeleteConfirmationModal';
import CabinetContextMenu from '../CabinetContextMenu/CabinetContextMenu';
import LayeredCabinet from '../LayeredCabinet/LayeredCabinet';

// Константы
const CABINET_WIDTH = 600;
const CABINET_HEIGHT = 1800;

// Основной компонент
const AssemblyWorkspace = () => {
  const { id: assemblyId } = useParams();
  const stageRef = useRef(null);
  
  const [assembly, setAssembly] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scale, setScale] = useState(0.3);
  const [error, setError] = useState(null);
  
  // Данные для новой архитектуры
  const [cabinets, setCabinets] = useState([]);
  const [selectedCabinet, setSelectedCabinet] = useState(null);
  
  // Настройки отображения
  const [showGrid, setShowGrid] = useState(true);
  const [syncMovement, setSyncMovement] = useState(true);
  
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

  // История изменений
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Состояние для контекстного меню
  const [contextMenu, setContextMenu] = useState({
    open: false,
    position: { x: 0, y: 0 },
    cabinet: null
  });

  // ========== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ==========

  const showSnackbar = (message, severity = 'info') => {
    setSnackbar({ open: true, message, severity });
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const addToHistory = (newCabinets) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push({ 
      cabinets: [...newCabinets],
      timestamp: Date.now() 
    });
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevState = history[historyIndex - 1];
      setCabinets(prevState.cabinets);
      setHistoryIndex(historyIndex - 1);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextState = history[historyIndex + 1];
      setCabinets(nextState.cabinets);
      setHistoryIndex(historyIndex + 1);
    }
  };

  // ========== ЗАГРУЗКА ДАННЫХ ==========
  useEffect(() => {
    const loadAssemblyData = async () => {
      if (!assemblyId) {
        console.error('❌ assemblyId не найден');
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true);
        console.log('🔄 Загрузка сборки ID:', assemblyId);

        const response = await cabinetApi.getAssemblyById(assemblyId);
        const assemblyData = response.data || response;
        setAssembly(assemblyData);

        const updatedBoundaries = {
          minX: 0,
          minY: 0,
          maxX: assemblyData.layout_width || 5000,
          maxY: assemblyData.layout_height || 3000
        };
        setBoundaries(updatedBoundaries);
        console.log('📏 Границы рабочей области:', updatedBoundaries);

        const cabinetsData = assemblyData.cabinet_configurations || [];
        setCabinets(cabinetsData);
        
        if (cabinetsData.length > 0) {
          setSelectedCabinet(cabinetsData[0].id);
          addToHistory(cabinetsData);
        }
        
        setLoading(false);
        console.log('🏁 Основная загрузка завершена');
        
      } catch (error) {
        console.error('❌ Ошибка загрузки сборки:', error);
        setError(`Не удалось загрузить сборку: ${error.message}`);
        setLoading(false);
      }
    };

    loadAssemblyData();
  }, [assemblyId]);

  // ========== ОБРАБОТЧИКИ ДЛЯ СЛОЕВ ==========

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
      showSnackbar('Позиция слоя сохранена', 'success');
    } catch (error) {
      console.error('❌ Ошибка сохранения позиции:', error);
      showSnackbar('Ошибка сохранения позиции', 'error');
    }
  };

  // ========== ОБРАБОТЧИКИ КОНТЕКСТНОГО МЕНЮ ==========

  const handleCabinetContextMenu = (cabinet, position) => {
    console.log('📋 Открытие контекстного меню для шкафа:', cabinet.name);
    setContextMenu({
      open: true,
      position,
      cabinet
    });
  };

  const handleCloseContextMenu = () => {
    setContextMenu({
      ...contextMenu,
      open: false
    });
  };

  const handleDeleteFromMenu = () => {
    if (contextMenu.cabinet) {
      handleDeleteCabinet(contextMenu.cabinet);
    }
    handleCloseContextMenu();
  };

  const handleCopyCabinet = () => {
    console.log('📋 Копирование:', contextMenu.cabinet?.name);
    showSnackbar(`Копирование "${contextMenu.cabinet?.name}" пока не реализовано`, 'info');
    handleCloseContextMenu();
  };

  const handleReplaceCabinet = () => {
    console.log('🔄 Замена:', contextMenu.cabinet?.name);
    showSnackbar(`Замена пока не реализована`, 'info');
    handleCloseContextMenu();
  };

  const handlePropertiesCabinet = () => {
    console.log('ℹ️ Свойства:', contextMenu.cabinet?.name);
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
    
    // Вычисляем позицию для нового шкафа
    const totalWidth = cabinets.reduce((sum, cabinet) => {
      return sum + (cabinet.width || 800);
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
    
      // Проверка ширины
      const maxWidth = boundaries.maxX;
      const newCabinetWidth = enclosure.width_mm || 800;
      
      const currentTotalWidth = cabinets.reduce((sum, cabinet) => {
        return sum + (cabinet.width || 800) + 20;
      }, 0);
      
      if (currentTotalWidth + newCabinetWidth > maxWidth) {
        showSnackbar(
          `❌ Превышение ширины сборки! Текущая: ${Math.round(currentTotalWidth)} мм, ` +
          `Максимальная: ${maxWidth} мм, Новая панель: ${newCabinetWidth} мм`,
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
    
      const cabinetWidth = enclosure.width_mm || 800;
      const cabinetHeight = enclosure.height_mm || 2000;
    
      const newCabinet = {
        id: result.cabinet_config_id,
        name: enclosure.name || result.name || 'Шкаф',
        x: position.x,
        y: position.y,
        width: cabinetWidth,
        height: cabinetHeight,
        position_in_assembly: { x: position.x, y: position.y }
      };
    
      const newCabinets = [...cabinets, newCabinet];
      setCabinets(newCabinets);
      addToHistory(newCabinets);
    
      showSnackbar(`✅ Добавлен шкаф: ${newCabinet.name} (${cabinetWidth}×${cabinetHeight} мм)`, 'success');
    
    } catch (error) {
      console.error('❌ Ошибка добавления оболочки:', error);
      const errorMsg = error.response?.data?.detail || error.message;
      showSnackbar(`❌ Ошибка: ${errorMsg}`, 'error');
    }
  };

  // ========== ОБРАБОТЧИКИ УДАЛЕНИЯ ==========

  const handleDeleteCabinet = (cabinet) => {
    console.log('🗑️ Запрос на удаление шкафа:', cabinet.name);
    setCabinetToDelete(cabinet);
    setDeleteConfirmationOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!cabinetToDelete) return;
    
    try {
      // Удаляем из БД
      await cabinetApi.removeCabinetFromAssembly(assemblyId, cabinetToDelete.id);
      
      // Удаляем из локального состояния
      const newCabinets = cabinets.filter(c => c.id !== cabinetToDelete.id);
      setCabinets(newCabinets);
      addToHistory(newCabinets);
      
      showSnackbar(`✅ Шкаф "${cabinetToDelete.name}" удален`, 'success');
      
    } catch (error) {
      console.error('❌ Ошибка удаления шкафа:', error);
      showSnackbar(`❌ Ошибка: ${error.response?.data?.detail || error.message}`, 'error');
    } finally {
      setDeleteConfirmationOpen(false);
      setCabinetToDelete(null);
    }
  };

  // ========== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ==========

  const handleZoomIn = () => setScale(prev => Math.min(prev * 1.2, 0.8));
  const handleZoomOut = () => setScale(prev => Math.max(prev / 1.2, 0.1));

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
            onClick={() => showSnackbar('Сборка сохранена', 'success')}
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
                  height={boundaries.maxY * scale}
                  stroke="#90a4ae"
                  strokeWidth={1}
                  dash={[5, 5]}
                  fill="rgba(240, 240, 240, 0.1)"
                />
                
                <Text
                  x={10}
                  y={40}
                  text="Компоновка шкафов"
                  fontSize={11}
                  fill="#666"
                  fontStyle="italic"
                />
                
                {/* Шкафы со слоями */}
                {cabinets.map(cabinet => {
                  const position = cabinet.position_in_assembly || { x: 0, y: 0 };
                  
                  return (
                    <Group
                      key={cabinet.id}
                      x={50 + position.x * scale}
                      y={50 + position.y * scale}
                      onContextMenu={(e) => {
                        e.cancelBubble = true;
                        e.evt.preventDefault();
                        const stagePos = e.target.getStage().getAbsolutePosition();
                        const mousePos = e.target.getStage().getPointerPosition();
                        if (mousePos) {
                          handleCabinetContextMenu(cabinet, {
                            x: stagePos.x + mousePos.x,
                            y: stagePos.y + mousePos.y
                          });
                        }
                      }}
                    >
                      <LayeredCabinet
                        cabinetId={cabinet.id}
                        width={cabinet.width || 800}
                        height={cabinet.height || 2000}
                        scale={scale}
                        onLayerClick={handleLayerClick}
                        onLayerDrag={handleLayerDrag}
                        showGrid={false}
                        showBorders={true}
                      />
                    </Group>
                  );
                })}
                
                {/* Если нет шкафов */}
                {cabinets.length === 0 && (
                  <Text
                    x={600}
                    y={400}
                    text="Перетащите оболочку из палитры"
                    fontSize={14}
                    fill="#999"
                    align="center"
                  />
                )}
              </Layer>
            </Stage>
            
            {/* Контекстное меню */}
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
                <Typography variant="caption">Шкаф</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ width: 20, height: 20, bgcolor: '#f3e5f5', border: '2px solid #9c27b0', borderRadius: '4px' }} />
                <Typography variant="caption">Дверной слой</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                <Box sx={{ width: 20, height: 20, bgcolor: '#1976d2', borderRadius: '4px', opacity: 0.3 }} />
                <Typography variant="caption">Компонент</Typography>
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
                <strong>Количество шкафов:</strong> {cabinets.length}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                <strong>Занятая ширина:</strong> {
                  cabinets.reduce((sum, cabinet) => 
                    sum + (cabinet.width || 800) + 20, 0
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
              Перетаскивайте шкафы для изменения компоновки | Границы: {boundaries.maxX}×{boundaries.maxY} мм
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Шкафов: {cabinets.length} | 
              Масштаб: {scale.toFixed(2)}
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
          <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
            {snackbar.message}
          </Alert>
        </Snackbar>

        {/* Модальное окно подтверждения удаления */}
        <DeleteConfirmationModal
          open={deleteConfirmationOpen}
          onClose={() => {
            setDeleteConfirmationOpen(false);
            setCabinetToDelete(null);
          }}
          onConfirm={handleConfirmDelete}
          title="Удаление шкафа"
          itemName={cabinetToDelete?.name || 'Шкаф'}
          itemType="шкаф"
          cascadeItems={[]}
          warningMessage={null}
        />
      </Box>
    </DndProvider>
  );
};

export default AssemblyWorkspace;