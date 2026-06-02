// frontend/src/components/CabinetWizard/WizardStepCabinetSelection.jsx
import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardActionArea,
  Chip,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Divider,
  RadioGroup,
  Radio
} from '@mui/material';
import DoorFrontIcon from '@mui/icons-material/DoorFront';
import ElectricMeterIcon from '@mui/icons-material/ElectricMeter';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import PrecisionManufacturingIcon from '@mui/icons-material/PrecisionManufacturing';
import cabinetApi from '../../api/cabinetApi';
import { useConfiguratorStore } from '../../store/configuratorStore';

const WizardStepCabinetSelection = ({ onNext, onBack }) => {
  const { wizardState, updateWizardStep } = useConfiguratorStore();
  const [cabinets, setCabinets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeShellType, setActiveShellType] = useState('scho70'); // 'scho70', 'vru1', 'amper_s', 'amper_k', 'amper_mmc'
  const [selectedShellType, setSelectedShellType] = useState(wizardState.selectedShellType || null);
  const [selectedCabinet, setSelectedCabinet] = useState(wizardState.selectedComponents.base_cabinet || null);
  const [nominalCurrent, setNominalCurrent] = useState(wizardState.nominalCurrent || 100);
  const [serviceType, setServiceType] = useState(wizardState.serviceType || 'single_sided');

  // Группировка шкафов по типам оболочек
  const [cabinetGroups, setCabinetGroups] = useState({
    scho70: { label: 'ЩО70', cabinets: [], icon: <DoorFrontIcon /> },
    vru1: { label: 'ВРУ-1', cabinets: [], icon: <ElectricMeterIcon /> },
    amper_s: { label: 'Ампер-С', cabinets: [], icon: <MeetingRoomIcon /> },
    amper_k: { label: 'Ампер-К', cabinets: [], icon: <PrecisionManufacturingIcon /> },
    amper_mmc: { label: 'Ампер-ММС', cabinets: [], icon: <PrecisionManufacturingIcon /> }
  });

  useEffect(() => {
    loadCabinetModels();
  }, []);

  const loadCabinetModels = async () => {
    try {
      setLoading(true);
      console.log('🔄 Загрузка моделей шкафов...');
    
      // 1. Получаем ответ от API
      const response = await cabinetApi.getConfigurations();
      console.log('📦 Полный ответ API:', response);
    
      // 2. Извлекаем данные из правильной структуры
      // API возвращает {data: [...], total: ...}, а нам нужен массив data
      let cabinetModels = [];
    
      if (response.data && Array.isArray(response.data.data)) {
        // Структура: {data: [...], total: ...}
        cabinetModels = response.data.data;
        console.log(`✅ Данные из response.data.data: ${cabinetModels.length} моделей`);
      } else if (Array.isArray(response.data)) {
        // Структура: [...] (прямой массив)
        cabinetModels = response.data;
        console.log(`✅ Данные из response.data: ${cabinetModels.length} моделей`);
      } else {
        console.warn('⚠️ Неожиданная структура ответа:', response.data);
        cabinetModels = [];
      }
     
      console.log('📊 Загруженные модели:', cabinetModels);
    
      setCabinets(cabinetModels);

      // 3. Группируем шкафы по типам оболочек
      const groups = {
        scho70: { label: 'ЩО70', cabinets: [], icon: <DoorFrontIcon /> },
        vru1: { label: 'ВРУ-1', cabinets: [], icon: <ElectricMeterIcon /> },
        amper_s: { label: 'Ампер-С', cabinets: [], icon: <MeetingRoomIcon /> },
        amper_k: { label: 'Ампер-К', cabinets: [], icon: <PrecisionManufacturingIcon /> },
        amper_mmc: { label: 'Ампер-ММС', cabinets: [], icon: <PrecisionManufacturingIcon /> }
      };

      cabinetModels.forEach(cabinet => {
        const shellType = cabinet.shell_type;
        if (shellType && groups[shellType]) {
          groups[shellType].cabinets.push(cabinet);
        }
      });

      setCabinetGroups(groups);

      // 4. Автоматически выбираем первый шкаф, если ничего не выбрано
      if (cabinetModels.length > 0 && !selectedCabinet) {
        const firstCabinet = cabinetModels[0];
        setSelectedCabinet(firstCabinet.id);
        setSelectedShellType(firstCabinet.shell_type);
        setActiveShellType(firstCabinet.shell_type);
      
        // Определяем тип обслуживания
        const cabinetName = firstCabinet.name || '';
        if (cabinetName.includes('двухдверный') || cabinetName.includes('двусторонний')) {
          setServiceType('double_sided');
        }
        console.log(`🎯 Автовыбор: ${firstCabinet.name} (${firstCabinet.shell_type})`);
      }

      // 5. Восстанавливаем выбор из хранилища
      if (wizardState.selectedComponents?.base_cabinet) {
        const selected = cabinetModels.find(c => c.id === wizardState.selectedComponents.base_cabinet);
        if (selected) {
          setActiveShellType(selected.shell_type);
          setSelectedShellType(selected.shell_type);
          setSelectedCabinet(selected.id);
          console.log(`♻️ Восстановлен выбор: ${selected.name}`);
        }
      }
    
      console.log('✅ Загрузка завершена успешно');
    
    } catch (error) {
      console.error('❌ Ошибка загрузки моделей шкафов:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        url: error.config?.url
      });
    
      // Более информативное сообщение
      if (error.response?.status === 404) {
        alert('API эндпоинт /configurations не найден. Проверьте бэкенд.');
      } else if (error.response?.status === 500) {
        alert('Ошибка сервера при загрузке моделей. Проверьте логи бэкенда.');
      } else {
        alert(`Не удалось загрузить модели шкафов: ${error.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSelectShellType = (shellType) => {
    setSelectedShellType(shellType);
    setActiveShellType(shellType);
    setSelectedCabinet(null); // Сбрасываем выбор шкафа при смене типа оболочки
  };

  const handleSelectCabinet = (cabinetId) => {
    console.log('🎯 Выбор шкафа:', cabinetId);
  
    const cabinet = cabinets.find(c => c.id === cabinetId);
    if (!cabinet) {
      console.error('Шкаф не найден в списке:', cabinetId);
      return;
    }
  
    setSelectedCabinet(cabinetId);
    setSelectedShellType(cabinet.shell_type);
    setActiveShellType(cabinet.shell_type);
  
    // Автоматически определяем тип обслуживания по названию шкафа
    const cabinetName = cabinet.name || '';
    if (cabinetName.includes('двухдверный') || cabinetName.includes('двусторонний')) {
      setServiceType('double_sided');
      console.log('🔧 Установлен двухсторонний тип обслуживания');
    } else {
      setServiceType('single_sided');
    }
  };

  const handleNominalCurrentChange = (event) => {
    const value = parseInt(event.target.value) || 100;
    setNominalCurrent(value);
    // Обновляем номинальный ток в зависимости от типа оболочки
    if (selectedShellType === 'scho70') {
      if (value > 250) setNominalCurrent(250);
    } else if (selectedShellType === 'vru1') {
      if (value > 400) setNominalCurrent(400);
    } else if (selectedShellType === 'amper_mmc') {
      if (value > 6300) setNominalCurrent(6300);
    }
  };

  const handleServiceTypeChange = (event) => {
    setServiceType(event.target.value);
  };

  const getShellTypeDescription = (type) => {
    const descriptions = {
      scho70: 'Щит одностороннего обслуживания ЩО70. Бывает одно- и двухдверный вариант (ЩО70-2).',
      vru1: 'Вводное распределительное устройство ВРУ-1 и ВРУ-2.',
      amper_s: 'Оболочка типа Ампер-С. Может быть одно- или двухдверной, а также без дверей.',
      amper_k: 'Оболочка типа Ампер-К.',
      amper_mmc: 'Оболочка типа Ампер-ММС для модульных ячеек.'
    };
    return descriptions[type] || '';
  };

  const getCurrentRange = (type) => {
    const ranges = {
      scho70: { min: 16, max: 250, step: 16 },
      vru1: { min: 100, max: 400, step: 50 },
      amper_s: { min: 100, max: 1250, step: 100 },
      amper_k: { min: 100, max: 1250, step: 100 },
      amper_mmc: { min: 400, max: 6300, step: 100 }
    };
    return ranges[type] || { min: 16, max: 6300, step: 16 };
  };

  const handleNext = () => {
    if (!selectedShellType) {
      alert('Выберите тип оболочки шкафа');
      return;
    }
    if (!selectedCabinet) {
      alert('Выберите конкретный шкаф');
      return;
    }
    // Сохраняем выбранный тип оболочки
    updateWizardStep({
      selectedShellType: selectedShellType,
      selectedComponents: {
        ...wizardState.selectedComponents,
        base_cabinet: selectedCabinet
      },
      nominalCurrent: nominalCurrent,
      serviceType: serviceType
    });
    onNext();
  };

  const handleBack = () => {
    updateWizardStep({
      selectedShellType: selectedShellType,
      selectedComponents: {
        ...wizardState.selectedComponents,
        base_cabinet: selectedCabinet
      },
      nominalCurrent: nominalCurrent,
      serviceType: serviceType
    });
    onBack();
  };

  // Получаем шкафы для активного типа оболочки
  const activeCabinets = cabinetGroups[activeShellType]?.cabinets || [];
  // Получаем выбранный шкаф для отображения деталей
  const selectedCabinetData = cabinets.find(c => c.id === selectedCabinet);

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom>
        1. Выбор типа оболочки и шкафа
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Выберите тип оболочки шкафа, затем конкретную модель. Каждый тип имеет свои особенности и ограничения.
      </Typography>

      <Grid container spacing={3}>
        {/* Левая колонка - Выбор типа оболочки */}
        <Grid item xs={12} md={4}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Типы оболочек
              </Typography>
              <RadioGroup value={selectedShellType || ''} onChange={(e) => handleSelectShellType(e.target.value)}>
                {Object.entries(cabinetGroups).map(([key, group]) => (
                  <Card
                    key={key}
                    variant="outlined"
                    sx={{
                      mb: 2,
                      borderColor: selectedShellType === key ? 'primary.main' : 'divider',
                      borderWidth: selectedShellType === key ? 2 : 1,
                      cursor: 'pointer'
                    }}
                    onClick={() => handleSelectShellType(key)}
                  >
                    <CardActionArea>
                      <CardContent sx={{ py: 1.5 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                          <Radio
                            value={key}
                            checked={selectedShellType === key}
                            sx={{ p: 0, mr: 1 }}
                          />
                          <Box sx={{ display: 'flex', alignItems: 'center', flexGrow: 1 }}>
                            <Box sx={{ mr: 1, color: 'primary.main' }}>
                              {group.icon}
                            </Box>
                            <Typography variant="subtitle1">
                              {group.label}
                            </Typography>
                          </Box>
                          <Chip
                            label={`${group.cabinets.length} моделей`}
                            size="small"
                            variant="outlined"
                          />
                        </Box>
                        <Typography variant="caption" color="text.secondary" sx={{ ml: 4, display: 'block' }}>
                          {getShellTypeDescription(key)}
                        </Typography>
                      </CardContent>
                    </CardActionArea>
                  </Card>
                ))}
              </RadioGroup>
              {selectedShellType && (
                <Alert severity="info" sx={{ mt: 2 }}>
                  <Typography variant="body2">
                    <strong>Особенности {cabinetGroups[selectedShellType]?.label}:</strong>
                    <br />
                    {getShellTypeDescription(selectedShellType)}
                  </Typography>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Панель параметров */}
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Параметры шкафа
              </Typography>
              <FormControl fullWidth sx={{ mb: 3 }}>
                <InputLabel>Тип обслуживания</InputLabel>
                <Select
                  value={serviceType}
                  label="Тип обслуживания"
                  onChange={handleServiceTypeChange}
                  disabled={!selectedCabinet}
                >
                  <MenuItem value="single_sided">Одностороннее</MenuItem>
                  <MenuItem value="double_sided">Двухстороннее</MenuItem>
                </Select>
              </FormControl>
              <TextField
                fullWidth
                label="Номинальный ток (А)"
                type="number"
                value={nominalCurrent}
                onChange={handleNominalCurrentChange}
                helperText={`Диапазон: ${getCurrentRange(selectedShellType).min}-${getCurrentRange(selectedShellType).max}А`}
                InputProps={{
                  inputProps: {
                    min: getCurrentRange(selectedShellType).min,
                    max: getCurrentRange(selectedShellType).max,
                    step: getCurrentRange(selectedShellType).step
                  }
                }}
                disabled={!selectedShellType}
                sx={{ mb: 3 }}
              />
              <Divider sx={{ my: 2 }} />
              <Box sx={{ p: 2, bgcolor: 'info.light', borderRadius: 1 }}>
                <Typography variant="body2">
                  <strong>Выбрано:</strong>
                  {selectedCabinetData ? (
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="body2" fontWeight="medium">
                        {selectedCabinetData.name}
                      </Typography>
                      <Typography variant="caption" display="block">
                        Тип: {cabinetGroups[selectedShellType]?.label}
                      </Typography>
                      <Typography variant="caption" display="block">
                        Ток: {nominalCurrent}А
                      </Typography>
                    </Box>
                  ) : (
                    <Box sx={{ mt: 1 }}>Шкаф не выбран</Box>
                  )}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Правая колонка - Выбор конкретного шкафа */}
        <Grid item xs={12} md={8}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  {selectedShellType && cabinetGroups[selectedShellType]?.icon}
                  <Typography variant="h6" sx={{ ml: 1 }}>
                    {selectedShellType ? `${cabinetGroups[selectedShellType]?.label} - Доступные модели` : 'Выберите тип оболочки'}
                  </Typography>
                </Box>
                {selectedShellType && (
                  <Chip
                    label={`${activeCabinets.length} моделей`}
                    color="primary"
                    variant="outlined"
                  />
                )}
              </Box>

              {!selectedShellType ? (
                <Alert severity="info">
                  Сначала выберите тип оболочки слева
                </Alert>
              ) : loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                  <Typography>Загрузка моделей...</Typography>
                </Box>
              ) : activeCabinets.length === 0 ? (
                <Alert severity="warning">
                  Нет доступных моделей шкафов для выбранного типа оболочки
                </Alert>
              ) : (
                <Grid container spacing={2}>
                  {activeCabinets.map((cabinet) => (
                    <Grid item xs={12} sm={6} key={cabinet.id}>
                      <Card
                        variant="outlined"
                        sx={{
                          borderColor: selectedCabinet === cabinet.id ? 'primary.main' : 'divider',
                          borderWidth: selectedCabinet === cabinet.id ? 2 : 1,
                          cursor: 'pointer'
                        }}
                        onClick={() => handleSelectCabinet(cabinet.id)}
                      >
                        <CardActionArea>
                          <CardContent>
                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                              <Radio
                                value={cabinet.id}
                                checked={selectedCabinet === cabinet.id}
                                sx={{ p: 0, mr: 1 }}
                              />
                              <Typography variant="subtitle1">
                                {cabinet.name}
                              </Typography>
                            </Box>

                            <Typography variant="body2" color="text.secondary" paragraph>
                              {cabinet.description || 'Описание отсутствует'}
                            </Typography>

                            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                              <Chip
                                label={`${cabinet.width}×${cabinet.height}×${cabinet.depth} мм`}
                                size="small"
                                variant="outlined"
                              />
                              <Chip
                                label={`IP${cabinet.ip_rating || '54'}`}
                                size="small"
                                variant="outlined"
                              />
                              <Chip
                                label={cabinet.material_type === 'stainless_steel' ? 'Нерж. сталь' : 'Сталь'}
                                size="small"
                                variant="outlined"
                              />
                            </Box>

                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <Typography variant="caption" color="text.secondary">
                                ID: {cabinet.id.substring(0, 8)}...
                              </Typography>
                              <Typography variant="h6" color="primary">
                                {cabinet.total_price?.toLocaleString('ru-RU') || 0} ₽
                              </Typography>
                            </Box>
                          </CardContent>
                        </CardActionArea>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              )}
            </CardContent>
          </Card>

          {/* Кнопки навигации */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
            <Button variant="outlined" onClick={handleBack}>
              Назад
            </Button>
            <Button variant="contained" onClick={handleNext} disabled={!selectedCabinet}>
              Далее
            </Button>
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
};

export default WizardStepCabinetSelection;