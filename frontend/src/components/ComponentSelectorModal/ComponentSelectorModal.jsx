import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Paper,
  Typography,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Box,
  TextField,
  Divider,
  IconButton
} from '@mui/material';
import {
  Close,
  FilterAlt,
  CheckCircle,
  ShoppingCart
} from '@mui/icons-material';
import cabinetApi from '../../api/cabinetApi';

const ComponentSelectorModal = ({ 
  open,
  onClose,
  onSelect,
  componentType,
  baseComponent
}) => {
  const [models, setModels] = useState([]);
  const [filteredModels, setFilteredModels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState(null);
  
  // Фильтры
  const [manufacturer, setManufacturer] = useState('');
  const [ratedCurrent, setRatedCurrent] = useState('');
  const [breakingCapacity, setBreakingCapacity] = useState('');
  const [characteristic, setCharacteristic] = useState('');
  const [poles, setPoles] = useState(baseComponent?.poles || '');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Уникальные значения для фильтров
  const [manufacturers, setManufacturers] = useState([]);
  const [ratedCurrents, setRatedCurrents] = useState([]);
  const [breakingCapacities, setBreakingCapacities] = useState([]);
  const [characteristics, setCharacteristics] = useState([]);

  useEffect(() => {
    if (open) {
      loadModels();
    }
  }, [open, componentType]);

  const loadModels = async () => {
    try {
      setLoading(true);
      setSelectedModel(null);
      
      const response = await cabinetApi.getComponents();
      const allComponents = response.data || [];
      
      console.log('🔍 Всего компонентов:', allComponents.length);
      
      // Фильтруем по типу
      let filtered = allComponents.filter(comp => {
        // Проверяем тип компонента
        const isRightType = comp.component_type === componentType || 
                           comp.category?.includes(componentType);
        
        // Проверяем количество полюсов (если указано в baseComponent)
        const isRightPoles = !baseComponent?.poles || comp.poles === baseComponent.poles;
        
        return isRightType && isRightPoles;
      });
      
      console.log(`🔧 Отфильтровано ${filtered.length} моделей для ${componentType}`);
      
      setModels(filtered);
      setFilteredModels(filtered);
      
      // Извлекаем уникальные значения
      const uniqueManufacturers = [...new Set(filtered
        .map(c => c.manufacturer)
        .filter(Boolean)
      )].sort();
      
      const uniqueCurrents = [...new Set(filtered
        .map(c => c.rated_current || c.rating_a)
        .filter(Boolean)
        .sort((a, b) => a - b)
      )];
      
      const uniqueCapacities = [...new Set(filtered
        .map(c => c.breaking_capacity)
        .filter(Boolean)
        .sort((a, b) => a - b)
      )];
      
      const uniqueCharacteristics = [...new Set(filtered
        .map(c => c.characteristic)
        .filter(Boolean)
      )].sort();
      
      setManufacturers(uniqueManufacturers);
      setRatedCurrents(uniqueCurrents);
      setBreakingCapacities(uniqueCapacities);
      setCharacteristics(uniqueCharacteristics);
      
    } catch (error) {
      console.error('Ошибка загрузки моделей:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Применяем все фильтры
    let filtered = models;
    
    if (manufacturer) {
      filtered = filtered.filter(c => c.manufacturer === manufacturer);
    }
    
    if (ratedCurrent) {
      filtered = filtered.filter(c => 
        (c.rated_current || c.rating_a) == ratedCurrent
      );
    }
    
    if (breakingCapacity) {
      filtered = filtered.filter(c => c.breaking_capacity == breakingCapacity);
    }
    
    if (characteristic) {
      filtered = filtered.filter(c => c.characteristic === characteristic);
    }
    
    if (poles) {
      filtered = filtered.filter(c => c.poles == poles);
    }
    
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(c => 
        (c.name && c.name.toLowerCase().includes(term)) ||
        (c.article && c.article.toLowerCase().includes(term)) ||
        (c.manufacturer && c.manufacturer.toLowerCase().includes(term))
      );
    }
    
    setFilteredModels(filtered);
  }, [manufacturer, ratedCurrent, breakingCapacity, characteristic, poles, searchTerm, models]);

  const handleSelect = (model) => {
    setSelectedModel(model);
  };

  const handleConfirm = () => {
    if (selectedModel && onSelect) {
      onSelect(selectedModel);
    }
    onClose();
  };

  const handleResetFilters = () => {
    setManufacturer('');
    setRatedCurrent('');
    setBreakingCapacity('');
    setCharacteristic('');
    setSearchTerm('');
  };

  const getComponentTypeName = () => {
    const names = {
      'circuit_breaker': 'Автоматический выключатель',
      'rcd': 'УЗО',
      'contactor': 'Контактор',
      'relay': 'Реле',
      'terminal': 'Клемма'
    };
    
    return names[componentType] || componentType;
  };

  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      maxWidth="lg"
      fullWidth
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ShoppingCart />
            <span>Выбор модели {getComponentTypeName()}</span>
            {baseComponent?.poles && (
              <Chip label={`${baseComponent.poles}P`} size="small" />
            )}
          </Box>
          <IconButton onClick={onClose} size="small">
            <Close />
          </IconButton>
        </Box>
      </DialogTitle>
      
      <DialogContent dividers>
        {/* Панель фильтров */}
        <Paper sx={{ p: 2, mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, gap: 1 }}>
            <FilterAlt fontSize="small" />
            <Typography variant="subtitle2">Фильтры</Typography>
            <Chip 
              label={`${filteredModels.length} моделей`} 
              size="small" 
              color="primary"
              variant="outlined"
            />
            <Box sx={{ flexGrow: 1 }} />
            <Button 
              size="small" 
              onClick={handleResetFilters}
            >
              Сбросить
            </Button>
          </Box>
          
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                size="small"
                placeholder="Поиск по названию, артикулу, производителю..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </Grid>
            
            {manufacturers.length > 0 && (
              <Grid item xs={6} md={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>Производитель</InputLabel>
                  <Select
                    value={manufacturer}
                    label="Производитель"
                    onChange={(e) => setManufacturer(e.target.value)}
                  >
                    <MenuItem value="">Все</MenuItem>
                    {manufacturers.map(m => (
                      <MenuItem key={m} value={m}>{m}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            )}
            
            {ratedCurrents.length > 0 && (
              <Grid item xs={6} md={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>Ток, А</InputLabel>
                  <Select
                    value={ratedCurrent}
                    label="Ток, А"
                    onChange={(e) => setRatedCurrent(e.target.value)}
                  >
                    <MenuItem value="">Все</MenuItem>
                    {ratedCurrents.map(c => (
                      <MenuItem key={c} value={c}>{c} А</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            )}
            
            {breakingCapacities.length > 0 && (
              <Grid item xs={6} md={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>ПКС, кА</InputLabel>
                  <Select
                    value={breakingCapacity}
                    label="ПКС, кА"
                    onChange={(e) => setBreakingCapacity(e.target.value)}
                  >
                    <MenuItem value="">Все</MenuItem>
                    {breakingCapacities.map(bc => (
                      <MenuItem key={bc} value={bc}>{bc} кА</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            )}
            
            {characteristics.length > 0 && (
              <Grid item xs={6} md={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>Характеристика</InputLabel>
                  <Select
                    value={characteristic}
                    label="Характеристика"
                    onChange={(e) => setCharacteristic(e.target.value)}
                  >
                    <MenuItem value="">Все</MenuItem>
                    {characteristics.map(ch => (
                      <MenuItem key={ch} value={ch}>{ch}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            )}
          </Grid>
        </Paper>
        
        <Divider sx={{ my: 2 }} />
        
        {/* Список моделей */}
        {loading ? (
          <Typography align="center" sx={{ py: 4 }}>Загрузка...</Typography>
        ) : filteredModels.length === 0 ? (
          <Typography align="center" sx={{ py: 4 }} color="text.secondary">
            Нет моделей по выбранным фильтрам
          </Typography>
        ) : (
          <Grid container spacing={2}>
            {filteredModels.map((model) => (
              <Grid item xs={12} md={6} key={model.id}>
                <Paper
                  sx={{
                    p: 2,
                    border: '2px solid',
                    borderColor: selectedModel?.id === model.id ? 'primary.main' : 'transparent',
                    bgcolor: selectedModel?.id === model.id ? 'primary.50' : 'background.paper',
                    cursor: 'pointer',
                    '&:hover': {
                      borderColor: 'primary.light',
                      boxShadow: 2
                    }
                  }}
                  onClick={() => handleSelect(model)}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                    <Box>
                      <Typography variant="subtitle2" fontWeight="bold">
                        {model.article || model.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {model.manufacturer || 'Производитель не указан'}
                      </Typography>
                    </Box>
                    
                    {selectedModel?.id === model.id && (
                      <CheckCircle color="primary" />
                    )}
                  </Box>
                  
                  <Box sx={{ mt: 1, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {model.poles && (
                      <Chip 
                        label={`${model.poles}P`} 
                        size="small" 
                        color="primary"
                        variant="outlined"
                      />
                    )}
                    {model.rated_current && (
                      <Chip 
                        label={`${model.rated_current}А`} 
                        size="small"
                        variant="outlined"
                      />
                    )}
                    {model.breaking_capacity && (
                      <Chip 
                        label={`${model.breaking_capacity}кА`} 
                        size="small"
                        variant="outlined"
                      />
                    )}
                    {model.characteristic && (
                      <Chip 
                        label={model.characteristic} 
                        size="small"
                        variant="outlined"
                      />
                    )}
                    {model.price && (
                      <Chip 
                        label={`${model.price} ₽`} 
                        size="small"
                        color="success"
                      />
                    )}
                  </Box>
                  
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                    {model.name}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        )}
      </DialogContent>
      
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose}>Отмена</Button>
        <Button 
          variant="contained" 
          onClick={handleConfirm}
          disabled={!selectedModel}
          startIcon={<CheckCircle />}
        >
          {selectedModel ? `Выбрать "${selectedModel.article || selectedModel.name}"` : 'Выберите модель'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ComponentSelectorModal;