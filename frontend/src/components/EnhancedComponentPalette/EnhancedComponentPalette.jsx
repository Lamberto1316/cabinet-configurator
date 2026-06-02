import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Box, Paper, Typography, List, ListItem, ListItemText, 
  ListItemIcon, Divider, Chip, Collapse, IconButton,
  Tabs, Tab
} from '@mui/material';
import { ExpandMore, ExpandLess, Build, Home } from '@mui/icons-material';
import cabinetApi from '../../api/cabinetApi';
import './EnhancedComponentPalette.css';

const EnhancedComponentPalette = ({ onComponentSelect, onEnclosureSelect }) => {
  const [components, setComponents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedGroups, setExpandedGroups] = useState({});
  const [activeTab, setActiveTab] = useState(0); // 0 - Оборудование, 1 - Оболочки

  // Получаем иконку для группы - обернуто в useCallback
  const getGroupIcon = useCallback((groupName) => {
    const icons = {
      'Вертикальные стойки': '🏗️',
      'Монтажные панели': '📋',
      'DIN-рейки и аксессуары': '📏',
      'Автоматические выключатели 1-полюсные': '⚡',
      'Автоматические выключатели 2-полюсные': '⚡⚡',
      'Автоматические выключатели 3-полюсные': '⚡⚡⚡',
      'Автоматические выключатели 4-полюсные': '⚡⚡⚡⚡',
      'Автоматические выключатели': '⚡',
      'Устройства защиты': '🛡️',
      'Элементы управления': '🎛️',
      'Индикаторы и сигнализация': '💡',
      'Клеммы и разъемы': '🔌',
      'Прочее оборудование': '🔧',
      'Оболочки': '🏠',
      'Шкафы': '📦'
    };
    
    return icons[groupName] || '📦';
  }, []);

  // Получаем отображаемое имя компонента - обернуто в useCallback
  const getDisplayName = useCallback((component) => {
    if (component.component_type === 'circuit_breaker' || 
        component.component_type === 'circuit_breaker_module') {
      const poles = component.poles || 1;
      return `${poles}п ${component.name}`;
    }
    
    // Убираем дублирование типа в названии
    let name = component.name;
    const typePattern = new RegExp(`\\b${component.component_type}\\b`, 'i');
    if (typePattern.test(name)) {
      name = name.replace(typePattern, '').trim();
    }
    
    return name || component.component_type || 'Компонент';
  }, []);

  // Получаем дополнительную информацию о компоненте - обернуто в useCallback
  const getComponentInfo = useCallback((component) => {
    const info = [];
    
    if (component.rating_a) {
      info.push(`${component.rating_a}А`);
    }
    
    if (component.width_mm && component.height_mm) {
      info.push(`${component.width_mm}×${component.height_mm}мм`);
    }
    
    if (component.poles && component.poles > 1) {
      info.push(`${component.poles}п`);
    }
    
    if (component.voltage) {
      info.push(`${component.voltage}В`);
    }
    
    // Для оболочек добавляем тип
    if (component.component_type === 'enclosure' || component.category === 'enclosure') {
      if (component.type) {
        info.push(component.type);
      }
    }
    
    return info.join(' • ');
  }, []);

  // Получаем цвет для типа компонента - обернуто в useCallback
  const getComponentColor = useCallback((component) => {
    const colors = {
      'enclosure': '#2196f3',       // Синий для оболочек
      'circuit_breaker': '#1976d2',
      'rcd': '#2e7d32',
      'contactor': '#ed6c02',
      'relay': '#9c27b0',
      'terminal': '#757575',
      'din_rail': '#8B7355',
      'mounting_panel': '#607d8b',
      'default': '#4a90e2'
    };
    
    return colors[component.component_type] || colors.default;
  }, []);

  // Группировка компонентов по категориям - обернуто в useCallback
  const groupComponentsByType = useCallback((componentsList) => {
    const groups = {};
    
    componentsList.forEach(comp => {
      let groupName;
      
      // ОБОЛОЧКИ - отдельная группа
      if (comp.component_type === 'enclosure' || comp.category === 'enclosure') {
        groupName = 'Оболочки';
      }
      // Оборудование - обычная группировка
      else {
        switch(comp.category) {
          case 'structural':
            groupName = 'Вертикальные стойки';
            break;
          case 'panels':
            groupName = 'Монтажные панели';
            break;
          case 'accessories':
            groupName = 'DIN-рейки и аксессуары';
            break;
          case 'circuit_breakers':
            const poles = comp.poles || 1;
            if (poles === 1) {
              groupName = 'Автоматические выключатели 1-полюсные';
            } else if (poles === 2) {
              groupName = 'Автоматические выключатели 2-полюсные';
            } else if (poles === 3) {
              groupName = 'Автоматические выключатели 3-полюсные';
            } else if (poles === 4) {
              groupName = 'Автоматические выключатели 4-полюсные';
            } else {
              groupName = 'Автоматические выключатели';
            }
            break;
          case 'protection':
            groupName = 'Устройства защиты';
            break;
          case 'controls':
            groupName = 'Элементы управления';
            break;
          case 'indicators':
            groupName = 'Индикаторы и сигнализация';
            break;
          case 'terminals':
            groupName = 'Клеммы и разъемы';
            break;
          default:
            groupName = comp.category || 'Прочее оборудование';
        }
      }
      
      if (!groups[groupName]) {
        groups[groupName] = {
          icon: getGroupIcon(groupName),
          items: [],
          isEnclosure: groupName === 'Оболочки'
        };
      }
      groups[groupName].items.push(comp);
    });
    
    // Сортируем группы: сначала оболочки, потом оборудование
    const orderedGroups = {};
    
    // Добавляем оболочки первыми
    if (groups['Оболочки']) {
      orderedGroups['Оболочки'] = groups['Оболочки'];
    }
    
    // Остальные группы в логическом порядке
    const groupOrder = [
      'Вертикальные стойки',
      'Монтажные панели',
      'DIN-рейки и аксессуары',
      'Автоматические выключатели 1-полюсные',
      'Автоматические выключатели 2-полюсные',
      'Автоматические выключатели 3-полюсные',
      'Автоматические выключатели 4-полюсные',
      'Устройства защиты',
      'Элементы управления',
      'Индикаторы и сигнализация',
      'Клеммы и разъемы',
      'Прочее оборудование'
    ];
    
    groupOrder.forEach(groupName => {
      if (groups[groupName]) {
        orderedGroups[groupName] = groups[groupName];
      }
    });
    
    // Добавляем остальные группы
    Object.keys(groups).forEach(groupName => {
      if (!orderedGroups[groupName]) {
        orderedGroups[groupName] = groups[groupName];
      }
    });
    
    return orderedGroups;
  }, [getGroupIcon]);

  // Загрузка компонентов оборудования
  useEffect(() => {
    const loadComponents = async () => {
      try {
        setLoading(true);
        const response = await cabinetApi.getRealComponents();
        
        if (response.data && Array.isArray(response.data)) {
          setComponents(response.data);
          console.log(`📦 Загружено ${response.data.length} компонентов`);
          
          // Автоматически разворачиваем группы
          const groups = groupComponentsByType(response.data);
          const initialExpanded = {};
          Object.keys(groups).slice(0, 3).forEach(groupName => {
            initialExpanded[groupName] = true;
          });
          setExpandedGroups(initialExpanded);
        }
      } catch (error) {
        console.error('Ошибка загрузки компонентов:', error);
        setError('Не удалось загрузить компоненты');
      } finally {
        setLoading(false);
      }
    };

    loadComponents();
  }, [groupComponentsByType]);

  // Загрузка оболочек для палитры
  useEffect(() => {
    const loadEnclosures = async () => {
      try {
        setLoading(true);
        console.log('🔄 Загрузка оболочек для палитры...');
        
        // Используем правильный метод для палитры
        const response = await cabinetApi.getEnclosuresForPalette();
        
        // Обработка ответа
        let enclosures = [];
        if (response.data && response.data.enclosures) {
          enclosures = response.data.enclosures;
          console.log(`✅ Загружено оболочек для палитры: ${enclosures.length}`);
        }
        
        // Добавляем оболочки к существующим компонентам
        if (enclosures.length > 0) {
          setComponents(prev => {
            // Удаляем старые оболочки
            const filteredPrev = prev.filter(comp => 
              comp.component_type !== 'enclosure' && comp.category !== 'enclosure'
            );
            
            // Добавляем новые оболочки с правильной структурой
            const newEnclosures = enclosures.map(enc => ({
              ...enc,
              component_type: 'enclosure',
              category: 'enclosure',
              id: enc.id || `enclosure-${enc.name?.replace(/\s+/g, '-').toLowerCase() || enc.id}`
            }));
            
            return [...filteredPrev, ...newEnclosures];
          });
          
          console.log('📋 Доступные оболочки в палитре:');
          enclosures.forEach((enc, i) => {
            console.log(`  ${i+1}. ${enc.name} (${enc.enclosure_type || enc.shell_type})`);
          });
        } else {
          console.warn('⚠️ Нет оболочек для отображения в палитре');
        }
        
      } catch (error) {
        console.error('❌ Ошибка загрузки оболочек:', error);
      } finally {
        setLoading(false);
      }
    };
    
    // Загружаем оболочки при переключении на вкладку оболочек
    if (activeTab === 1) {
      loadEnclosures();
    }
  }, [activeTab]);

  // Фильтрация компонентов по типу (оборудование/оболочки)
  const { enclosures, equipment } = useMemo(() => {
    const enclosuresList = components.filter(comp => 
      comp.component_type === 'enclosure' || comp.category === 'enclosure'
    );
    
    const equipmentList = components.filter(comp => 
      comp.component_type !== 'enclosure' && comp.category !== 'enclosure'
    );
    
    return {
      enclosures: enclosuresList,
      equipment: equipmentList
    };
  }, [components]);

  const groupedComponents = useMemo(() => {
    return groupComponentsByType(components);
  }, [components, groupComponentsByType]);

  // Обработчик развертывания/сворачивания групп
  const toggleGroup = useCallback((groupName) => {
    setExpandedGroups(prev => ({
      ...prev,
      [groupName]: !prev[groupName]
    }));
  }, []);

  // Обработчик выбора компонента
  const handleComponentClick = useCallback((component) => {
    console.log('🎯 Выбран компонент:', component);
    
    // Определяем тип компонента
    const isEnclosure = component.component_type === 'enclosure' || component.category === 'enclosure';
    
    if (isEnclosure && onEnclosureSelect) {
      onEnclosureSelect(component);
    } else if (!isEnclosure && onComponentSelect) {
      onComponentSelect(component);
    }
  }, [onComponentSelect, onEnclosureSelect]);

  if (loading) {
    return (
      <Paper sx={{ p: 3, textAlign: 'center' }}>
        <Typography>Загрузка компонентов...</Typography>
      </Paper>
    );
  }

  if (error) {
    return (
      <Paper sx={{ p: 3 }}>
        <Typography color="error">{error}</Typography>
      </Paper>
    );
  }

  if (components.length === 0) {
    return (
      <Paper sx={{ p: 3, textAlign: 'center' }}>
        <Typography>Нет доступных компонентов</Typography>
      </Paper>
    );
  }

  return (
    <Paper sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Заголовок с вкладками */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs 
          value={activeTab} 
          onChange={(e, newValue) => setActiveTab(newValue)}
          variant="fullWidth"
          sx={{ minHeight: 48 }}
        >
          <Tab 
            icon={<Build />} 
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <span>Оборудование</span>
                <Chip 
                  label={equipment.length} 
                  size="small" 
                  sx={{ height: 20, fontSize: '0.75rem' }}
                />
              </Box>
            } 
            sx={{ minHeight: 48, py: 1 }}
          />
          <Tab 
            icon={<Home />} 
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <span>Оболочки</span>
                <Chip 
                  label={enclosures.length} 
                  size="small" 
                  sx={{ height: 20, fontSize: '0.75rem' }}
                />
              </Box>
            } 
            sx={{ minHeight: 48, py: 1 }}
          />
        </Tabs>
      </Box>

      <Box sx={{ flex: 1, overflow: 'auto', p: 1 }}>
        {activeTab === 0 ? (
          // Вкладка Оборудование
          Object.entries(groupedComponents)
            .filter(([groupName, group]) => !group.isEnclosure)
            .map(([groupName, group]) => (
              <Box key={groupName} sx={{ mb: 2 }}>
                <Paper 
                  sx={{ 
                    p: 1, 
                    cursor: 'pointer',
                    '&:hover': { bgcolor: 'action.hover' }
                  }}
                  onClick={() => toggleGroup(groupName)}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="subtitle2">
                        {group.icon} {groupName} ({group.items.length})
                      </Typography>
                    </Box>
                    <IconButton size="small">
                      {expandedGroups[groupName] !== false ? <ExpandLess /> : <ExpandMore />}
                    </IconButton>
                  </Box>
                </Paper>

                <Collapse in={expandedGroups[groupName] !== false}>
                  <List dense sx={{ pl: 2 }}>
                    {group.items.map((component, index) => (
                      <ListItem 
                        key={`${component.id}-${index}`}
                        sx={{ 
                          borderRadius: 1,
                          mb: 0.5,
                          bgcolor: 'background.paper',
                          border: '1px solid',
                          borderColor: 'divider',
                          cursor: 'grab',
                          '&:hover': {
                            bgcolor: 'action.hover',
                            borderColor: 'primary.main'
                          }
                        }}
                        draggable="true"
                        onDragStart={(e) => {
                          e.dataTransfer.setData('component', JSON.stringify(component));
                          e.dataTransfer.effectAllowed = 'copy';
                        }}
                        onClick={() => handleComponentClick(component)}
                      >
                        <ListItemIcon sx={{ minWidth: 40 }}>
                          <Box sx={{ 
                            width: 24, 
                            height: 24, 
                            bgcolor: getComponentColor(component), 
                            borderRadius: 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white',
                            fontSize: 12
                          }}>
                            {component.component_type?.charAt(0)?.toUpperCase() || 'C'}
                          </Box>
                        </ListItemIcon>
                        <ListItemText
                          primary={
                            <Typography variant="body2" sx={{ fontWeight: 500 }} component="span">
                              {getDisplayName(component)}
                            </Typography>
                          }
                          secondary={
                            <Typography variant="caption" color="text.secondary" component="span">
                              {getComponentInfo(component)}
                            </Typography>
                          }
                        />
                        {component.svg_url && (
                          <Chip 
                            label="SVG" 
                            size="small" 
                            color="success" 
                            variant="outlined"
                            sx={{ height: 20, fontSize: '0.65rem' }}
                          />
                        )}
                      </ListItem>
                    ))}
                  </List>
                </Collapse>
              </Box>
            ))
        ) : (
          // Вкладка Оболочки
          Object.entries(groupedComponents)
            .filter(([groupName, group]) => group.isEnclosure)
            .map(([groupName, group]) => (
              <Box key={groupName} sx={{ mb: 2 }}>
                <Paper 
                  sx={{ 
                    p: 1, 
                    cursor: 'pointer',
                    '&:hover': { bgcolor: 'action.hover' }
                  }}
                  onClick={() => toggleGroup(groupName)}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Home sx={{ color: '#2196f3' }} />
                      <Typography variant="subtitle2">
                        {groupName} ({group.items.length})
                      </Typography>
                    </Box>
                    <IconButton size="small">
                      {expandedGroups[groupName] !== false ? <ExpandLess /> : <ExpandMore />}
                    </IconButton>
                  </Box>
                </Paper>

                <Collapse in={expandedGroups[groupName] !== false}>
                  <List dense sx={{ pl: 2 }}>
                    {group.items.map((enclosure, index) => (
                      <ListItem 
                        key={`${enclosure.id}-${index}`}
                        sx={{ 
                          borderRadius: 1,
                          mb: 0.5,
                          bgcolor: 'background.paper',
                          border: '2px solid',
                          borderColor: '#2196f3',
                          cursor: 'grab',
                          '&:hover': {
                            bgcolor: '#e3f2fd',
                            borderColor: '#1976d2',
                            transform: 'translateY(-2px)',
                            transition: 'all 0.2s'
                          }
                        }}
                        draggable="true"
                        onDragStart={(e) => {
                          e.dataTransfer.setData('enclosure', JSON.stringify(enclosure));
                          e.dataTransfer.effectAllowed = 'copy';
                          e.dataTransfer.setData('text/plain', `Добавить оболочку: ${enclosure.name}`);
                        }}
                        onClick={() => handleComponentClick(enclosure)}
                      >
                        <ListItemIcon sx={{ minWidth: 40 }}>
                          <Box sx={{ 
                            width: 24, 
                            height: 24, 
                            bgcolor: '#2196f3', 
                            borderRadius: 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white',
                            fontSize: 12
                          }}>
                            🏠
                          </Box>
                        </ListItemIcon>
                        <ListItemText
                          primary={
                            <Typography variant="body2" sx={{ fontWeight: 600, color: '#1976d2' }} component="span">
                              {enclosure.name || enclosure.type || 'Оболочка'}
                            </Typography>
                          }
                          secondary={
                            <Box component="span" sx={{ display: 'block' }}>
                              <Typography variant="caption" color="text.secondary" component="span" display="block">
                                Тип: {enclosure.enclosure_type || enclosure.shell_type || enclosure.type || 'ЩО70'}
                              </Typography>
                              {enclosure.width_mm && enclosure.height_mm && (
                                <Typography variant="caption" color="text.secondary" component="span" display="block">
                                  Размер: {enclosure.width_mm}×{enclosure.height_mm} мм
                                </Typography>
                              )}
                              {enclosure.price && (
                                <Typography variant="caption" color="success.main" component="span" display="block">
                                  Цена: {enclosure.price} ₽
                                </Typography>
                              )}
                            </Box>
                          }
                        />
                        <Chip 
                          label="Оболочка" 
                          size="small" 
                          color="primary" 
                          sx={{ height: 20, fontSize: '0.65rem' }}
                        />
                      </ListItem>
                    ))}
                  </List>
                </Collapse>
              </Box>
            ))
        )}
      </Box>

      <Divider />
      
      <Box sx={{ p: 1, bgcolor: 'grey.50' }}>
        <Typography variant="caption" color="text.secondary" align="center">
          {activeTab === 0 
            ? 'Перетащите оборудование в шкаф' 
            : 'Перетащите оболочку в рабочую область'}
        </Typography>
      </Box>
    </Paper>
  );
};

export default EnhancedComponentPalette;