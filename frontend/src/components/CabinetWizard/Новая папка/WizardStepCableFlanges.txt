// frontend/src/components/CabinetWizard/WizardStepCableFlanges.jsx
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
  RadioGroup,
  Radio,
  Alert,
  ToggleButton,
  ToggleButtonGroup,
  FormGroup,
  Checkbox,
  Divider,
  FormControlLabel,
  TextField,
  Slider
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CableIcon from '@mui/icons-material/Cable';
import ElectricBoltIcon from '@mui/icons-material/ElectricBolt';
import StorageIcon from '@mui/icons-material/Storage';
import cabinetApi from '../../api/cabinetApi';
import { useConfiguratorStore } from '../../store/configuratorStore';

const WizardStepCableFlanges = ({ onNext, onBack }) => {
  const { wizardState, updateWizardStep, currentCabinet } = useConfiguratorStore();

  // СОСТОЯНИЯ КОМПОНЕНТА
  const [components, setComponents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedComponent, setSelectedComponent] = useState(
    wizardState.selectedComponents.cable_flange || null
  );
  const [flangeType, setFlangeType] = useState('standard'); // 'standard', 'sealed', 'removable'
  const [cableCount, setCableCount] = useState(4);
  const [includeGlands, setIncludeGlands] = useState(true);
  const [cableDiameter, setCableDiameter] = useState(20); // мм

  useEffect(() => {
    loadComponents();
  }, []);

  const loadComponents = async () => {
    try {
      setLoading(true);
      console.log('🔄 Загрузка компонентов кабельных фланцев...');

      // 1. Получаем ответ от API
      const response = await cabinetApi.getComponents({ category: 'cable_flange' });
      console.log('📦 Ответ API для cable_flange:', response);

      // 2. Извлекаем данные из правильной структуры
      let componentsData = [];

      if (response.data && Array.isArray(response.data.data)) {
        // Структура: {data: [...], total: ...}
        componentsData = response.data.data;
        console.log(`✅ Данные из response.data.data: ${componentsData.length} компонентов`);
      } else if (Array.isArray(response.data)) {
        // Структура: [...] (прямой массив)
        componentsData = response.data;
        console.log(`✅ Данные из response.data: ${componentsData.length} компонентов`);
      } else {
        console.warn('⚠️ Неожиданная структура ответа:', response.data);
        componentsData = [];
      }

      setComponents(componentsData);

      // 3. Автоматически выбираем первый компонент, если ничего не выбрано
      if (componentsData.length > 0 && !selectedComponent) {
        setSelectedComponent(componentsData[0].id);
      }

    } catch (error) {
      console.error('❌ Ошибка загрузки компонентов кабельных фланцев:', error);

      // Мок-данные для продолжения работы в случае ошибки API
      const mockComponents = [
        {
          id: 'mock-flange-1',
          name: 'Кабельный фланец стандартный',
          category: 'cable_flange',
          article: 'FLANGE-STD-01',
          description: 'Стандартный фланец для ввода кабелей',
          price: 3500.00,
          material: 'пластик',
          color: 'черный',
          specifications: { type: 'standard', hole_count: 4, ip_rating: 'IP54' }
        }
      ];
      setComponents(mockComponents);

      if (!selectedComponent) {
        setSelectedComponent('mock-flange-1');
      }

    } finally {
      setLoading(false);
    }
  };

  const handleSelectComponent = (componentId) => {
    setSelectedComponent(componentId);
  };

  const handleNext = async () => {
    if (!selectedComponent) {
      alert('Выберите тип кабельного фланца');
      return;
    }

    // Обновляем состояние в store
    updateWizardStep({
      selectedComponents: {
        ...wizardState.selectedComponents,
        cable_flange: selectedComponent,
        cable_flange_options: {
          flange_type: flangeType,
          cable_count: cableCount,
          include_glands: includeGlands,
          cable_diameter: cableDiameter
        }
      }
    });

    // Обновляем на бэкенде
    try {
      if (currentCabinet?.id) {
        await cabinetApi.updateWizardStep(currentCabinet.id, {
          step_name: 'cable_flange',
          selected_component_id: selectedComponent
        });

        await cabinetApi.updateConfiguration(currentCabinet.id, {
          selected_cable_flange_id: selectedComponent,
          cable_flange_options: {
            type: flangeType,
            cable_count: cableCount,
            include_glands: includeGlands,
            cable_diameter: cableDiameter
          }
        });
      }

      onNext();
    } catch (error) {
      console.error('Ошибка сохранения:', error);
      alert('Ошибка сохранения выбора кабельного фланца');
    }
  };

  const handleBack = () => {
    updateWizardStep({
      selectedComponents: {
        ...wizardState.selectedComponents,
        cable_flange: selectedComponent,
        cable_flange_options: {
          flange_type: flangeType,
          cable_count: cableCount,
          include_glands: includeGlands,
          cable_diameter: cableDiameter
        }
      }
    });
    onBack();
  };

  // Получаем выбранный компонент для отображения деталей
  const selectedComponentData = components.find(c => c.id === selectedComponent);

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom>
        6. Кабельные вводы
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Настройте кабельные вводы и фланцы для подключения силовых и контрольных кабелей.
      </Typography>

      <Grid container spacing={3}>
        {/* Левая колонка - Выбор типа фланцев */}
        <Grid item xs={12} md={8}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <CableIcon sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6">
                  Кабельные фланцы
                </Typography>
              </Box>

              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                  <Typography>Загрузка доступных кабельных фланцев...</Typography>
                </Box>
              ) : components.length === 0 ? (
                <Alert severity="warning">
                  Нет доступных кабельных фланцев в базе данных
                </Alert>
              ) : (
                <RadioGroup
                  value={selectedComponent || ''}
                  onChange={(e) => handleSelectComponent(e.target.value)}
                >
                  <Grid container spacing={2}>
                    {components.map((component) => (
                      <Grid item xs={12} key={component.id}>
                        <Card 
                          variant="outlined"
                          sx={{
                            borderColor: selectedComponent === component.id ? 'primary.main' : 'divider',
                            borderWidth: selectedComponent === component.id ? 2 : 1,
                            backgroundColor: selectedComponent === component.id ? 'action.hover' : 'background.paper'
                          }}
                        >
                          <CardActionArea onClick={() => handleSelectComponent(component.id)}>
                            <CardContent>
                              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                                <Radio 
                                  value={component.id} 
                                  checked={selectedComponent === component.id}
                                  sx={{ p: 0, mr: 1 }}
                                />
                                <Typography variant="subtitle1">
                                  {component.name}
                                </Typography>
                                {selectedComponent === component.id && (
                                  <CheckCircleIcon sx={{ ml: 1, color: 'success.main', fontSize: 20 }} />
                                )}
                              </Box>

                              <Typography variant="body2" color="text.secondary" paragraph>
                                {component.description}
                              </Typography>

                              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                                {component.specifications?.ip_rating && (
                                  <Chip 
                                    label={`IP${component.specifications.ip_rating}`} 
                                    size="small" 
                                    variant="outlined" 
                                  />
                                )}
                                {component.specifications?.hole_count && (
                                  <Chip 
                                    icon={<StorageIcon />}
                                    label={`${component.specifications.hole_count} отверстий`} 
                                    size="small" 
                                    variant="outlined" 
                                  />
                                )}
                                {component.specifications?.type === 'sealed' && (
                                  <Chip 
                                    label="Герметичный" 
                                    size="small" 
                                    variant="outlined" 
                                    color="success"
                                  />
                                )}
                                <Chip 
                                  label={component.material || 'пластик'} 
                                  size="small" 
                                  variant="outlined" 
                                />
                              </Box>

                              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                <Typography variant="caption" color="text.secondary">
                                  Артикул: {component.article || 'N/A'}
                                </Typography>
                                <Typography variant="h6">
                                  {component.price?.toLocaleString('ru-RU') || '0'} ₽
                                </Typography>
                              </Box>
                            </CardContent>
                          </CardActionArea>
                        </Card>
                      </Grid>
                    ))}
                  </Grid>
                </RadioGroup>
              )}
            </CardContent>
          </Card>

          {/* Настройки кабельных вводов */}
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Настройка кабельных вводов
              </Typography>

              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="subtitle2" gutterBottom sx={{ mb: 1 }}>
                      Тип фланца
                    </Typography>
                    <ToggleButtonGroup
                      value={flangeType}
                      exclusive
                      onChange={(event, newType) => {
                        if (newType !== null) setFlangeType(newType);
                      }}
                      orientation="vertical"
                      fullWidth
                    >
                      <ToggleButton value="standard">
                        <Box sx={{ textAlign: 'left', width: '100%' }}>
                          <Typography variant="body2" fontWeight="medium">Стандартный</Typography>
                          <Typography variant="caption" color="text.secondary">
                            Базовый фланец с отверстиями
                          </Typography>
                        </Box>
                      </ToggleButton>

                      <ToggleButton value="sealed">
                        <Box sx={{ textAlign: 'left', width: '100%' }}>
                          <Typography variant="body2" fontWeight="medium">Герметичный</Typography>
                          <Typography variant="caption" color="text.secondary">
                            С уплотнениями IP65/66
                          </Typography>
                        </Box>
                      </ToggleButton>

                      <ToggleButton value="removable">
                        <Box sx={{ textAlign: 'left', width: '100%' }}>
                          <Typography variant="body2" fontWeight="medium">Съемный</Typography>
                          <Typography variant="caption" color="text.secondary">
                            Для временного подключения
                          </Typography>
                        </Box>
                      </ToggleButton>
                    </ToggleButtonGroup>
                  </Box>
                </Grid>

                <Grid item xs={12} md={6}>
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="subtitle2" gutterBottom sx={{ mb: 1 }}>
                      Количество кабелей
                    </Typography>
                    <Box sx={{ px: 2 }}>
                      <Slider
                        value={cableCount}
                        onChange={(event, newValue) => setCableCount(newValue)}
                        valueLabelDisplay="auto"
                        step={1}
                        marks={[
                          { value: 1, label: '1' },
                          { value: 4, label: '4' },
                          { value: 8, label: '8' },
                          { value: 12, label: '12' }
                        ]}
                        min={1}
                        max={12}
                        sx={{ mt: 1 }}
                      />
                    </Box>
                    <Typography variant="caption" color="text.secondary" align="center">
                      Выбрано: {cableCount} кабелей
                    </Typography>
                  </Box>
                </Grid>
              </Grid>

              <Divider sx={{ my: 2 }} />

              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" gutterBottom>
                      Диаметр кабеля, мм
                    </Typography>
                    <TextField
                      type="number"
                      value={cableDiameter}
                      onChange={(e) => {
                        const value = parseInt(e.target.value);
                        if (value >= 5 && value <= 50) setCableDiameter(value);
                      }}
                      inputProps={{ min: 5, max: 50, step: 1 }}
                      fullWidth
                      size="small"
                    />
                    <Typography variant="caption" color="text.secondary">
                      Диапазон: 5-50 мм
                    </Typography>
                  </Box>
                </Grid>

                <Grid item xs={12} md={6}>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" gutterBottom sx={{ mb: 2 }}>
                      Дополнительные опции
                    </Typography>
                    <FormGroup>
                      <FormControlLabel
                        control={
                          <Checkbox 
                            checked={includeGlands}
                            onChange={(e) => setIncludeGlands(e.target.checked)}
                            defaultChecked
                            icon={<ElectricBoltIcon />}
                            checkedIcon={<ElectricBoltIcon />}
                          />
                        }
                        label={
                          <Box>
                            <Typography variant="body2">Кабельные сальники</Typography>
                            <Typography variant="caption" color="text.secondary">
                              Уплотнительные элементы для каждого кабеля
                            </Typography>
                          </Box>
                        }
                      />
                    </FormGroup>
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Правая колонка - Сводка и кнопки */}
        <Grid item xs={12} md={4}>
          <Card sx={{ position: 'sticky', top: 20 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Выбранный кабельный фланец
              </Typography>

              {selectedComponentData ? (
                <Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <CableIcon sx={{ mr: 1, color: 'primary.main' }} />
                    <Typography variant="subtitle1">
                      {selectedComponentData.name}
                    </Typography>
                  </Box>

                  <Typography variant="body2" color="text.secondary" paragraph>
                    {selectedComponentData.description}
                  </Typography>

                  <Box sx={{ mb: 2 }}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Материал: {selectedComponentData.material || 'пластик'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Цвет: {selectedComponentData.color || 'черный'}
                    </Typography>
                    {selectedComponentData.specifications?.ip_rating && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        Защита: IP{selectedComponentData.specifications.ip_rating}
                      </Typography>
                    )}
                    {selectedComponentData.specifications?.hole_count && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        Отверстий: {selectedComponentData.specifications.hole_count}
                      </Typography>
                    )}
                    {selectedComponentData.specifications?.type && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        Тип: {selectedComponentData.specifications.type === 'sealed' ? 'Герметичный' : 
                              selectedComponentData.specifications.type === 'removable' ? 'Съемный' : 'Стандартный'}
                      </Typography>
                    )}
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  <Typography variant="h6" gutterBottom>
                    Настройки
                  </Typography>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2">
                      Тип фланца: {flangeType === 'sealed' ? 'Герметичный' : 
                                 flangeType === 'removable' ? 'Съемный' : 'Стандартный'}
                    </Typography>
                    <Typography variant="body2">
                      Кабелей: {cableCount} шт.
                    </Typography>
                    <Typography variant="body2">
                      Диаметр кабеля: {cableDiameter} мм
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      Сальники: {includeGlands ? 'Да' : 'Нет'}
                    </Typography>
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  <Typography variant="h6" gutterBottom>
                    Итоговая стоимость
                  </Typography>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography>Кабельный фланец:</Typography>
                    <Typography fontWeight="medium">
                      {selectedComponentData.price?.toLocaleString('ru-RU') || '0'} ₽
                    </Typography>
                  </Box>

                  {includeGlands && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography>Сальники ({cableCount} шт.):</Typography>
                      <Typography color="success.main">+ {cableCount * 250} ₽</Typography>
                    </Box>
                  )}

                  {flangeType === 'sealed' && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography>Герметизация:</Typography>
                      <Typography color="success.main">+ 1 200 ₽</Typography>
                    </Box>
                  )}

                  <Divider sx={{ my: 2 }} />

                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="h6">Всего:</Typography>
                    <Typography variant="h5" color="primary">
                      {(
                        (selectedComponentData.price || 0) + 
                        (includeGlands ? cableCount * 250 : 0) +
                        (flangeType === 'sealed' ? 1200 : 0)
                      ).toLocaleString('ru-RU')} ₽
                    </Typography>
                  </Box>
                </Box>
              ) : (
                <Alert severity="info">
                  Выберите кабельный фланец для отображения деталей
                </Alert>
              )}

              <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
                <Button
                  variant="outlined"
                  onClick={handleBack}
                  fullWidth
                >
                  Назад
                </Button>
                <Button
                  variant="contained"
                  onClick={handleNext}
                  disabled={!selectedComponent}
                  fullWidth
                >
                  Далее
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default WizardStepCableFlanges;