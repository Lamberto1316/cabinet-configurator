// frontend/src/components/CabinetWorkspace/CabinetWorkspace.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { 
  Box, Paper, Typography, IconButton, Tooltip, Chip,
  Tabs, Tab, Slider, FormControlLabel, Switch, Divider,
  Button // ← Добавлен импорт
} from '@mui/material';
import {
  ZoomIn, ZoomOut, GridOn, GridOff, Compress,
  Link, LinkOff, Build, Settings, Delete
} from '@mui/icons-material';
import cabinetApi from '../../api/cabinetApi';
import PlacementRules from '../../utils/PlacementRules';
import EnclosureSVGViewer from './EnclosureSVGViewer';
import ComponentLayer from './ComponentLayer';
import ComponentPropertiesPanel from '../DualView2DVisualizer/ComponentPropertiesPanel';
import './CabinetWorkspace.css';

const CabinetWorkspace = ({ assemblyId }) => {
  // === СОСТОЯНИЯ ===
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Выбранный шкаф и компоненты
  const [selectedEnclosure, setSelectedEnclosure] = useState(null);
  const [availableComponents, setAvailableComponents] = useState([]);
  const [installedComponents, setInstalledComponents] = useState([]);
  const [selectedComponentId, setSelectedComponentId] = useState(null);
  
  // Настройки отображения
  const [scale, setScale] = useState(0.5);
  const [showGrid, setShowGrid] = useState(true);
  const [gridSize, setGridSize] = useState(10);
  const [syncMovement, setSyncMovement] = useState(true);
  
  // Система правил
  const [placementRules, setPlacementRules] = useState(null);
  const [placementHint, setPlacementHint] = useState(null);
  const [validationErrors, setValidationErrors] = useState([]);

  // === ФУНКЦИЯ СОХРАНЕНИЯ КОМПОНЕНТА ===
  const saveInstalledComponent = async (installedComponent) => {
    try {
      // TODO: Заменить на реальный API вызов
      console.log('Сохранение компонента:', installedComponent);
      
      // Пример API вызова:
      // const response = await cabinetApi.saveInstalledComponent({
      //   assembly_id: assemblyId,
      //   component_id: installedComponent.component_id,
      //   enclosure_id: installedComponent.enclosure_id,
      //   position: installedComponent.position,
      //   metadata: installedComponent.metadata
      // });
      
      return { success: true };
    } catch (error) {
      console.error('Ошибка сохранения компонента:', error);
      return { success: false, error };
    }
  };

  // === ЗАГРУЗКА ДАННЫХ ===
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        
        // 1. Загружаем сборку
        if (assemblyId) {
          const assemblyResponse = await cabinetApi.getAssemblyById(assemblyId);
          const assembly = assemblyResponse.data;
          
          // Берем первый шкаф из сборки (или позволяем выбрать)
          if (assembly.cabinet_configurations?.[0]) {
            setSelectedEnclosure(assembly.cabinet_configurations[0]);
            
            // Инициализируем правила для этого шкафа
            const rules = new PlacementRules(assembly.cabinet_configurations[0]);
            setPlacementRules(rules);
          }
        }
        
        // 2. Загружаем все доступные компоненты
        const componentsResponse = await cabinetApi.getRealComponents();
        if (componentsResponse.data) {
          setAvailableComponents(componentsResponse.data);
        }
        
        // 3. Загружаем уже установленные компоненты (из БД)
        // TODO: Добавить endpoint для получения установленных компонентов сборки
        
      } catch (err) {
        setError(`Ошибка загрузки: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, [assemblyId]);

  // === ОБРАБОТЧИК УСТАНОВКИ КОМПОНЕНТА ===
  const handleComponentInstall = useCallback((component, position) => {
    if (!placementRules || !selectedEnclosure) return;
    
    // 1. Проверяем правила
    const validation = placementRules.validatePlacement(component, position, installedComponents);
    
    if (!validation.isValid) {
      // Показываем первую ошибку как подсказку
      setPlacementHint({
        type: 'ERROR',
        message: validation.errors[0]?.message || 'Невозможно установить компонент',
        component,
        position
      });
      return;
    }
    
    // 2. Автоматическая коррекция позиции (привязка к сетке/DIN-рейке)
    const snappedPosition = placementRules.getSnappedPosition(component, position, installedComponents);
    
    // 3. Создаем установленный компонент
    const installedComponent = {
      id: `installed-${Date.now()}-${component.id}`,
      component_id: component.id,
      component: component,
      position: snappedPosition,
      enclosure_id: selectedEnclosure.id,
      installed_at: new Date().toISOString(),
      metadata: {} // Для хранения выбранной конкретной модели
    };
    
    // 4. Добавляем в состояние
    setInstalledComponents(prev => [...prev, installedComponent]);
    setSelectedComponentId(installedComponent.id);
    
    // 5. Сохраняем в БД
    saveInstalledComponent(installedComponent);
    
    // 6. Очищаем подсказки
    setPlacementHint(null);
    
  }, [placementRules, selectedEnclosure, installedComponents]);

  // === ВИЗУАЛЬНЫЕ ПОДСКАЗКИ ПРИ НАВЕДЕНИИ ===
  const handleComponentHover = useCallback((component) => {
    if (!placementRules) return;
    
    const hints = placementRules.getVisualHints(component, installedComponents);
    if (hints.length > 0) {
      setPlacementHint({
        type: 'HINT',
        component,
        hints
      });
    }
  }, [placementRules, installedComponents]);

  // === РЕНДЕРИНГ ===
  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Typography>Загрузка рабочей области...</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="error">{error}</Typography>
      </Box>
    );
  }

  return (
    <DndProvider backend={HTML5Backend}>
      <Box sx={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
        
        {/* === ЛЕВАЯ ПАНЕЛЬ: ПАЛИТРА КОМПОНЕНТОВ === */}
        <Box sx={{ width: 300, borderRight: 1, borderColor: 'divider', display: 'flex', flexDirection: 'column' }}>
          <Paper sx={{ p: 2, flex: 1, overflow: 'auto' }}>
            <Typography variant="h6" gutterBottom>
              🏗️ Компоненты
            </Typography>
            
            {/* Группировка компонентов */}
            {groupComponentsByCategory(availableComponents).map((group) => (
              <Box key={group.name} sx={{ mb: 3 }}>
                <Typography variant="subtitle2" sx={{ mb: 1, color: 'primary.main' }}>
                  {group.icon} {group.name} ({group.items.length})
                </Typography>
                
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  {group.items.map((component) => (
                    <DraggableComponentItem
                      key={component.id}
                      component={component}
                      onHover={() => handleComponentHover(component)}
                      disabled={!placementRules?.canPlaceComponent(component, installedComponents)}
                    />
                  ))}
                </Box>
              </Box>
            ))}
          </Paper>
          
          {/* Статистика */}
          <Paper sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
            <Typography variant="caption" color="text.secondary">
              Установлено: {installedComponents.length} компонентов
            </Typography>
          </Paper>
        </Box>
        
        {/* === ЦЕНТРАЛЬНАЯ РАБОЧАЯ ОБЛАСТЬ === */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          
          {/* Панель инструментов */}
          <Paper sx={{ p: 2, borderBottom: 1, borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography variant="h6" sx={{ flex: 1 }}>
              {selectedEnclosure?.name || 'Рабочая область'}
            </Typography>
            
            {/* Контролы масштаба */}
            <Tooltip title="Уменьшить">
              <IconButton size="small" onClick={() => setScale(s => Math.max(0.1, s - 0.1))}>
                <ZoomOut />
              </IconButton>
            </Tooltip>
            
            <Chip label={`${(scale * 100).toFixed(0)}%`} size="small" />
            
            <Tooltip title="Увеличить">
              <IconButton size="small" onClick={() => setScale(s => Math.min(3, s + 0.1))}>
                <ZoomIn />
              </IconButton>
            </Tooltip>
            
            <Divider orientation="vertical" flexItem />
            
            {/* Контролы сетки */}
            <Tooltip title={showGrid ? "Скрыть сетку" : "Показать сетку"}>
              <IconButton 
                size="small" 
                onClick={() => setShowGrid(!showGrid)}
                color={showGrid ? "primary" : "default"}
              >
                {showGrid ? <GridOn /> : <GridOff />}
              </IconButton>
            </Tooltip>
            
            {showGrid && (
              <Slider
                size="small"
                value={gridSize}
                onChange={(e, v) => setGridSize(v)}
                min={5}
                max={50}
                step={5}
                sx={{ width: 100 }}
                marks={[
                  { value: 5, label: '5' },
                  { value: 25, label: '25' },
                  { value: 50, label: '50' }
                ]}
              />
            )}
            
            <Divider orientation="vertical" flexItem />
            
            {/* Быстрые действия */}
            <Tooltip title="Уплотнить компоненты">
              <IconButton size="small">
                <Compress />
              </IconButton>
            </Tooltip>
            
            <Tooltip title="Настройки">
              <IconButton size="small">
                <Settings />
              </IconButton>
            </Tooltip>
          </Paper>
          
          {/* Основная рабочая область */}
          <Box sx={{ flex: 1, position: 'relative', overflow: 'auto', bgcolor: '#f5f5f5' }}>
            
            {/* SVG шкафа */}
            {selectedEnclosure && (
              <EnclosureSVGViewer
                enclosure={selectedEnclosure}
                scale={scale}
                showGrid={showGrid}
                gridSize={gridSize}
                onComponentDrop={handleComponentInstall}
              />
            )}
            
            {/* Установленные компоненты */}
            <ComponentLayer
              installedComponents={installedComponents}
              scale={scale}
              selectedComponentId={selectedComponentId}
              onComponentSelect={setSelectedComponentId}
              onComponentRemove={(id) => {
                setInstalledComponents(prev => prev.filter(c => c.id !== id));
                if (selectedComponentId === id) setSelectedComponentId(null);
              }}
            />
            
            {/* Визуальные подсказки */}
            {placementHint && (
              <PlacementHintOverlay 
                hint={placementHint}
                onClose={() => setPlacementHint(null)}
              />
            )}
            
          </Box>
          
          {/* Панель снизу: установленные компоненты */}
          <Paper sx={{ p: 2, borderTop: 1, borderColor: 'divider', maxHeight: 150, overflow: 'auto' }}>
            <Typography variant="subtitle2" gutterBottom>
              Установленные компоненты:
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {installedComponents.map((comp) => (
                <Chip
                  key={comp.id}
                  label={`${comp.component.name} (${comp.position.x},${comp.position.y})`}
                  size="small"
                  color={selectedComponentId === comp.id ? "primary" : "default"}
                  onClick={() => setSelectedComponentId(comp.id)}
                  onDelete={() => {
                    setInstalledComponents(prev => prev.filter(c => c.id !== comp.id));
                    if (selectedComponentId === comp.id) setSelectedComponentId(null);
                  }}
                />
              ))}
            </Box>
          </Paper>
        </Box>
        
        {/* === ПРАВАЯ ПАНЕЛЬ: СВОЙСТВА И УПРАВЛЕНИЕ === */}
        <Box sx={{ width: 350, borderLeft: 1, borderColor: 'divider', display: 'flex', flexDirection: 'column' }}>
          
          {/* Вкладки */}
          <Tabs value={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <Tab label="Свойства" />
            <Tab label="Правила" />
            <Tab label="Спецификация" />
          </Tabs>
          
          {/* Контент вкладок */}
          <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
            
            {/* Вкладка 1: Свойства выбранного компонента */}
            {selectedComponentId ? (
              <ComponentPropertiesPanel
                component={installedComponents.find(c => c.id === selectedComponentId)}
                onUpdate={(updates) => {
                  // Обновляем компонент
                  setInstalledComponents(prev => 
                    prev.map(c => c.id === selectedComponentId 
                      ? { ...c, ...updates } 
                      : c
                    )
                  );
                }}
                onDelete={() => {
                  setInstalledComponents(prev => prev.filter(c => c.id !== selectedComponentId));
                  setSelectedComponentId(null);
                }}
              />
            ) : (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography color="text.secondary">
                  Выберите компонент для редактирования
                </Typography>
              </Box>
            )}
            
            {/* Вкладка 2: Правила установки (всегда видно) */}
            <Box sx={{ mt: 3 }}>
              <Typography variant="subtitle2" gutterBottom>
                📋 Правила установки:
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <RuleItem icon="⚡" text="Автоматические выключатели устанавливаются на DIN-рейку" />
                <RuleItem icon="📏" text="DIN-рейки устанавливаются на монтажные панели" />
                <RuleItem icon="🏗️" text="Монтажные панели устанавливаются на вертикальные стойки" />
                <RuleItem icon="🏠" text="Стойки устанавливаются в шкаф" />
              </Box>
            </Box>
            
          </Box>
          
          {/* Кнопки действий */}
          <Paper sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button 
                variant="contained" 
                fullWidth
                onClick={() => {
                  // TODO: Сохранить сборку
                }}
              >
                Сохранить сборку
              </Button>
              
              <Button 
                variant="outlined" 
                fullWidth
                onClick={() => {
                  if (window.confirm('Очистить все установленные компоненты?')) {
                    setInstalledComponents([]);
                    setSelectedComponentId(null);
                  }
                }}
              >
                Очистить
              </Button>
            </Box>
          </Paper>
          
        </Box>
      </Box>
    </DndProvider>
  );
};

// Вспомогательные компоненты
const DraggableComponentItem = ({ component, onHover, disabled }) => {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: 'component',
    item: { component },
    canDrag: !disabled,
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  }), [component, disabled]);

  return (
    <Paper
      ref={drag}
      onMouseEnter={onHover}
      sx={{
        p: 1.5,
        cursor: disabled ? 'not-allowed' : 'grab',
        opacity: disabled ? 0.5 : isDragging ? 0.7 : 1,
        bgcolor: disabled ? '#f5f5f5' : 'background.paper',
        border: disabled ? '1px dashed #ccc' : '1px solid #e0e0e0',
        '&:hover': !disabled && {
          bgcolor: '#f0f7ff',
          borderColor: '#1976d2',
        },
      }}
    >
      <Typography variant="body2" sx={{ fontWeight: 500 }}>
        {component.name}
      </Typography>
      {component.poles && (
        <Typography variant="caption" color="text.secondary">
          {component.poles} полюса • {component.width_mm}×{component.height_mm}мм
        </Typography>
      )}
    </Paper>
  );
};

const RuleItem = ({ icon, text }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1, bgcolor: '#f9f9f9', borderRadius: 1 }}>
    <Typography>{icon}</Typography>
    <Typography variant="caption">{text}</Typography>
  </Box>
);

const PlacementHintOverlay = ({ hint, onClose }) => {
  if (!hint) return null;
  
  return (
    <Paper
      sx={{
        position: 'absolute',
        top: 16,
        right: 16,
        p: 2,
        maxWidth: 300,
        bgcolor: hint.type === 'ERROR' ? '#ffebee' : '#e3f2fd',
        border: `1px solid ${hint.type === 'ERROR' ? '#f44336' : '#2196f3'}`,
        zIndex: 1000,
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
        <Typography variant="subtitle2" color={hint.type === 'ERROR' ? 'error' : 'primary'}>
          {hint.type === 'ERROR' ? '❌ Ошибка' : '💡 Подсказка'}
        </Typography>
        <IconButton size="small" onClick={onClose}>×</IconButton>
      </Box>
      <Typography variant="body2">{hint.message}</Typography>
      
      {hint.hints?.map((h, i) => (
        <Box key={i} sx={{ mt: 1, p: 1, bgcolor: 'white', borderRadius: 1 }}>
          <Typography variant="caption">{h}</Typography>
        </Box>
      ))}
    </Paper>
  );
};

// Вспомогательная функция группировки
const groupComponentsByCategory = (components) => {
  const groups = [
    { name: 'Вертикальные стойки', icon: '🏗️', categories: ['structural'] },
    { name: 'Монтажные панели', icon: '📋', categories: ['panels'] },
    { name: 'DIN-рейки', icon: '📏', categories: ['accessories'] },
    { name: 'Автоматические выключатели 1-полюсные', icon: '⚡', categories: ['circuit_breakers'], filter: c => c.poles === 1 },
    { name: 'Автоматические выключатели 2-полюсные', icon: '⚡', categories: ['circuit_breakers'], filter: c => c.poles === 2 },
    { name: 'Автоматические выключатели 3-полюсные', icon: '⚡', categories: ['circuit_breakers'], filter: c => c.poles === 3 },
    { name: 'Шкафы', icon: '🏠', categories: ['enclosure'] },
  ];
  
  return groups.map(group => ({
    ...group,
    items: components.filter(comp => {
      if (!group.categories.includes(comp.category)) return false;
      if (group.filter) return group.filter(comp);
      return true;
    })
  })).filter(group => group.items.length > 0);
};

export default CabinetWorkspace;