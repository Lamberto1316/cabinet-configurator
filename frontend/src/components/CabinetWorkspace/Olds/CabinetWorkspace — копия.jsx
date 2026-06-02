// frontend/src/components/CabinetWorkspace/CabinetWorkspace.jsx
import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { Stage, Layer, Rect, Circle, Text, Line, Image as KonvaImage, Group, Arrow } from 'react-konva';
import { useDrop } from 'react-dnd';
import { 
  Box, 
  IconButton,
  Tooltip,
  Typography,
  Paper,
  Alert,
  AlertTitle,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Chip,
  Button,
  Snackbar
} from '@mui/material';
import { 
  Delete, 
  DragIndicator,
  Warning,
  CheckCircle,
  Info,
  ElectricBolt,
  Straighten,
  Build,
  Close,
  ArrowUpward,
  ArrowDownward
} from '@mui/icons-material';
import PlacementRules from '../../utils/PlacementRules';

const CabinetWorkspace = ({
  enclosure,
  scale = 0.5,
  showGrid = true,
  gridSize = 10,
  availableComponents = [],
  installedComponents = [],
  onInstallComponent,
  onRemoveComponent,
  onComponentPositionChange,
  selectedComponentId,
  onSelectComponent,
  showDinRail = true,
  enablePlacementRules = true,
  onShowError = () => {},
  onShowSuccess = () => {}
}) => {
  const stageRef = useRef(null);
  const [hoveredComponent, setHoveredComponent] = useState(null);
  const [draggingInstalledComponent, setDraggingInstalledComponent] = useState(null);
  const [placementRules, setPlacementRules] = useState(null);
  const [placementHint, setPlacementHint] = useState(null);
  const [placementErrors, setPlacementErrors] = useState([]);
  const [activeRule, setActiveRule] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });

  // Константы для DIN-рейки
  const DIN_RAIL_HEIGHT = 35;
  const DIN_RAIL_WIDTH = enclosure?.width || 600;
  const DIN_RAIL_COLOR = '#8B7355';

  // Размеры рабочей области
  const workspaceWidth = (enclosure?.width || 600) * scale;
  const workspaceHeight = (enclosure?.height || 1800) * scale;

  // Функция для рендеринга отверстий DIN-рейки (должна быть объявлена ДО использования)
  const renderDinRailHoles = useCallback((railY) => {
    if (!showDinRail || !enclosure) return null;
    
    const holes = [];
    const holeCount = Math.floor(workspaceWidth / scale / 50); // Каждые 50мм
    
    for (let j = 0; j < holeCount; j++) {
      const holeX = j * 50 * scale + 25 * scale;
      holes.push(
        <Circle
          key={`din-hole-${holeX}`}
          x={holeX}
          y={railY + DIN_RAIL_HEIGHT * scale / 2}
          radius={1.5 * scale}
          fill="#fff"
          stroke="#333"
          strokeWidth={0.5}
        />
      );
    }
    
    return holes;
  }, [showDinRail, workspaceWidth, scale, enclosure]);

  // Инициализация правил при выборе шкафа
  useEffect(() => {
    if (enclosure && enablePlacementRules) {
      const rules = new PlacementRules(enclosure);
      rules.setInstalledComponents(installedComponents);
      setPlacementRules(rules);
    }
  }, [enclosure, installedComponents, enablePlacementRules]);

  // Показ уведомления
  const showNotification = (message, severity = 'info') => {
    setSnackbar({ open: true, message, severity });
    setTimeout(() => setSnackbar({ open: false, message: '', severity: 'info' }), 3000);
  };

  // Подсветка при перетаскивании
  const [{ isOver, canDrop }, drop] = useDrop(() => ({
    accept: 'component',
    drop: (item, monitor) => {
      const offset = monitor.getClientOffset();
      if (offset && stageRef.current) {
        const stage = stageRef.current.getStage();
        const pos = stage.getRelativePointerPosition();
        
        // Конвертируем координаты мыши в реальные мм
        const realX = pos.x / scale;
        const realY = pos.y / scale;
        
        if (enablePlacementRules && placementRules) {
          // Проверяем правила размещения
          const validation = placementRules.validatePlacement(item, { x: realX, y: realY });
          
          if (!validation.isValid) {
            const errorMessage = validation.errors[0]?.message || 'Невозможно установить компонент';
            showNotification(errorMessage, 'error');
            setPlacementErrors(validation.errors);
            setTimeout(() => setPlacementErrors([]), 5000);
            return;
          }
          
          // Автоматическая коррекция позиции
          const snappedPosition = placementRules.getSnapPosition(item, { x: realX, y: realY });
          
          if (onInstallComponent) {
            onInstallComponent({
              component: item,
              position: snappedPosition,
              enclosure_id: enclosure.id
            });
            
            showNotification(`"${item.name}" успешно установлен`, 'success');
            setPlacementHint(null);
          }
        } else {
          // Без правил - просто устанавливаем
          if (onInstallComponent) {
            onInstallComponent({
              component: item,
              position: { x: realX, y: realY, rotation: 0 },
              enclosure_id: enclosure.id
            });
            showNotification(`"${item.name}" установлен`, 'success');
          }
        }
      }
    },
    hover: (item, monitor) => {
      if (!enablePlacementRules || !placementRules) return;
      
      const offset = monitor.getClientOffset();
      if (offset && stageRef.current) {
        const stage = stageRef.current.getStage();
        const pos = stage.getRelativePointerPosition();
        const realX = pos.x / scale;
        const realY = pos.y / scale;
        
        // Получаем визуальные подсказки
        const hints = placementRules.getVisualHints(item);
        if (hints.length > 0) {
          setPlacementHint({
            component: item,
            hints,
            position: { x: realX, y: realY },
            type: 'REQUIREMENTS'
          });
        } else {
          setPlacementHint(null);
        }
      }
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
      canDrop: monitor.canDrop(),
    }),
  }), [onInstallComponent, scale, placementRules, enablePlacementRules, enclosure]);

  // Рендеринг сетки
  const renderGrid = useMemo(() => {
    if (!showGrid) return null;
    
    const lines = [];
    const gridStep = gridSize * scale;
    
    // Вертикальные линии
    for (let x = 0; x <= workspaceWidth; x += gridStep) {
      const isMajor = x % (gridStep * 10) === 0;
      lines.push(
        <Line
          key={`grid-v-${x}`}
          points={[x, 0, x, workspaceHeight]}
          stroke={isMajor ? '#bdbdbd' : '#e0e0e0'}
          strokeWidth={isMajor ? 1 : 0.5}
          opacity={isMajor ? 0.8 : 0.3}
          dash={[2, 2]}
        />
      );
      
      // Подписи для основных линий
      if (isMajor && x > 0 && x < workspaceWidth) {
        lines.push(
          <Text
            key={`label-v-${x}`}
            x={x - 15}
            y={5}
            text={`${Math.round(x / scale)}`}
            fontSize={8}
            fill="#666"
            rotation={-90}
          />
        );
      }
    }
    
    // Горизонтальные линии
    for (let y = 0; y <= workspaceHeight; y += gridStep) {
      const isMajor = y % (gridStep * 10) === 0;
      lines.push(
        <Line
          key={`grid-h-${y}`}
          points={[0, y, workspaceWidth, y]}
          stroke={isMajor ? '#bdbdbd' : '#e0e0e0'}
          strokeWidth={isMajor ? 1 : 0.5}
          opacity={isMajor ? 0.8 : 0.3}
          dash={[2, 2]}
        />
      );
      
      // Подписи для основных линий
      if (isMajor && y > 0 && y < workspaceHeight) {
        lines.push(
          <Text
            key={`label-h-${y}`}
            x={5}
            y={y - 10}
            text={`${Math.round(y / scale)}`}
            fontSize={8}
            fill="#666"
          />
        );
      }
    }
    
    return lines;
  }, [showGrid, gridSize, scale, workspaceWidth, workspaceHeight]);

  // Рендеринг DIN-рейки
  const renderDinRail = useMemo(() => {
    if (!showDinRail || !enclosure) return null;
    
    const railCount = Math.floor(workspaceHeight / scale / 400); // Каждые 400мм
    const rails = [];
    
    for (let i = 0; i < railCount; i++) {
      const railY = i * 400 * scale + 50 * scale;
      rails.push(
        <Group key={`din-rail-${i}`}>
          <Rect
            x={0}
            y={railY}
            width={workspaceWidth}
            height={DIN_RAIL_HEIGHT * scale}
            fill={DIN_RAIL_COLOR}
            opacity={0.7}
            cornerRadius={2}
            stroke="#5D4037"
            strokeWidth={1}
          />
          
          {/* Текст DIN-рейки */}
          <Text
            x={10}
            y={railY + DIN_RAIL_HEIGHT * scale / 2 - 5}
            text={`DIN-рейка ${i + 1}`}
            fontSize={9}
            fill="#fff"
            fontStyle="italic"
          />
          
          {/* Отверстия для крепления */}
          {renderDinRailHoles(railY)}
        </Group>
      );
    }
    
    return rails;
  }, [showDinRail, workspaceWidth, workspaceHeight, scale, enclosure, renderDinRailHoles]);

  // Рендеринг установленных компонентов
  const renderInstalledComponents = useMemo(() => {
    return installedComponents.map((installedComp) => {
      const component = installedComp.component;
      const x = installedComp.position.x * scale;
      const y = installedComp.position.y * scale;
      const width = (component.width_mm || 54) * scale;
      const height = (component.height_mm || 90) * scale;
      const isSelected = selectedComponentId === installedComp.id;
      
      // Определяем тип компонента для стилизации
      const componentType = component.component_type || 'default';
      const componentColor = getComponentColor(componentType);
      const componentIcon = getComponentIcon(componentType);
      
      return (
        <Group
          key={installedComp.id}
          x={x}
          y={y}
          draggable={true}
          onDragStart={() => {
            setDraggingInstalledComponent(installedComp);
          }}
          onDragEnd={(e) => {
            const newX = e.target.x() / scale;
            const newY = e.target.y() / scale;
            
            if (onComponentPositionChange) {
              onComponentPositionChange(installedComp.id, { x: newX, y: newY });
            }
            
            setDraggingInstalledComponent(null);
          }}
          onClick={(e) => {
            e.cancelBubble = true;
            onSelectComponent && onSelectComponent(installedComp.id);
          }}
          onTap={(e) => {
            e.cancelBubble = true;
            onSelectComponent && onSelectComponent(installedComp.id);
          }}
          dragBoundFunc={(pos) => {
            // Ограничиваем перемещение в пределах шкафа
            return {
              x: Math.max(0, Math.min(pos.x, workspaceWidth - width)),
              y: Math.max(0, Math.min(pos.y, workspaceHeight - height))
            };
          }}
        >
          {/* Тень компонента */}
          <Rect
            width={width}
            height={height}
            fill="rgba(0,0,0,0.2)"
            offsetX={3}
            offsetY={3}
            cornerRadius={4}
          />
          
          {/* Основной прямоугольник компонента */}
          <Rect
            width={width}
            height={height}
            fill={componentColor}
            stroke={isSelected ? '#2196f3' : darkenColor(componentColor, 30)}
            strokeWidth={isSelected ? 3 : 1}
            cornerRadius={4}
            shadowColor="rgba(0,0,0,0.2)"
            shadowBlur={5}
            shadowOffset={{ x: 2, y: 2 }}
            shadowOpacity={0.3}
          />
          
          {/* Иконка типа компонента */}
          <Text
            x={width / 2}
            y={height / 2 - 10}
            text={componentIcon}
            fontSize={20 * scale}
            fill="#fff"
            align="center"
            verticalAlign="middle"
          />
          
          {/* Название компонента */}
          <Text
            x={width / 2}
            y={height - 25}
            text={component.name}
            fontSize={Math.max(8, 10 * scale)}
            fill="#fff"
            align="center"
            width={width - 10}
            wrap="char"
            ellipsis
          />
          
          {/* Технические характеристики */}
          {(component.rating_a || component.poles) && (
            <Text
              x={width / 2}
              y={height - 10}
              text={[
                component.rating_a && `${component.rating_a}A`,
                component.poles && `${component.poles}P`
              ].filter(Boolean).join(' | ')}
              fontSize={Math.max(6, 8 * scale)}
              fill="#fff"
              align="center"
            />
          )}
          
          {/* Индикатор выбора */}
          {isSelected && (
            <>
              <Rect
                width={width + 6}
                height={height + 6}
                x={-3}
                y={-3}
                stroke="#2196f3"
                strokeWidth={1}
                dash={[4, 4]}
                cornerRadius={6}
                fill="transparent"
              />
              
              {/* Угловые маркеры */}
              {[
                { x: -3, y: -3 },
                { x: width + 3, y: -3 },
                { x: -3, y: height + 3 },
                { x: width + 3, y: height + 3 }
              ].map((corner, index) => (
                <Rect
                  key={`corner-${index}`}
                  x={corner.x - 2}
                  y={corner.y - 2}
                  width={4}
                  height={4}
                  fill="#2196f3"
                  stroke="#fff"
                  strokeWidth={1}
                />
              ))}
              
              {/* Кнопка удаления */}
              <Circle
                x={width - 8}
                y={8}
                radius={8}
                fill="#ff4444"
                stroke="#fff"
                strokeWidth={1}
                onClick={(e) => {
                  e.cancelBubble = true;
                  if (onRemoveComponent) {
                    onRemoveComponent(installedComp.id);
                  }
                }}
              />
              <Text
                x={width - 8}
                y={8}
                text="×"
                fontSize={12}
                fill="#fff"
                align="center"
                verticalAlign="middle"
              />
            </>
          )}
          
          {/* Индикатор типа компонента */}
          <Rect
            x={2}
            y={2}
            width={20}
            height={10}
            fill="rgba(255,255,255,0.3)"
            cornerRadius={2}
          />
          <Text
            x={12}
            y={7}
            text={getComponentTypeAbbr(componentType)}
            fontSize={6}
            fill="#fff"
            align="center"
          />
        </Group>
      );
    });
  }, [installedComponents, selectedComponentId, scale, workspaceWidth, workspaceHeight, onComponentPositionChange, onSelectComponent, onRemoveComponent]);

  // Рендеринг подсказок размещения
  const renderPlacementHint = useMemo(() => {
    if (!placementHint) return null;
    
    return (
      <Group>
        {placementHint.hints.map((hint, index) => (
          <Group key={`hint-${index}`}>
            {/* Подсказка с текстом */}
            <Rect
              x={10}
              y={10 + index * 40}
              width={250}
              height={35}
              fill="rgba(255, 152, 0, 0.9)"
              cornerRadius={4}
              shadowColor="rgba(0,0,0,0.3)"
              shadowBlur={10}
            />
            
            <Text
              x={20}
              y={15 + index * 40}
              text={hint.message}
              fontSize={11}
              fill="#fff"
              width={230}
              wrap="word"
            />
            
            {/* Элементы для быстрого действия */}
            {hint.items && (
              <Group x={20} y={30 + index * 40}>
                {hint.items.map((item, itemIndex) => (
                  <Group
                    key={`item-${itemIndex}`}
                    x={itemIndex * 120}
                    onClick={() => handleQuickAction(item)}
                  >
                    <Rect
                      width={110}
                      height={20}
                      fill="rgba(255, 255, 255, 0.2)"
                      cornerRadius={2}
                      stroke="#fff"
                      strokeWidth={1}
                    />
                    <Text
                      x={55}
                      y={10}
                      text={item.action}
                      fontSize={9}
                      fill="#fff"
                      align="center"
                      verticalAlign="middle"
                    />
                  </Group>
                ))}
              </Group>
            )}
          </Group>
        ))}
        
        {/* Стрелки к требуемым элементам */}
        {placementHint.hints.some(h => h.targetComponentId) && (
          <Group>
            {placementHint.hints
              .filter(h => h.targetComponentId)
              .map((hint, index) => {
                const targetComp = installedComponents.find(c => c.component.id === hint.targetComponentId);
                if (!targetComp) return null;
                
                const startX = placementHint.position.x * scale;
                const startY = placementHint.position.y * scale;
                const endX = targetComp.position.x * scale;
                const endY = targetComp.position.y * scale;
                
                return (
                  <Arrow
                    key={`arrow-${index}`}
                    points={[startX, startY, endX, endY]}
                    stroke="#FF9800"
                    strokeWidth={2}
                    fill="#FF9800"
                    pointerLength={10}
                    pointerWidth={10}
                    dash={[5, 5]}
                  />
                );
              })}
          </Group>
        )}
      </Group>
    );
  }, [placementHint, installedComponents, scale]);

  // Рендеринг ошибок размещения
  const renderPlacementErrors = useMemo(() => {
    if (placementErrors.length === 0) return null;
    
    return (
      <Group>
        {placementErrors.map((error, index) => (
          <Group key={`error-${index}`}>
            {/* Фон для ошибки */}
            <Rect
              x={workspaceWidth / 2 - 150}
              y={20 + index * 35}
              width={300}
              height={30}
              fill="rgba(244, 67, 54, 0.9)"
              cornerRadius={4}
              shadowColor="rgba(0,0,0,0.3)"
              shadowBlur={10}
            />
            
            {/* Иконка ошибки */}
            <Text
              x={workspaceWidth / 2 - 135}
              y={25 + index * 35}
              text="⚠️"
              fontSize={14}
            />
            
            {/* Текст ошибки */}
            <Text
              x={workspaceWidth / 2 - 115}
              y={25 + index * 35}
              text={error.message || 'Ошибка размещения'}
              fontSize={12}
              fill="#fff"
              width={230}
              wrap="word"
            />
            
            {/* Подсказка для исправления */}
            {error.fixHint && (
              <Text
                x={workspaceWidth / 2 - 115}
                y={40 + index * 35}
                text={`💡 ${error.fixHint}`}
                fontSize={10}
                fill="#fff"
                fontStyle="italic"
                width={230}
                wrap="word"
              />
            )}
          </Group>
        ))}
      </Group>
    );
  }, [placementErrors, workspaceWidth]);

  // Быстрое действие из подсказки
  const handleQuickAction = (action) => {
    showNotification(`Выполняется: ${action.action}`, 'info');
    // TODO: Реализовать конкретные действия
  };

  // Вспомогательные функции для стилизации
  const getComponentColor = (type) => {
    const colors = {
      'circuit_breaker': '#1976d2', // Синий
      'rcd': '#2e7d32', // Зеленый
      'contactor': '#ed6c02', // Оранжевый
      'relay': '#9c27b0', // Фиолетовый
      'terminal': '#757575', // Серый
      'din_rail': '#8B7355', // Коричневый
      'mounting_panel': '#607d8b', // Сине-серый
      'default': '#4a90e2' // Голубой
    };
    
    return colors[type] || colors.default;
  };

  const darkenColor = (color, percent) => {
    // Простая функция для затемнения цвета
    const num = parseInt(color.replace("#", ""), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) - amt;
    const G = (num >> 8 & 0x00FF) - amt;
    const B = (num & 0x0000FF) - amt;
    return "#" + (0x1000000 + (R<255?R<1?0:R:255)*0x10000 + (G<255?G<1?0:G:255)*0x100 + (B<255?B<1?0:B:255)).toString(16).slice(1);
  };

  const getComponentIcon = (type) => {
    const icons = {
      'circuit_breaker': '⚡',
      'rcd': '🛡️',
      'contactor': '🔄',
      'relay': '📡',
      'terminal': '🔌',
      'din_rail': '📏',
      'mounting_panel': '🧱',
      'default': '🔧'
    };
    
    return icons[type] || icons.default;
  };

  const getComponentTypeAbbr = (type) => {
    const abbrs = {
      'circuit_breaker': 'AB',
      'rcd': 'RCD',
      'contactor': 'CT',
      'relay': 'RL',
      'terminal': 'TR',
      'din_rail': 'DR',
      'mounting_panel': 'MP',
      'default': 'CP'
    };
    
    return abbrs[type] || abbrs.default;
  };

  // Отображение информации о правилах
  const renderRulesInfo = () => {
    if (!enablePlacementRules) return null;
    
    const rules = placementRules?.getRulesForComponent?.({ component_type: 'circuit_breaker' }) || {};
    
    return (
      <Paper sx={{ 
        position: 'absolute', 
        bottom: 10, 
        left: 10, 
        p: 2, 
        maxWidth: 300, 
        bgcolor: 'rgba(255,255,255,0.95)',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(0,0,0,0.1)'
      }}>
        <Typography variant="subtitle2" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <ElectricBolt fontSize="small" color="primary" />
          Интеллектуальные правила
        </Typography>
        
        <List dense>
          {rules.requires && (
            <ListItem sx={{ py: 0.5 }}>
              <ListItemIcon sx={{ minWidth: 36 }}>
                <CheckCircle fontSize="small" color={installedComponents.some(c => rules.requires.includes(c.component.component_type)) ? "success" : "disabled"} />
              </ListItemIcon>
              <ListItemText 
                primary="Требования"
                secondary={rules.messages?.requires || `Требуется: ${rules.requires.join(', ')}`}
                primaryTypographyProps={{ variant: 'caption', fontWeight: 'bold' }}
                secondaryTypographyProps={{ variant: 'caption' }}
              />
            </ListItem>
          )}
          
          {rules.position && (
            <ListItem sx={{ py: 0.5 }}>
              <ListItemIcon sx={{ minWidth: 36 }}>
                <Straighten fontSize="small" color="action" />
              </ListItemIcon>
              <ListItemText 
                primary="Позиционирование"
                secondary={rules.messages?.position || 'Автоматическая привязка'}
                primaryTypographyProps={{ variant: 'caption', fontWeight: 'bold' }}
                secondaryTypographyProps={{ variant: 'caption' }}
              />
            </ListItem>
          )}
          
          {rules.fixHint && (
            <ListItem sx={{ py: 0.5 }}>
              <ListItemIcon sx={{ minWidth: 36 }}>
                <Info fontSize="small" color="info" />
              </ListItemIcon>
              <ListItemText 
                primary="Подсказка"
                secondary={rules.fixHint}
                primaryTypographyProps={{ variant: 'caption', fontWeight: 'bold' }}
                secondaryTypographyProps={{ variant: 'caption' }}
              />
            </ListItem>
          )}
        </List>
      </Paper>
    );
  };

  // Сводка по установленным компонентам
  const renderComponentsSummary = () => {
    const componentCounts = installedComponents.reduce((acc, comp) => {
      const type = comp.component.component_type || 'unknown';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {});
    
    return (
      <Paper sx={{ 
        position: 'absolute', 
        top: 10, 
        right: 10, 
        p: 1.5, 
        bgcolor: 'rgba(255,255,255,0.95)',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(0,0,0,0.1)'
      }}>
        <Typography variant="caption" color="text.secondary" gutterBottom>
          Установлено: {installedComponents.length}
        </Typography>
        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', maxWidth: 200 }}>
          {Object.entries(componentCounts).map(([type, count]) => (
            <Chip
              key={type}
              label={`${getComponentTypeAbbr(type)}: ${count}`}
              size="small"
              sx={{ 
                bgcolor: `${getComponentColor(type)}20`,
                color: getComponentColor(type),
                border: `1px solid ${getComponentColor(type)}40`,
                fontSize: '0.7rem',
                height: 22
              }}
            />
          ))}
        </Box>
      </Paper>
    );
  };

  if (!enclosure) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
        <Alert severity="info" sx={{ maxWidth: 400 }}>
          <AlertTitle>Шкаф не выбран</AlertTitle>
          Выберите шкаф из списка для начала работы
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ position: 'relative', width: '100%', height: '100%' }}>
      {/* Рабочая область */}
      <div ref={drop} style={{ width: '100%', height: '100%' }}>
        <Stage
          width={workspaceWidth}
          height={workspaceHeight}
          ref={stageRef}
          style={{ 
            backgroundColor: '#fafafa',
            border: `1px solid ${isOver ? '#4CAF50' : '#e0e0e0'}`,
            borderRadius: 4,
            cursor: isOver ? 'copy' : 'default'
          }}
        >
          <Layer>
            {/* Сетка */}
            {renderGrid}
            
            {/* DIN-рейки */}
            {renderDinRail}
            
            {/* Установленные компоненты */}
            {renderInstalledComponents}
            
            {/* Подсказки размещения */}
            {renderPlacementHint}
            
            {/* Ошибки размещения */}
            {renderPlacementErrors}
            
            {/* Границы рабочей области */}
            <Rect
              width={workspaceWidth}
              height={workspaceHeight}
              stroke="#90a4ae"
              strokeWidth={1}
              dash={[2, 2]}
              fill="transparent"
            />
            
            {/* Индикатор перетаскивания */}
            {isOver && (
              <Rect
                width={workspaceWidth}
                height={workspaceHeight}
                fill="rgba(76, 175, 80, 0.05)"
                stroke="#4CAF50"
                strokeWidth={2}
                dash={[5, 5]}
                listening={false}
              />
            )}
          </Layer>
        </Stage>
      </div>
      
      {/* Панель информации о правилах */}
      {renderRulesInfo()}
      
      {/* Сводка по компонентам */}
      {renderComponentsSummary()}
      
      {/* Статус бар */}
      <Paper sx={{ 
        position: 'absolute', 
        bottom: 10, 
        right: 10, 
        p: 1,
        display: 'flex',
        gap: 1,
        alignItems: 'center',
        bgcolor: 'rgba(255,255,255,0.95)',
        backdropFilter: 'blur(10px)'
      }}>
        <Chip 
          label={`${Math.round(workspaceWidth / scale)}×${Math.round(workspaceHeight / scale)} мм`}
          size="small"
          variant="outlined"
        />
        <Chip 
          label={`${(scale * 100).toFixed(0)}%`}
          size="small"
          variant="outlined"
        />
        {enablePlacementRules && (
          <Chip 
            icon={<CheckCircle fontSize="small" />}
            label="Правила"
            size="small"
            color="success"
            variant="outlined"
          />
        )}
      </Paper>
      
      {/* Snackbar для уведомлений */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert 
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default CabinetWorkspace;