// frontend/src/components/Cabinet2DViewer/Cabinet2DViewer.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Stage, Layer, Rect, Text, Group, Line } from 'react-konva';
import { 
  Box, 
  Typography, 
  Button, 
  Alert, 
  Chip, 
  Paper,
  Tooltip,
  IconButton 
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import RefreshIcon from '@mui/icons-material/Refresh';
import SaveIcon from '@mui/icons-material/Save';
import DeleteIcon from '@mui/icons-material/Delete';
import cabinetApi from '../api/cabinetApi';
import { useConfiguratorStore } from '../store/configuratorStore';
import { wizardTo2DConverter } from '../utils/configConverter';

// ===== 1. Вынесенный компонент для перетаскиваемого элемента =====
const DraggableComponent = ({ comp, index, onDragEnd, onDelete }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isSelected, setIsSelected] = useState(false);

  const handleClick = () => {
    setIsSelected(!isSelected);
  };

  const handleDelete = (e) => {
    e.cancelBubble = true; // Предотвращаем всплытие
    if (onDelete) onDelete(index);
  };

  return (
    <Group
      x={comp.x}
      y={comp.y}
      draggable
      onDragEnd={(e) => onDragEnd(e, index)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        if (!isSelected) setIsSelected(false);
      }}
      onClick={handleClick}
    >
      {/* Основной прямоугольник компонента */}
      <Rect
        width={comp.width}
        height={comp.height}
        fill={comp.color || '#2196f3'}
        stroke={isSelected ? '#ff5722' : (isHovered ? '#ff9800' : '#0d47a1')}
        strokeWidth={isSelected ? 3 : (isHovered ? 2 : 1.5)}
        cornerRadius={4}
        shadowColor="rgba(0,0,0,0.2)"
        shadowBlur={isHovered || isSelected ? 10 : 5}
        shadowOffset={{ x: 2, y: 2 }}
        shadowOpacity={0.3}
      />
      
      {/* Текст названия компонента */}
      <Text
        x={comp.width / 2}
        y={comp.height / 2}
        text={comp.name || comp.type || `Компонент ${index + 1}`}
        fontSize={11}
        fill="#fff"
        align="center"
        verticalAlign="middle"
        width={comp.width}
        height={comp.height}
        wrap="word"
      />
      
      {/* Кнопка удаления (показывается при наведении или выборе) */}
      {(isHovered || isSelected) && onDelete && (
        <Group x={comp.width - 20} y={5}>
          <Rect
            width={15}
            height={15}
            fill="#ff4444"
            cornerRadius={2}
            onClick={handleDelete}
          />
          <Text
            x={7.5}
            y={7.5}
            text="×"
            fontSize={12}
            fill="#fff"
            align="center"
            verticalAlign="middle"
          />
        </Group>
      )}
      
      {/* Отображение ID компонента (для отладки) */}
      {comp.componentId && (
        <Text
          x={5}
          y={comp.height + 2}
          text={`ID: ${comp.componentId.substring(0, 8)}...`}
          fontSize={9}
          fill="#666"
        />
      )}
    </Group>
  );
};

// ===== 2. ОСНОВНОЙ КОМПОНЕНТ 2D-ВИЗУАЛИЗАТОРА =====
const Cabinet2DViewer = ({ cabinetId, width = 800, height = 600 }) => {
  // Состояния компонента
  const [layout, setLayout] = useState({ 
    cabinet_id: cabinetId, 
    components: [],
    frameComponents: [] // Новое: отдельно храним компоненты каркаса
  });
  const [loading, setLoading] = useState(true);
  const [showFrame, setShowFrame] = useState(true); // Показывать ли каркас
  const [showElectrical, setShowElectrical] = useState(true); // Показывать ли электрооборудование
  const [autoSave, setAutoSave] = useState(true);
  const [lastSaved, setLastSaved] = useState(null);
  
  const stageRef = useRef(null);
  
  // Получаем состояние из магазина мастера конфигурации
  const { wizardState, currentCabinet } = useConfiguratorStore();
  
  // ===== 3. ПАЛИТРА КОМПОНЕНТОВ ЭЛЕКТРООБОРУДОВАНИЯ =====
  const paletteComponents = [
    { id: 'cb-1', name: 'Автомат ВА47-29', width: 60, height: 40, color: '#4caf50', type: 'circuit_breaker' },
    { id: 'cb-2', name: 'Автомат 3-полюсный', width: 90, height: 40, color: '#4caf50', type: 'circuit_breaker' },
    { id: 'term-1', name: 'Клеммник', width: 40, height: 40, color: '#ff9800', type: 'terminal' },
    { id: 'term-2', name: 'Клеммник силовой', width: 60, height: 50, color: '#ff9800', type: 'terminal' },
    { id: 'relay-1', name: 'Реле контроля', width: 50, height: 30, color: '#2196f3', type: 'relay' },
    { id: 'psu-1', name: 'Блок питания 24В', width: 70, height: 50, color: '#9c27b0', type: 'power_supply' },
    { id: 'cont-1', name: 'Контактор', width: 65, height: 45, color: '#f44336', type: 'contactor' },
    { id: 'plc-1', name: 'ПЛК модуль', width: 80, height: 60, color: '#009688', type: 'plc' },
  ];

  // ===== 4. ЭФФЕКТ ДЛЯ ЗАГРУЗКИ ДАННЫХ =====
  useEffect(() => {
    const fetchLayout = async () => {
      try {
        setLoading(true);
        console.log('🔄 Загрузка компоновки для шкафа:', cabinetId);
        
        // 1. Загружаем сохранённую компоновку (если есть)
        let savedLayout = { components: [] };
        if (cabinetId) {
          try {
            const response = await cabinetApi.getCabinetLayout(cabinetId);
            const data = response.data;
            savedLayout = {
              ...data,
              components: Array.isArray(data.components) ? data.components : []
            };
          } catch (err) {
            console.log('📝 Сохранённой компоновки нет, создаём новую');
          }
        }
        
        // 2. Генерируем компоненты каркаса из данных мастера
        let frameComponents = [];
        if (wizardState && currentCabinet) {
          console.log('📐 Генерация каркаса из данных мастера:', wizardState);
          const frameLayout = wizardTo2DConverter(wizardState, currentCabinet);
          frameComponents = frameLayout.items || [];
        }
        
        // 3. Объединяем данные
        setLayout({
          cabinet_id: cabinetId,
          components: savedLayout.components,
          frameComponents: frameComponents
        });
        
        setLastSaved(new Date());
        
      } catch (err) {
        console.error('❌ Ошибка загрузки компоновки:', err);
        setLayout({ 
          cabinet_id: cabinetId, 
          components: [],
          frameComponents: []
        });
      } finally {
        setLoading(false);
      }
    };

    fetchLayout();
  }, [cabinetId]); // Зависимость только от cabinetId

  // ===== 5. ЭФФЕКТ ДЛЯ ОБНОВЛЕНИЯ КАРКАСА ПРИ ИЗМЕНЕНИИ МАСТЕРА =====
  useEffect(() => {
    if (wizardState && currentCabinet && showFrame) {
      console.log('🔄 Обновление каркаса из данных мастера');
      const frameLayout = wizardTo2DConverter(wizardState, currentCabinet);
      
      setLayout(prev => ({
        ...prev,
        frameComponents: frameLayout.items || []
      }));
    }
  }, [wizardState, currentCabinet, showFrame]);

  // ===== 6. ОБРАБОТЧИКИ СОБЫТИЙ =====
  const handlePaletteDragStart = (e, component) => {
    e.dataTransfer.setData('component', JSON.stringify(component));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleCanvasDrop = (e) => {
    e.preventDefault();
    if (!stageRef.current) return;

    try {
      const componentData = JSON.parse(e.dataTransfer.getData('component'));
      const stage = stageRef.current;
      const containerRect = stage.container().getBoundingClientRect();
      
      // Вычисляем координаты относительно холста
      const x = e.clientX - containerRect.left - stage.x();
      const y = e.clientY - containerRect.top - stage.y();
      
      // Создаем новый компонент
      const newComponent = {
        id: `comp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        x: Math.max(0, x - componentData.width / 2),
        y: Math.max(0, y - componentData.height / 2),
        width: componentData.width,
        height: componentData.height,
        color: componentData.color,
        name: componentData.name,
        type: componentData.type || componentData.name,
        component_id: componentData.id,
        isElectrical: true // Флаг, что это электрооборудование
      };

      // Добавляем в массив
      const updatedComponents = [...layout.components, newComponent];
      const updatedLayout = { ...layout, components: updatedComponents };
      setLayout(updatedLayout);
      
      // Автосохранение
      if (autoSave && cabinetId) {
        saveLayoutToBackend(updatedLayout);
      }
      
    } catch (err) {
      console.error('❌ Ошибка при добавлении компонента:', err);
    }
  };

  const handleComponentDragEnd = (e, index) => {
    const updated = [...layout.components];
    updated[index] = { 
      ...updated[index], 
      x: e.target.x(),
      y: e.target.y()
    };
    
    const updatedLayout = { ...layout, components: updated };
    setLayout(updatedLayout);
    
    // Отложенное автосохранение
    if (autoSave && cabinetId) {
      setTimeout(() => {
        saveLayoutToBackend(updatedLayout);
      }, 300);
    }
  };

  const handleDeleteComponent = (index) => {
    const updated = layout.components.filter((_, i) => i !== index);
    const updatedLayout = { ...layout, components: updated };
    setLayout(updatedLayout);
    
    if (autoSave && cabinetId) {
      saveLayoutToBackend(updatedLayout);
    }
  };

  const handleDeleteAllComponents = () => {
    if (window.confirm('Удалить все компоненты электрооборудования?')) {
      const updatedLayout = { ...layout, components: [] };
      setLayout(updatedLayout);
      
      if (cabinetId) {
        saveLayoutToBackend(updatedLayout);
      }
    }
  };

  const handleSaveLayout = () => {
    if (cabinetId) {
      saveLayoutToBackend(layout);
    }
  };

  const handleRefreshFrame = () => {
    if (wizardState && currentCabinet) {
      const frameLayout = wizardTo2DConverter(wizardState, currentCabinet);
      setLayout(prev => ({
        ...prev,
        frameComponents: frameLayout.items || []
      }));
    }
  };

  // ===== 7. ФУНКЦИЯ СОХРАНЕНИЯ НА БЭКЕНД =====
  const saveLayoutToBackend = async (layoutToSave) => {
    try {
      if (!cabinetId) {
        console.warn('⚠️ Не задан cabinetId, сохранение пропущено');
        return;
      }
      
      // Сохраняем только электрооборудование (компоненты каркаса генерируются динамически)
      const payload = {
        components: layoutToSave.components.map(c => ({
          component_id: c.id || c.component_id,
          x: c.x,
          y: c.y,
          width: c.width,
          height: c.height,
          type: c.type,
          name: c.name,
          color: c.color,
          rotation: 0,
          z_index: 0
        })),
        metadata: {
          saved_at: new Date().toISOString(),
          frame_visible: showFrame,
          electrical_visible: showElectrical
        }
      };
      
      await cabinetApi.saveCabinetLayout(cabinetId, payload);
      setLastSaved(new Date());
      console.log('💾 Компоновка сохранена');
      
    } catch (err) {
      console.error('❌ Ошибка сохранения компоновки:', err);
    }
  };

  // ===== 8. РЕНДЕРИНГ =====
  if (loading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography>Загрузка компоновки шкафа...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 2 }}>
      {/* ===== ПАНЕЛЬ УПРАВЛЕНИЯ ===== */}
      <Paper elevation={2} sx={{ p: 2, mb: 2, borderRadius: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h6" sx={{ mb: 1 }}>
              2D-компоновка шкафа {currentCabinet?.name ? `"${currentCabinet.name}"` : ''}
            </Typography>
            
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Chip 
                label={`Каркас: ${showFrame ? 'ВКЛ' : 'ВЫКЛ'}`}
                color={showFrame ? "primary" : "default"}
                size="small"
                onClick={() => setShowFrame(!showFrame)}
                icon={showFrame ? <VisibilityIcon /> : <VisibilityOffIcon />}
              />
              
              <Chip 
                label={`Оборудование: ${showElectrical ? 'ВКЛ' : 'ВЫКЛ'}`}
                color={showElectrical ? "primary" : "default"}
                size="small"
                onClick={() => setShowElectrical(!showElectrical)}
                icon={showElectrical ? <VisibilityIcon /> : <VisibilityOffIcon />}
              />
              
              <Chip 
                label={`Автосохранение: ${autoSave ? 'ВКЛ' : 'ВЫКЛ'}`}
                color={autoSave ? "success" : "default"}
                size="small"
                onClick={() => setAutoSave(!autoSave)}
              />
              
              {lastSaved && (
                <Chip 
                  label={`Сохранено: ${lastSaved.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`}
                  variant="outlined"
                  size="small"
                />
              )}
            </Box>
          </Box>
          
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Обновить каркас из данных мастера">
              <IconButton onClick={handleRefreshFrame} color="primary">
                <RefreshIcon />
              </IconButton>
            </Tooltip>
            
            <Tooltip title="Сохранить компоновку">
              <IconButton onClick={handleSaveLayout} color="primary">
                <SaveIcon />
              </IconButton>
            </Tooltip>
            
            <Tooltip title="Удалить всё оборудование">
              <IconButton onClick={handleDeleteAllComponents} color="error">
                <DeleteIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
        
        {/* Информация о состоянии */}
        <Box sx={{ mt: 1 }}>
          <Typography variant="caption" color="text.secondary">
            Каркас: {layout.frameComponents.length} компонентов • 
            Оборудование: {layout.components.length} компонентов • 
            Всего: {layout.frameComponents.length + layout.components.length}
          </Typography>
        </Box>
      </Paper>

      {/* ===== ОСНОВНОЙ КОНТЕЙНЕР ===== */}
      <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', md: 'row' } }}>
        {/* ===== ПАЛИТРА КОМПОНЕНТОВ ===== */}
        <Paper elevation={1} sx={{ p: 2, width: { xs: '100%', md: 220 }, borderRadius: 2 }}>
          <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 'bold' }}>
            📦 Палитра компонентов
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ mb: 2, display: 'block' }}>
            Перетащите на схему
          </Typography>
          
          <Box sx={{ maxHeight: '500px', overflowY: 'auto' }}>
            {paletteComponents.map((comp) => (
              <Box
                key={comp.id}
                draggable
                onDragStart={(e) => handlePaletteDragStart(e, comp)}
                sx={{
                  p: 1.5,
                  mb: 1,
                  background: `${comp.color}15`,
                  border: `1px solid ${comp.color}40`,
                  borderRadius: 1,
                  cursor: 'grab',
                  '&:hover': {
                    background: `${comp.color}25`,
                    borderColor: comp.color,
                  },
                  userSelect: 'none'
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Box 
                    sx={{ 
                      width: 30, 
                      height: 30, 
                      background: comp.color, 
                      borderRadius: '4px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fff',
                      fontSize: '10px',
                      fontWeight: 'bold'
                    }}
                  >
                    {comp.type?.charAt(0).toUpperCase()}
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                      {comp.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {comp.width} × {comp.height}
                    </Typography>
                  </Box>
                </Box>
              </Box>
            ))}
          </Box>
          
          <Box sx={{ mt: 2, pt: 2, borderTop: '1px solid #eee' }}>
            <Typography variant="caption" color="text.secondary">
              <strong>Подсказка:</strong> Кликните на компоненте на схеме для выбора, затем нажмите × для удаления.
            </Typography>
          </Box>
        </Paper>

        {/* ===== ОБЛАСТЬ ХОЛСТА (2D-СХЕМА) ===== */}
        <Paper 
          elevation={1} 
          onDrop={handleCanvasDrop}
          onDragOver={(e) => e.preventDefault()}
          sx={{ 
            flex: 1, 
            p: 2, 
            borderRadius: 2,
            border: '2px dashed #e0e0e0',
            backgroundColor: '#fafafa',
            minHeight: '500px'
          }}
        >
          <Stage width={width} height={height} ref={stageRef}>
            <Layer>
              {/* Контур шкафа (основной прямоугольник) */}
              <Rect 
                x={50} 
                y={50} 
                width={700} 
                height={500} 
                stroke="#78909c" 
                strokeWidth={2} 
                fill="#f9f9f9" 
                dash={[5, 5]} 
              />
              
              {/* ===== КОМПОНЕНТЫ КАРКАСА (из мастера конфигурации) ===== */}
              {showFrame && layout.frameComponents.map((comp, index) => (
                <Group key={`frame-${index}`} x={comp.x} y={comp.y}>
                  <Rect
                    width={comp.width}
                    height={comp.height}
                    fill={comp.color || '#e0e0e0'}
                    stroke="#666"
                    strokeWidth={1}
                    opacity={0.7}
                  />
                  <Text
                    x={comp.width / 2}
                    y={comp.height / 2}
                    text={comp.type || 'Каркас'}
                    fontSize={10}
                    fill="#333"
                    align="center"
                    verticalAlign="middle"
                    width={comp.width}
                    height={comp.height}
                  />
                </Group>
              ))}
              
              {/* ===== КОМПОНЕНТЫ ЭЛЕКТРООБОРУДОВАНИЯ ===== */}
              {showElectrical && layout.components.map((comp, index) => (
                <DraggableComponent 
                  key={comp.id || index}
                  comp={comp}
                  index={index}
                  onDragEnd={handleComponentDragEnd}
                  onDelete={handleDeleteComponent}
                />
              ))}
            </Layer>
          </Stage>
          
          {/* Легенда под холстом */}
          <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="caption" color="text.secondary">
              <strong>Управление:</strong> Перетаскивайте компоненты • Кликните для выбора • × для удаления
            </Typography>
            
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Box sx={{ width: 12, height: 12, bgcolor: '#e0e0e0', border: '1px solid #666' }} />
                <Typography variant="caption">Каркас</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Box sx={{ width: 12, height: 12, bgcolor: '#4caf50' }} />
                <Typography variant="caption">Оборудование</Typography>
              </Box>
            </Box>
          </Box>
        </Paper>
      </Box>

      {/* ===== СТАТУС И ПОДСКАЗКИ ===== */}
      <Box sx={{ mt: 2 }}>
        {!cabinetId && (
          <Alert severity="warning" sx={{ mb: 1 }}>
            Для сохранения компоновки необходимо выбрать или создать шкаф в мастере конфигурации.
          </Alert>
        )}
        
        {wizardState && Object.keys(wizardState.selectedComponents || {}).length === 0 && (
          <Alert severity="info">
            Каркас шкафа не сконфигурирован. Перейдите в мастер конфигурации, чтобы выбрать компоненты каркаса.
          </Alert>
        )}
      </Box>
    </Box>
  );
};

export default Cabinet2DViewer;