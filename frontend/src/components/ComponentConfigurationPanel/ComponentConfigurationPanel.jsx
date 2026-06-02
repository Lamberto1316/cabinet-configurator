import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Grid,
  Chip,
  Divider,
  TextField,
  Slider,
  Autocomplete
} from '@mui/material';
import {
  Tune,
  Check,
  Close,
  FilterAlt
} from '@mui/icons-material';
import cabinetApi from '../../api/cabinetApi';

const ComponentConfigurationPanel = ({ 
  componentType,
  onConfigure,
  onCancel 
}) => {
  const [availableModels, setAvailableModels] = useState([]);
  const [filteredModels, setFilteredModels] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Фильтры
  const [manufacturer, setManufacturer] = useState('');
  const [ratedCurrent, setRatedCurrent] = useState('');
  const [breakingCapacity, setBreakingCapacity] = useState('');
  const [characteristic, setCharacteristic] = useState('');
  const [poles, setPoles] = useState('');
  
  const [selectedModel, setSelectedModel] = useState(null);
  
  // Уникальные значения для фильтров
  const [manufacturers, setManufacturers] = useState([]);
  const [ratedCurrents, setRatedCurrents] = useState([]);
  const [breakingCapacities, setBreakingCapacities] = useState([]);
  const [characteristics, setCharacteristics] = useState([]);
  const [polesOptions, setPolesOptions] = useState([]);

  useEffect(() => {
    loadModels();
  }, [componentType]);

  const loadModels = async () => {
    try {
      setLoading(true);
      
      // Загружаем компоненты из API
      const response = await cabinetApi.getRealComponents();
      const allComponents = response.data || [];
      
      // Фильтруем по типу компонента
      let filteredByType = allComponents;
      if (componentType === 'circuit_breaker') {
        filteredByType = allComponents.filter(c => 
          c.component_type === 'circuit_breaker' || 
          c.category === 'circuit_breakers'
        );
      } else if (componentType === 'rcd') {
        filteredByType = allComponents.filter(c => 
          c.component_type === 'rcd'
        );
      }
      
      console.log('🔧 Модели для', componentType, ':', filteredByType.length);
      setAvailableModels(filteredByType);
      setFilteredModels(filteredByType);
      
      // Извлекаем уникальные значения для фильтров
      const uniqueManufacturers = [...new Set(filteredByType
        .map(c => c.manufacturer)
        .filter(Boolean)
      )];
      
      const uniqueCurrents = [...new Set(filteredByType
        .map(c => c.rated_current || c.rating_a)
        .filter(Boolean)
        .sort((a, b) => a - b)
      )];
      
      const uniqueCapacities = [...new Set(filteredByType
        .map(c => c.breaking_capacity)
        .filter(Boolean)
        .sort((a, b) => a - b)
      )];
      
      const uniqueCharacteristics = [...new Set(filteredByType
        .map(c => c.characteristic)
        .filter(Boolean)
      )];
      
      const uniquePoles = [...new Set(filteredByType
        .map(c => c.poles)
        .filter(Boolean)
        .sort((a, b) => a - b)
      )];
      
      setManufacturers(uniqueManufacturers);
      setRatedCurrents(uniqueCurrents);
      setBreakingCapacities(uniqueCapacities);
      setCharacteristics(uniqueCharacteristics);
      setPolesOptions(uniquePoles);
      
    } catch (error) {
      console.error('Ошибка загрузки моделей:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Применяем фильтры
    let filtered = availableModels;
    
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
    
    setFilteredModels(filtered);
    
    // Сбрасываем выбранную модель если её нет в отфильтрованных
    if (selectedModel && !filtered.find(m => m.id === selectedModel.id)) {
      setSelectedModel(null);
    }
  }, [manufacturer, ratedCurrent, breakingCapacity, characteristic, poles]);

  const handleApplyFilters = () => {
    // Фильтры уже применяются автоматически
  };

  const handleResetFilters = () => {
    setManufacturer('');
    setRatedCurrent('');
    setBreakingCapacity('');
    setCharacteristic('');
    setPoles('');
    setSelectedModel(null);
  };

  const handleSelectModel = (model) => {
    setSelectedModel(model);
  };

  const handleConfirm = () => {
    if (selectedModel && onConfigure) {
      onConfigure(selectedModel);
    }
  };

  const getComponentTitle = () => {
    switch (componentType) {
      case 'circuit_breaker':
        return 'Автоматический выключатель';
      case 'rcd':
        return 'Устройство защитного отключения (УЗО)';
      case 'contactor':
        return 'Контактор';
      case 'relay':
        return 'Реле';
      default:
        return 'Компонент';
    }
  };

  if (loading) {
    return (
      <Paper sx={{ p: 3, width: 400 }}>
        <Typography>Загрузка моделей...</Typography>
      </Paper>
    );
  }

  return (
    <Paper sx={{ width: 500, maxHeight: '80vh', overflow: 'auto' }}>
      {/* Заголовок */}
      <Box sx={{ p: 2, bgcolor: 'primary.main', color: 'white' }}>
        <Typography variant="h6">
          <Tune sx={{ mr: 1, verticalAlign: 'middle' }} />
          Настройка {getComponentTitle()}
        </Typography>
      </Box>

      {/* Фильтры */}
      <Box sx={{ p: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          <FilterAlt fontSize="small" sx={{ mr: 1, verticalAlign: 'middle' }} />
          Фильтры ({filteredModels.length} моделей)
        </Typography>
        
        <Grid container spacing={2}>
          {/* Производитель */}
          {manufacturers.length > 0 && (
            <Grid item xs={6}>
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

          {/* Номинальный ток */}
          {ratedCurrents.length > 0 && (
            <Grid item xs={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Номинальный ток, А</InputLabel>
                <Select
                  value={ratedCurrent}
                  label="Номинальный ток, А"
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

          {/* Число полюсов */}
          {polesOptions.length > 0 && (
            <Grid item xs={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Число полюсов</InputLabel>
                <Select
                  value={poles}
                  label="Число полюсов"
                  onChange={(e) => setPoles(e.target.value)}
                >
                  <MenuItem value="">Все</MenuItem>
                  {polesOptions.map(p => (
                    <MenuItem key={p} value={p}>{p}P</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          )}

          {/* Отключающая способность */}
          {breakingCapacities.length > 0 && (
            <Grid item xs={6}>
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

          {/* Характеристика срабатывания */}
          {characteristics.length > 0 && (
            <Grid item xs={12}>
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

        <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            size="small"
            onClick={handleResetFilters}
          >
            Сбросить
          </Button>
          <Box sx={{ flexGrow: 1 }} />
          <Typography variant="caption" color="text.secondary">
            {filteredModels.length} моделей
          </Typography>
        </Box>
      </Box>

      <Divider />

      {/* Список моделей */}
      <Box sx={{ maxHeight: 300, overflow: 'auto', p: 2 }}>
        {filteredModels.length === 0 ? (
          <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
            Нет моделей по выбранным фильтрам
          </Typography>
        ) : (
          filteredModels.map((model) => (
            <Paper
              key={model.id}
              sx={{
                p: 1.5,
                mb: 1,
                border: '1px solid',
                borderColor: selectedModel?.id === model.id ? 'primary.main' : 'transparent',
                bgcolor: selectedModel?.id === model.id ? 'primary.50' : 'grey.50',
                cursor: 'pointer',
                '&:hover': {
                  borderColor: 'primary.light',
                  bgcolor: 'action.hover'
                }
              }}
              onClick={() => handleSelectModel(model)}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                <Box>
                  <Typography variant="body2" fontWeight="medium">
                    {model.article || model.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {model.manufacturer || 'Производитель не указан'}
                  </Typography>
                </Box>
                
                <Chip
                  label={`${model.price ? model.price + ' ₽' : 'Цена'}`}
                  size="small"
                  variant="outlined"
                />
              </Box>
              
              <Box sx={{ mt: 1, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {model.poles && (
                  <Chip label={`${model.poles}P`} size="small" />
                )}
                {(model.rated_current || model.rating_a) && (
                  <Chip label={`${model.rated_current || model.rating_a}А`} size="small" />
                )}
                {model.breaking_capacity && (
                  <Chip label={`${model.breaking_capacity}кА`} size="small" />
                )}
                {model.characteristic && (
                  <Chip label={model.characteristic} size="small" />
                )}
              </Box>
            </Paper>
          ))
        )}
      </Box>

      <Divider />

      {/* Выбранная модель */}
      {selectedModel && (
        <Box sx={{ p: 2, bgcolor: 'success.50', borderTop: '1px solid', borderColor: 'success.100' }}>
          <Typography variant="subtitle2" gutterBottom color="success.dark">
            Выбрана модель:
          </Typography>
          <Typography variant="body2">
            {selectedModel.manufacturer} {selectedModel.article || selectedModel.name}
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block">
            {selectedModel.poles && `${selectedModel.poles}P `}
            {selectedModel.rated_current && `${selectedModel.rated_current}А `}
            {selectedModel.breaking_capacity && `${selectedModel.breaking_capacity}кА `}
            {selectedModel.characteristic}
          </Typography>
        </Box>
      )}

      {/* Кнопки действий */}
      <Box sx={{ p: 2, display: 'flex', gap: 1 }}>
        <Button
          variant="outlined"
          startIcon={<Close />}
          onClick={onCancel}
          sx={{ flex: 1 }}
        >
          Отмена
        </Button>
        <Button
          variant="contained"
          startIcon={<Check />}
          onClick={handleConfirm}
          disabled={!selectedModel}
          sx={{ flex: 1 }}
        >
          Установить
        </Button>
      </Box>
    </Paper>
  );
};

export default ComponentConfigurationPanel;