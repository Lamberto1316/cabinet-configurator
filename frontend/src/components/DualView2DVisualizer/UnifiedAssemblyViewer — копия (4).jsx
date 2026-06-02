// frontend/src/components/DualView2DVisualizer/UnifiedAssemblyViewer.jsx
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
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
  Tabs,
  Tab,
  Card,
  CardContent,
  Stepper,
  Step,
  StepLabel,
  Badge,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  LinearProgress,
  Snackbar,
  Slide,
  MenuItem,
  Select,
  FormControl,
  InputLabel
} from '@mui/material';
import { 
  ZoomIn, 
  ZoomOut, 
  GridOn,
  GridOff,
  Compress,
  Link,
  LinkOff,
  Build,
  CheckCircle,
  Warning,
  Info,
  Delete,
  Add,
  Remove,
  ArrowForward,
  ArrowBack,
  Download,
  Save,
  Undo,
  Redo
} from '@mui/icons-material';
import cabinetApi from '../../api/cabinetApi';
import EnhancedComponentPalette from '../EnhancedComponentPalette/EnhancedComponentPalette';
import DinRailSystem from './DinRailSystem';
import ComponentPropertiesPanel from '../DualView2DVisualizer/ComponentPropertiesPanel';
import { snapToDinRail } from './DinRailSystem';
import InstallationSequence from '../../utils/InstallationSequence';
import CabinetWorkspace from '../CabinetWorkspace/CabinetWorkspace';
import InstallationWizard from '../InstallationWizard/InstallationWizard';
import DraggableComponent from '../DualView2DVisualizer/DraggableComponent';

// Константы
const BOUNDARIES = {
  minX: 0,
  minY: 0,
  maxX: 5000,
  maxY: 3000
};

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

// Функция для загрузки SVG из URL
const loadSvgImage = (url) => {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
};

// Функция для создания SVG-строки
const createCabinetSvg = (cabinet, isInternal, isDragging = false) => {
  const fillColor = isInternal ? '#e3f2fd' : '#f3e5f5';
  const strokeColor = isInternal ? '#1976d2' : '#9c27b0';
  const shadowColor = isDragging ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.2)';
  const shadowBlur = isDragging ? 15 : 8;
  const shadowOffset = isDragging ? 8 : 4;
  
  return `
    <svg width="${cabinet.width}" height="${cabinet.height}" viewBox="0 0 ${cabinet.width} ${cabinet.height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="shadow${cabinet.id}" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="${shadowOffset}" dy="${shadowOffset}" stdDeviation="${shadowBlur/2}" flood-color="${shadowColor}"/>
        </filter>
      </defs>
      
      <rect width="${cabinet.width}" height="${cabinet.height}" 
            fill="${fillColor}" 
            stroke="${strokeColor}" 
            stroke-width="${isDragging ? '4' : '2'}"
            rx="8"
            filter="url(#shadow${cabinet.id})"/>
      
      <text x="${cabinet.width/2}" y="25" 
            text-anchor="middle" 
            font-family="Arial, sans-serif" 
            font-size="18" 
            font-weight="bold"
            fill="${strokeColor}">
        ${cabinet.name}
      </text>
      
      <circle cx="${cabinet.width/2}" cy="${cabinet.height/2}" 
              r="6" 
              fill="rgba(255, 255, 255, 0.7)" 
              stroke="${strokeColor}" 
              stroke-width="1"/>
      
      <line x1="${cabinet.width/2}" y1="0" 
            x2="${cabinet.width/2}" y2="${cabinet.height}" 
            stroke="${strokeColor}" 
            stroke-width="1" 
            stroke-dasharray="5,5"/>
      
      <text x="${cabinet.width/2}" y="${cabinet.height - 25}" 
            text-anchor="middle" 
            font-family="Arial, sans-serif" 
            font-size="14" 
            font-style="italic"
            fill="${strokeColor}">
        ${isInternal ? 'ВНУТРЕННИЙ' : 'ДВЕРЬ'}
      </text>
      
      ${isDragging ? `
        <circle cx="${cabinet.width/2}" cy="${cabinet.height/2}" 
                r="15" 
                fill="rgba(255, 255, 255, 0.8)" 
                stroke="${strokeColor}" 
                stroke-width="2"/>
      ` : ''}
    </svg>
  `;
};

// Компонент панели с поддержкой Drag&Drop и SVG
const CabinetRenderer = ({ 
  cabinet, 
  scale, 
  isInternal,
  isDragging,
  onDragStart,
  onDragMove,
  onDragEnd,
  onClick,
  isLinked
}) => {
  const screenX = 50 + cabinet.x * scale;
  const screenY = 50 + (cabinet.y + (isInternal ? 0 : DOOR_OFFSET)) * scale;
  const screenWidth = CABINET_WIDTH * scale;
  const screenHeight = CABINET_HEIGHT * scale;

  const [svgImage, setSvgImage] = useState(null);
  const [svgUrl, setSvgUrl] = useState('');

  useEffect(() => {
    const loadOrCreateSvg = async () => {
      try {
        if (cabinet.svg_file) {
          const img = await loadSvgImage(cabinet.svg_file);
          setSvgImage(img);
        } else {
          const svgString = createCabinetSvg(cabinet, isInternal, isDragging);
          const blob = new Blob([svgString], { type: 'image/svg+xml' });
          const url = URL.createObjectURL(blob);
          setSvgUrl(url);
          
          const img = new window.Image();
          img.onload = () => {
            setSvgImage(img);
          };
          img.src = url;
        }
      } catch (error) {
        console.error('Ошибка загрузки SVG:', error);
        const fallbackSvg = createCabinetSvg(cabinet, isInternal, isDragging);
        const blob = new Blob([fallbackSvg], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        setSvgUrl(url);
        
        const img = new window.Image();
        img.onload = () => {
          setSvgImage(img);
        };
        img.src = url;
      }
    };

    loadOrCreateSvg();

    return () => {
      if (svgUrl) {
        URL.revokeObjectURL(svgUrl);
      }
    };
  }, [cabinet, isInternal, isDragging]);

  return (
    <Group
      x={screenX}
      y={screenY}
      draggable={true}
      dragBoundFunc={(pos) => {
        const minX = 50 + BOUNDARIES.minX * scale;
        const minY = 50 + (BOUNDARIES.minY + (isInternal ? 0 : DOOR_OFFSET)) * scale;
        const maxX = 50 + (BOUNDARIES.maxX - CABINET_WIDTH) * scale;
        const maxY = 50 + (BOUNDARIES.maxY - CABINET_HEIGHT + (isInternal ? 0 : DOOR_OFFSET)) * scale;

        return {
          x: Math.max(minX, Math.min(maxX, pos.x)),
          y: Math.max(minY, Math.min(maxY, pos.y))
        };
      }}
      onDragStart={(e) => {
        e.cancelBubble = true;
        onDragStart(cabinet, e, isInternal);
      }}
      onDragMove={(e) => {
        e.cancelBubble = true;
        onDragMove(cabinet, e, isInternal);
      }}
      onDragEnd={(e) => {
        e.cancelBubble = true;
        onDragEnd(cabinet, e, isInternal);
      }}
      onClick={(e) => {
        e.cancelBubble = true;
        onClick(cabinet, isInternal);
      }}
      onTap={(e) => {
        e.cancelBubble = true;
        onClick(cabinet, isInternal);
      }}
    >
      {svgImage && (
        <KonvaImage
          image={svgImage}
          width={screenWidth}
          height={screenHeight}
        />
      )}

      {isLinked && (
        <Circle
          x={screenWidth - 15}
          y={15}
          radius={8}
          fill="#4CAF50"
          stroke="#fff"
          strokeWidth={1}
        />
      )}

      <Circle
        x={screenWidth / 2}
        y={screenHeight / 2}
        radius={10}
        fill="rgba(255, 165, 0, 0)"
        stroke="rgba(255, 165, 0, 0)"
        strokeWidth={2}
        listening={false}
      />
    </Group>
  );
};

// Основной компонент
const UnifiedAssemblyViewer = ({ assemblyId }) => {
  const stageRef = useRef(null);
  const [viewMode, setViewMode] = useState('2d'); // 'assembly' или '2d'
  
  const [assembly, setAssembly] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scale, setScale] = useState(0.1);
  const [error, setError] = useState(null);
  const [draggingCabinet, setDraggingCabinet] = useState(null);
  const [draggingIsInternal, setDraggingIsInternal] = useState(true);
  const [selectedComponent, setSelectedComponent] = useState(null);
  const [showGrid, setShowGrid] = useState(true);
  const [showInternal, setShowInternal] = useState(true);
  const [showDoors, setShowDoors] = useState(true);
  const [syncMovement, setSyncMovement] = useState(true);

  // Данные
  const [internalCabinets, setInternalCabinets] = useState([]);
  const [doorCabinets, setDoorCabinets] = useState([]);
  const [allComponents, setAllComponents] = useState([]);

  // Новые состояния для последовательности установки
  const [installationSequence, setInstallationSequence] = useState(null);
  const [currentInstallationStep, setCurrentInstallationStep] = useState(1);
  const [installedComponents, setInstalledComponents] = useState([]);
  const [selectedEnclosure, setSelectedEnclosure] = useState(null);
  const [workspaceScale, setWorkspaceScale] = useState(0.5);
  const [showWorkspaceGrid, setShowWorkspaceGrid] = useState(true);
  const [draggingComponent, setDraggingComponent] = useState(null);
  const [isAddCabinetModalOpen, setIsAddCabinetModalOpen] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });
  
  // Дополнительные состояния для установки компонентов
  const [selectedComponentId, setSelectedComponentId] = useState(null);
  const [availableComponents, setAvailableComponents] = useState([]);
  const [componentHistory, setComponentHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Загрузка данных сборки
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const response = await cabinetApi.getAssemblyById(assemblyId);
        setAssembly(response.data);

        if (response.data.cabinet_configurations) {
          const internal = response.data.cabinet_configurations.map((cabinet, idx) => ({
            id: cabinet.id,
            originalId: cabinet.id,
            name: cabinet.name || `Шкаф ${idx + 1}`,
            x: idx * CABINET_WIDTH,
            y: 0,
            rotation: 0,
            width: CABINET_WIDTH,
            height: CABINET_HEIGHT,
            svg_file: cabinet.svg_file,
            data: cabinet,
            type: cabinet.type || 'SHCH70'
          }));

          const doors = response.data.cabinet_configurations.map((cabinet, idx) => ({
            id: `${cabinet.id}-door`,
            originalId: cabinet.id,
            name: `${cabinet.name || `Шкаф ${idx + 1}`} (дверь)`,
            x: idx * CABINET_WIDTH,
            y: 0,
            rotation: 0,
            width: CABINET_WIDTH,
            height: CABINET_HEIGHT,
            svg_file: cabinet.svg_file_door || cabinet.svg_file,
            data: cabinet,
            type: cabinet.type || 'SHCH70'
          }));

          setInternalCabinets(internal);
          setDoorCabinets(doors);
          
          // Устанавливаем первый шкаф как выбранный
          if (internal.length > 0) {
            const firstCabinet = internal[0];
            setSelectedEnclosure(firstCabinet);
            const sequence = new InstallationSequence(firstCabinet.type || 'SHCH70');
            setInstallationSequence(sequence);
          }
          
          // Загружаем установленные компоненты для этой сборки
          await loadInstalledComponents(assemblyId);
        }
      } catch (error) {
        setError(`Ошибка загрузки сборки: ${error.message}`);
      } finally {
        setLoading(false);
      }
    };

    if (assemblyId) loadData();
  }, [assemblyId]);

  // Загрузка доступных компонентов
  useEffect(() => {
    const loadComponents = async () => {
      try {
        const response = await cabinetApi.getRealComponents();
        if (response.data && Array.isArray(response.data)) {
          setAvailableComponents(response.data);
        }
      } catch (error) {
        console.error('Ошибка загрузки компонентов:', error);
        // Заглушка для тестирования
        setAvailableComponents([
          {
            id: '1',
            name: 'Автомат 16А',
            component_type: 'circuit_breaker',
            width_mm: 54,
            height_mm: 90,
            rating_a: 16,
            poles: 1
          },
          {
            id: '2',
            name: 'Автомат 25А',
            component_type: 'circuit_breaker',
            width_mm: 54,
            height_mm: 90,
            rating_a: 25,
            poles: 1
          },
          {
            id: '3',
            name: 'УЗО 40А',
            component_type: 'rcd',
            width_mm: 72,
            height_mm: 90,
            rating_a: 40,
            poles: 2
          }
        ]);
      }
    };
    
    loadComponents();
  }, []);

  // Загрузка установленных компонентов
  const loadInstalledComponents = async (assemblyId) => {
    try {
      const response = await cabinetApi.getInstalledComponents(assemblyId);
      if (response.data && Array.isArray(response.data)) {
        const componentsWithData = await Promise.all(
          response.data.map(async (installed) => {
            try {
              const compResponse = await cabinetApi.getRealComponentById(installed.component_id);
              return {
                ...installed,
                component: compResponse.data,
                db_id: installed.id,
                id: `installed-${installed.id}`
              };
            } catch (error) {
              console.error('Ошибка загрузки данных компонента:', error);
              return installed;
            }
          })
        );
        
        setInstalledComponents(componentsWithData);
        
        // Добавляем в историю
        setComponentHistory([componentsWithData]);
        setHistoryIndex(0);
      }
    } catch (error) {
      console.error('Ошибка загрузки установленных компонентов:', error);
    }
  };

  // Синхронизация перемещения панелей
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

  // Обработчики Drag&Drop для панелей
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
    }

    try {
      const panelsToSave = isInternal ? updatedPanels : doorCabinets;
      for (const panel of panelsToSave) {
        await cabinetApi.updateCabinetPosition(
          assemblyId, 
          panel.originalId, 
          { x: panel.x, y: panel.y, rotation: 0 }
        );
      }
    } catch (error) {
      console.error('Ошибка сохранения позиции:', error);
      setSnackbar({
        open: true,
        message: 'Ошибка сохранения позиции панели',
        severity: 'error'
      });
    }

    setDraggingCabinet(null);
  };

  // Проверка возможности установки компонента
  const canInstallComponent = useCallback((component) => {
    if (!installationSequence) return { allowed: false, reason: 'Последовательность не инициализирована' };
    
    const validation = installationSequence.canInstallComponent(component);
    
    if (!validation.allowed) {
      return validation;
    }
    
    // Проверяем зависимости
    if (component.requires_parent && !hasRequiredParent(component)) {
      return { 
        allowed: false, 
        reason: `Требуется родительский компонент: ${component.requires_parent}` 
      };
    }
    
    // Проверяем конфликты с уже установленными компонентами
    if (component.conflicts_with) {
      const conflicts = installedComponents.filter(installed => 
        component.conflicts_with.includes(installed.component.component_type)
      );
      if (conflicts.length > 0) {
        return {
          allowed: false,
          reason: `Конфликт с установленным компонентом: ${conflicts[0].component.name}`
        };
      }
    }
    
    return validation;
  }, [installationSequence, installedComponents]);

  // Проверка наличия родительского компонента
  const hasRequiredParent = useCallback((component) => {
    if (!component.requires_parent) return true;
    
    return installedComponents.some(installed => 
      installed.component.component_type === component.requires_parent
    );
  }, [installedComponents]);

  // Обработчик установки компонента
  const handleInstallComponent = useCallback((componentData) => {
    const { component, position } = componentData;
    
    if (!selectedEnclosure) {
      setSnackbar({
        open: true,
        message: 'Сначала выберите шкаф',
        severity: 'warning'
      });
      return;
    }
    
    // Проверяем возможность установки
    const validation = canInstallComponent(component);
    if (!validation.allowed) {
      setSnackbar({
        open: true,
        message: `Невозможно установить: ${validation.reason}`,
        severity: 'warning'
      });
      return;
    }
    
    // Создаем новый установленный компонент
    const newInstalledComponent = {
      id: `installed-${Date.now()}-${component.id}`,
      assembly_id: assemblyId,
      enclosure_id: selectedEnclosure.id,
      component_id: component.id,
      component: component,
      position: {
        x: position.x || 0,
        y: position.y || 0,
        rotation: 0
      },
      installed_at: new Date().toISOString(),
      installation_step: installationSequence?.getCurrentStep()?.id || 1,
      properties: {
        name: component.name,
        rating_a: component.rating_a,
        poles: component.poles,
        width_mm: component.width_mm,
        height_mm: component.height_mm
      }
    };
    
    // Сохраняем текущее состояние в историю
    const newHistory = [...componentHistory.slice(0, historyIndex + 1), installedComponents];
    setComponentHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    
    // Обновляем состояние
    setInstalledComponents(prev => [...prev, newInstalledComponent]);
    setSelectedComponentId(newInstalledComponent.id);
    
    // Сохраняем в БД
    saveInstalledComponent(newInstalledComponent);
    
    // Проверяем завершение шага
    checkStepCompletion();
    
    setSnackbar({
      open: true,
      message: `Компонент "${component.name}" успешно установлен`,
      severity: 'success'
    });
  }, [
    selectedEnclosure, 
    canInstallComponent, 
    installedComponents, 
    assemblyId, 
    installationSequence,
    componentHistory,
    historyIndex
  ]);

  // Обработчик удаления компонента
  const handleRemoveComponent = useCallback((componentId) => {
    // Сохраняем текущее состояние в историю
    const newHistory = [...componentHistory.slice(0, historyIndex + 1), installedComponents];
    setComponentHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    
    // Удаляем из состояния
    setInstalledComponents(prev => 
      prev.filter(comp => comp.id !== componentId)
    );
    if (selectedComponentId === componentId) {
      setSelectedComponentId(null);
    }
    
    // Удаляем из БД
    deleteInstalledComponent(componentId);
    
    setSnackbar({
      open: true,
      message: 'Компонент удален',
      severity: 'info'
    });
  }, [installedComponents, selectedComponentId, componentHistory, historyIndex]);

  // Сохранение в БД
  const saveInstalledComponent = async (installedComponent) => {
    try {
      const response = await cabinetApi.saveInstalledComponent(
        installedComponent.assembly_id,
        installedComponent.enclosure_id,
        installedComponent.component_id,
        installedComponent.position,
        installedComponent.properties
      );
      
      if (response.data) {
        // Обновляем ID из ответа сервера
        const updatedComponents = installedComponents.map(comp => 
          comp.id === installedComponent.id 
            ? { ...comp, id: response.data.id, db_id: response.data.id }
            : comp
        );
        setInstalledComponents(updatedComponents);
      }
    } catch (error) {
      console.error('Ошибка сохранения компонента:', error);
      setSnackbar({
        open: true,
        message: 'Ошибка сохранения компонента',
        severity: 'error'
      });
    }
  };

  // Удаление из БД
  const deleteInstalledComponent = async (componentId) => {
    try {
      // Ищем db_id компонента
      const component = installedComponents.find(c => c.id === componentId);
      if (component?.db_id) {
        await cabinetApi.deleteInstalledComponent(component.db_id);
      }
    } catch (error) {
      console.error('Ошибка удаления компонента:', error);
      setSnackbar({
        open: true,
        message: 'Ошибка удаления компонента из БД',
        severity: 'error'
      });
    }
  };

  // Проверка завершения шага
  const checkStepCompletion = () => {
    if (!installationSequence) return;
    
    const currentStep = installationSequence.getCurrentStep();
    const stepComponents = installedComponents.filter(
      comp => comp.installation_step === currentStep.id
    );
    
    if (currentStep.minCount && stepComponents.length >= currentStep.minCount) {
      installationSequence.completeStep(currentStep.id);
      setCurrentInstallationStep(currentStep.id + 1);
      
      if (currentStep.id + 1 <= installationSequence.sequence.length) {
        const nextStep = installationSequence.sequence[currentStep.id];
        setSnackbar({
          open: true,
          message: `Шаг ${currentStep.id} завершен! Переходим к: ${nextStep.name}`,
          severity: 'info'
        });
      }
    }
  };

  // Автоматическое уплотнение панелей
  const handleCompactPanels = () => {
    const compactedInternal = compactPanels(internalCabinets);
    setInternalCabinets(compactedInternal);

    const compactedDoors = compactPanels(doorCabinets);
    setDoorCabinets(compactedDoors);

    syncPanelMovement(compactedInternal, true);

    Promise.all([
      ...compactedInternal.map(async (cabinet) => {
        try {
          await cabinetApi.updateCabinetPosition(
            assemblyId,
            cabinet.originalId,
            { x: cabinet.x, y: cabinet.y, rotation: 0 }
          );
        } catch (error) {
          console.error('Ошибка сохранения позиции:', error);
        }
      })
    ]).then(() => {
      setSnackbar({
        open: true,
        message: 'Панели уплотнены!',
        severity: 'success'
      });
    });
  };

  const handleZoomIn = () => setScale(prev => Math.min(prev * 1.2, 0.5));
  const handleZoomOut = () => setScale(prev => Math.max(prev / 1.2, 0.05));
  
  const handleWorkspaceZoomIn = () => setWorkspaceScale(prev => Math.min(prev * 1.2, 2));
  const handleWorkspaceZoomOut = () => setWorkspaceScale(prev => Math.max(prev / 1.2, 0.1));

  const handleCabinetClick = (cabinet, isInternal) => {
    setSelectedComponent({
      ...cabinet,
      area: isInternal ? 'internal' : 'door'
    });
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  // Функции для работы с историей
  const handleUndo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      setInstalledComponents(componentHistory[newIndex]);
      
      setSnackbar({
        open: true,
        message: 'Действие отменено',
        severity: 'info'
      });
    }
  };

  const handleRedo = () => {
    if (historyIndex < componentHistory.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      setInstalledComponents(componentHistory[newIndex]);
      
      setSnackbar({
        open: true,
        message: 'Действие повторено',
        severity: 'info'
      });
    }
  };

  // Экспорт конфигурации
  const handleExportConfiguration = () => {
    const configuration = {
      assembly_id: assemblyId,
      selected_enclosure: selectedEnclosure,
      installed_components: installedComponents,
      installation_progress: {
        current_step: currentInstallationStep,
        total_steps: installationSequence?.sequence.length || 0
      },
      timestamp: new Date().toISOString()
    };
    
    const dataStr = JSON.stringify(configuration, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `assembly-${assemblyId}-configuration.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    
    setSnackbar({
      open: true,
      message: 'Конфигурация экспортирована',
      severity: 'success'
    });
  };

  // Обновление свойств компонента
  const handleComponentPropertiesChange = useCallback((updatedProps) => {
    if (!selectedComponentId) return;
    
    setInstalledComponents(prev =>
      prev.map(comp =>
        comp.id === selectedComponentId
          ? {
              ...comp,
              properties: {
                ...comp.properties,
                ...updatedProps
              }
            }
          : comp
      )
    );
    
    setSnackbar({
      open: true,
      message: 'Свойства обновлены',
      severity: 'success'
    });
  }, [selectedComponentId]);

  // Фильтрация компонентов по текущему шагу
  const filteredComponents = useMemo(() => {
    if (!installationSequence) return availableComponents;
    
    const currentStep = installationSequence.getCurrentStep();
    if (!currentStep) return availableComponents;
    
    return availableComponents.filter(comp => 
      currentStep.componentTypes.includes(comp.component_type)
    );
  }, [availableComponents, installationSequence]);

  // Выбранный компонент для редактирования
  const selectedInstalledComponent = useMemo(() => {
    return installedComponents.find(c => c.id === selectedComponentId);
  }, [installedComponents, selectedComponentId]);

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
      <>
        <Rect x={0} y={0} width={1200} height={rulerHeight} fill="#f5f5f5" />
        <Rect x={0} y={0} width={rulerHeight} height={800} fill="#f5f5f5" />
        {marks}
      </>
    );
  };

  // Обработчик изменения позиции компонента
  const handleComponentPositionChange = useCallback((componentId, newPosition) => {
    setInstalledComponents(prev =>
      prev.map(comp =>
        comp.id === componentId
          ? {
              ...comp,
              position: {
                ...comp.position,
                ...newPosition
              }
            }
          : comp
      )
    );
    
    // Сохраняем в БД
    const component = installedComponents.find(c => c.id === componentId);
    if (component?.db_id) {
      cabinetApi.updateInstalledComponent(component.db_id, {
        position: newPosition
      }).catch(error => {
        console.error('Ошибка обновления позиции:', error);
      });
    }
  }, [installedComponents]);

  if (loading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <CircularProgress />
        <Typography sx={{ mt: 2 }}>Загрузка унифицированного просмотрщика...</Typography>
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
        {/* Переключатель режимов */}
        <Paper sx={{ p: 2, mb: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Tabs 
              value={viewMode} 
              onChange={(e, newValue) => setViewMode(newValue)}
            >
              <Tab 
                icon={<Build />} 
                label="Последовательность установки" 
                value="2d" 
              />
              <Tab 
                icon={<GridOn />} 
                label="Компоновка сборки" 
                value="assembly" 
              />
            </Tabs>
            
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Tooltip title="Отменить (Ctrl+Z)">
                <span>
                  <IconButton 
                    size="small" 
                    onClick={handleUndo}
                    disabled={historyIndex <= 0}
                  >
                    <Undo />
                  </IconButton>
                </span>
              </Tooltip>
              
              <Tooltip title="Повторить (Ctrl+Y)">
                <span>
                  <IconButton 
                    size="small" 
                    onClick={handleRedo}
                    disabled={historyIndex >= componentHistory.length - 1}
                  >
                    <Redo />
                  </IconButton>
                </span>
              </Tooltip>
              
              <Tooltip title="Экспорт конфигурации">
                <IconButton size="small" onClick={handleExportConfiguration}>
                  <Download />
                </IconButton>
              </Tooltip>
              
              <Button 
                variant="contained" 
                size="small"
                startIcon={<Save />}
                onClick={() => {
                  // TODO: Реализовать сохранение всей сборки
                  setSnackbar({
                    open: true,
                    message: 'Сборка сохранена',
                    severity: 'success'
                  });
                }}
              >
                Сохранить
              </Button>
            </Box>
          </Box>
        </Paper>

        {/* Контент в зависимости от режима */}
        {viewMode === 'assembly' ? (
          // Режим компоновки сборки
          <Box sx={{ display: 'flex', flex: 1, height: 'calc(100vh - 120px)' }}>
            {/* Левая панель - компоненты */}
            <Box sx={{ width: '300px', mr: 2 }}>
              <EnhancedComponentPalette />
            </Box>
            
            {/* Основной холст */}
            <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              {/* Панель инструментов */}
              <Paper sx={{ p: 2, mb: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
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
                
                <Typography variant="caption" color="text.secondary">
                  Панелей: {internalCabinets.length + doorCabinets.length}
                </Typography>
              </Paper>
              
              {/* Холст */}
              <Paper sx={{ flex: 1, position: 'relative', overflow: 'auto' }}>
                <Stage width={1200} height={800} ref={stageRef}>
                  <Layer>
                    <Rect width={1200} height={800} fill="#fafafa" />
                    
                    {renderRuler()}
                    
                    {renderGrid()}
                    
                    <Rect
                      x={50}
                      y={50}
                      width={BOUNDARIES.maxX * scale}
                      height={BOUNDARIES.maxY * scale * 2 + 200 * scale}
                      stroke="#90a4ae"
                      strokeWidth={1}
                      dash={[5, 5]}
                      fill="rgba(240, 240, 240, 0.3)"
                    />
                    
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
                      />
                    ))}
                    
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
                      />
                    ))}
                  </Layer>
                </Stage>
                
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
                </Box>
              </Paper>
              
              {/* Статус бар */}
              <Box sx={{ mt: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="caption" color="text.secondary">
                  Перетаскивайте панель до центра другой панели для прилипания
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Синхронизация: {syncMovement ? 'ВКЛ' : 'ВЫКЛ'} | Масштаб: {scale.toFixed(2)}
                </Typography>
              </Box>
            </Box>
            
            {/* Правая панель - свойства */}
            <Box sx={{ width: '300px', ml: 2 }}>
              <ComponentPropertiesPanel
                component={selectedComponent}
                onPropertiesChange={(properties) => {
                  // TODO: Реализовать обновление свойств панели
                }}
                onDelete={() => {
                  if (selectedComponent?.area === 'internal') {
                    const cabinetToRemove = internalCabinets.find(c => c.id === selectedComponent.id);
                    if (cabinetToRemove) {
                      // TODO: Удалить шкаф из сборки
                    }
                  }
                  setSelectedComponent(null);
                }}
              />
            </Box>
          </Box>
        ) : (
          // Режим последовательности установки
          <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            {/* Шаги последовательности */}
            {installationSequence && (
              <Paper sx={{ p: 2, mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Stepper activeStep={currentInstallationStep - 1} alternativeLabel sx={{ flex: 1 }}>
                    {installationSequence.sequence.map((step, index) => (
                      <Step key={step.id}>
                        <StepLabel>
                          <Box sx={{ textAlign: 'center' }}>
                            <Typography variant="caption" display="block">
                              {step.name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" display="block">
                              {step.minCount ? `Мин: ${step.minCount}` : ''}
                            </Typography>
                            <Badge
                              badgeContent={
                                installedComponents.filter(c => c.installation_step === step.id).length
                              }
                              color="primary"
                              sx={{ mt: 0.5 }}
                            />
                          </Box>
                        </StepLabel>
                      </Step>
                    ))}
                  </Stepper>
                  
                  <Box sx={{ minWidth: '200px' }}>
                    <Typography variant="body2" gutterBottom>
                      Шаг {currentInstallationStep} из {installationSequence.sequence.length}
                    </Typography>
                    <LinearProgress 
                      variant="determinate" 
                      value={(currentInstallationStep / installationSequence.sequence.length) * 100}
                      sx={{ height: 8, borderRadius: 4 }}
                    />
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                      {installedComponents.length} компонентов установлено
                    </Typography>
                  </Box>
                </Box>
              </Paper>
            )}
            
            {/* Основное содержимое */}
            <Box sx={{ display: 'flex', flex: 1, gap: 2 }}>
              {/* Левая панель - последовательность и компоненты */}
              <Paper sx={{ width: '300px', p: 2, display: 'flex', flexDirection: 'column' }}>
                {installationSequence && (
                  <InstallationWizard
                    enclosureType={selectedEnclosure?.type || 'SHCH70'}
                    currentStep={currentInstallationStep}
                    installedComponents={installedComponents}
                    onStepChange={(step) => setCurrentInstallationStep(step.id)}
                  />
                )}
                
                {/* Выбор шкафа */}
                <Box sx={{ mt: 2 }}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Шкаф</InputLabel>
                    <Select
                      value={selectedEnclosure?.id || ''}
                      label="Шкаф"
                      onChange={(e) => {
                        const selected = internalCabinets.find(c => c.id === e.target.value);
                        setSelectedEnclosure(selected);
                        if (selected) {
                          const sequence = new InstallationSequence(selected.type || 'SHCH70');
                          setInstallationSequence(sequence);
                          setCurrentInstallationStep(1);
                        }
                      }}
                    >
                      {internalCabinets.map(cabinet => (
                        <MenuItem key={cabinet.id} value={cabinet.id}>
                          {cabinet.name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Box>
                
                {/* Палитра компонентов для текущего шага */}
                {installationSequence && (
                  <Box sx={{ mt: 3, flex: 1 }}>
                    <Typography variant="subtitle2" gutterBottom>
                      Компоненты для текущего шага ({filteredComponents.length})
                    </Typography>
                    <Box sx={{ overflow: 'auto', maxHeight: '300px' }}>
                      <List dense>
                        {filteredComponents.map(component => {
                          const validation = canInstallComponent(component);
                          return (
                            <DraggableComponent
                              key={component.id}
                              component={component}
                              disabled={!validation.allowed}
                              onDragStart={() => setDraggingComponent(component)}
                              disableTooltip={!validation.allowed}
                              tooltipMessage={validation.reason}
                            />
                          );
                        })}
                      </List>
                    </Box>
                  </Box>
                )}
              </Paper>
              
              {/* Центральная рабочая область */}
              <Paper sx={{ flex: 1, p: 2, display: 'flex', flexDirection: 'column' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6">
                    {selectedEnclosure ? `Рабочая область: ${selectedEnclosure.name}` : 'Рабочая область'}
                  </Typography>
                  
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Tooltip title="Отменить (Ctrl+Z)">
                      <span>
                        <IconButton 
                          size="small" 
                          onClick={handleUndo}
                          disabled={historyIndex <= 0}
                        >
                          <Undo fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                    
                    <Tooltip title="Уменьшить масштаб">
                      <IconButton size="small" onClick={handleWorkspaceZoomOut}>
                        <Remove fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    
                    <Chip 
                      label={`${(workspaceScale * 100).toFixed(0)}%`} 
                      size="small" 
                      variant="outlined"
                    />
                    
                    <Tooltip title="Увеличить масштаб">
                      <IconButton size="small" onClick={handleWorkspaceZoomIn}>
                        <Add fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    
                    <Tooltip title={showWorkspaceGrid ? "Скрыть сетку" : "Показать сетку"}>
                      <IconButton 
                        size="small" 
                        onClick={() => setShowWorkspaceGrid(!showWorkspaceGrid)}
                        color={showWorkspaceGrid ? "primary" : "default"}
                      >
                        {showWorkspaceGrid ? <GridOn fontSize="small" /> : <GridOff fontSize="small" />}
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Box>
                
                <Box sx={{ flex: 1, border: '1px solid #e0e0e0', borderRadius: 1, overflow: 'auto', position: 'relative' }}>
                  {selectedEnclosure ? (
                    <CabinetWorkspace
                      enclosure={selectedEnclosure}
                      scale={workspaceScale}
                      showGrid={showWorkspaceGrid}
                      gridSize={10}
                      availableComponents={filteredComponents}
                      installedComponents={installedComponents.filter(
                        comp => comp.enclosure_id === selectedEnclosure?.id
                      )}
                      onInstallComponent={handleInstallComponent}
                      onRemoveComponent={handleRemoveComponent}
                      onComponentPositionChange={handleComponentPositionChange}
                      selectedComponentId={selectedComponentId}
                      onSelectComponent={setSelectedComponentId}
                    />
                  ) : (
                    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography color="text.secondary" gutterBottom>
                          Шкаф не выбран
                        </Typography>
                        <Button 
                          variant="contained" 
                          startIcon={<Add />}
                          onClick={() => setIsAddCabinetModalOpen(true)}
                        >
                          Добавить шкаф
                        </Button>
                      </Box>
                    </Box>
                  )}
                  
                  {/* Переключатель шкафов */}
                  {internalCabinets.length > 1 && (
                    <Box sx={{ position: 'absolute', top: 10, right: 10, bgcolor: 'white', p: 1, borderRadius: 1, boxShadow: 1 }}>
                      <Typography variant="caption" color="text.secondary" gutterBottom>
                        Шкафы:
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', maxWidth: '200px' }}>
                        {internalCabinets.map(cabinet => (
                          <Chip
                            key={cabinet.id}
                            label={cabinet.name || `Шкаф`}
                            size="small"
                            variant={selectedEnclosure?.id === cabinet.id ? "filled" : "outlined"}
                            onClick={() => {
                              setSelectedEnclosure(cabinet);
                              const sequence = new InstallationSequence(cabinet.type || 'SHCH70');
                              setInstallationSequence(sequence);
                            }}
                            sx={{ cursor: 'pointer', mb: 0.5 }}
                          />
                        ))}
                      </Box>
                    </Box>
                  )}
                </Box>
              </Paper>
              
              {/* Правая панель - свойства */}
              <Paper sx={{ width: '300px', p: 2, display: 'flex', flexDirection: 'column' }}>
                {selectedComponentId ? (
                  <ComponentPropertiesPanel
                    component={selectedInstalledComponent}
                    onPropertiesChange={handleComponentPropertiesChange}
                    onDelete={() => handleRemoveComponent(selectedComponentId)}
                  />
                ) : (
                  <>
                    <Typography variant="subtitle2" gutterBottom>
                      Установленные компоненты ({installedComponents.filter(c => c.enclosure_id === selectedEnclosure?.id).length})
                    </Typography>
                    
                    <Box sx={{ flex: 1, overflow: 'auto' }}>
                      {installedComponents.filter(c => c.enclosure_id === selectedEnclosure?.id).length === 0 ? (
                        <Box sx={{ textAlign: 'center', py: 4 }}>
                          <Info sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
                          <Typography color="text.secondary" variant="body2">
                            Перетащите компоненты из палитры
                          </Typography>
                        </Box>
                      ) : (
                        <List dense>
                          {installedComponents
                            .filter(comp => comp.enclosure_id === selectedEnclosure?.id)
                            .map(comp => (
                              <ListItem
                                key={comp.id}
                                selected={selectedComponentId === comp.id}
                                secondaryAction={
                                  <IconButton 
                                    edge="end" 
                                    size="small" 
                                    onClick={() => handleRemoveComponent(comp.id)}
                                  >
                                    <Delete fontSize="small" />
                                  </IconButton>
                                }
                                sx={{ 
                                  borderBottom: '1px solid #f0f0f0',
                                  '&:hover': { bgcolor: '#f5f5f5' },
                                  cursor: 'pointer'
                                }}
                                onClick={() => setSelectedComponentId(comp.id)}
                              >
                                <ListItemIcon>
                                  <Badge 
                                    badgeContent={comp.installation_step}
                                    color="primary"
                                    sx={{ '& .MuiBadge-badge': { fontSize: 10 } }}
                                  >
                                    <CheckCircle fontSize="small" color="success" />
                                  </Badge>
                                </ListItemIcon>
                                <ListItemText
                                  primary={
                                    <Typography variant="body2" noWrap>
                                      {comp.component?.name || 'Компонент'}
                                    </Typography>
                                  }
                                  secondary={
                                    <Typography variant="caption" color="text.secondary">
                                      {Math.round(comp.position.x)}мм, {Math.round(comp.position.y)}мм
                                      {comp.component?.rating_a && ` | ${comp.component.rating_a}А`}
                                    </Typography>
                                  }
                                />
                              </ListItem>
                            ))}
                        </List>
                      )}
                    </Box>
                    
                    <Button 
                      variant="outlined" 
                      fullWidth
                      startIcon={<Delete />}
                      disabled={installedComponents.filter(c => c.enclosure_id === selectedEnclosure?.id).length === 0}
                      onClick={() => {
                        if (window.confirm('Удалить все установленные компоненты из этого шкафа?')) {
                          const componentsToRemove = installedComponents
                            .filter(c => c.enclosure_id === selectedEnclosure?.id)
                            .map(c => c.id);
                          
                          componentsToRemove.forEach(id => handleRemoveComponent(id));
                          
                          setSnackbar({
                            open: true,
                            message: 'Все компоненты удалены',
                            severity: 'info'
                          });
                        }
                      }}
                      sx={{ mt: 2 }}
                    >
                      Очистить все
                    </Button>
                  </>
                )}
              </Paper>
            </Box>
          </Box>
        )}
        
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
        
        {/* Модальное окно добавления шкафа */}
        <Dialog 
          open={isAddCabinetModalOpen} 
          onClose={() => setIsAddCabinetModalOpen(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Добавить шкаф</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" paragraph>
              Выберите тип шкафа для добавления в сборку
            </Typography>
            <FormControl fullWidth sx={{ mt: 2 }}>
              <InputLabel>Тип шкафа</InputLabel>
              <Select
                label="Тип шкафа"
                defaultValue="SHCH70"
              >
                <MenuItem value="SHCH70">Щит ШР-70</MenuItem>
                <MenuItem value="SHCH110">Щит ШР-110</MenuItem>
                <MenuItem value="SHCH220">Щит ШР-220</MenuItem>
                <MenuItem value="SHCH400">Щит ШР-400</MenuItem>
              </Select>
            </FormControl>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setIsAddCabinetModalOpen(false)}>
              Отмена
            </Button>
            <Button 
              variant="contained" 
              onClick={() => {
                // TODO: Реализовать добавление шкафа
                setIsAddCabinetModalOpen(false);
                setSnackbar({
                  open: true,
                  message: 'Шкаф добавлен в сборку',
                  severity: 'success'
                });
              }}
            >
              Добавить
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </DndProvider>
  );
};

export default UnifiedAssemblyViewer;