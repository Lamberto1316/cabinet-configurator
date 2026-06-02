// frontend/src/components/CabinetWizard/WizardStepBase.jsx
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
  TextField
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import FoundationIcon from '@mui/icons-material/Foundation';
import HeightIcon from '@mui/icons-material/Height';
import AdjustIcon from '@mui/icons-material/Adjust';
import cabinetApi from '../../api/cabinetApi';
import { useConfiguratorStore } from '../../store/configuratorStore';

const WizardStepBase = ({ onNext, onBack }) => {
  const { wizardState, updateWizardStep, currentCabinet } = useConfiguratorStore();

  // СОСТОЯНИЯ КОМПОНЕНТА
  const [components, setComponents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedComponent, setSelectedComponent] = useState(
    wizardState.selectedComponents.base || null
  );
  const [baseType, setBaseType] = useState('standard'); // 'standard', 'adjustable', 'raised'
  const [baseHeight, setBaseHeight] = useState(100); // мм
  const [includeLevelingFeet, setIncludeLevelingFeet] = useState(true);
  const [includeCableChannel, setIncludeCableChannel] = useState(false);

  useEffect(() => {
    loadComponents();
  }, []);

  const loadComponents = async () => {
    try {
      setLoading(true);
      console.log('🔄 Загрузка компонентов основания...');

      // 1. Получаем ответ от API
      const response = await cabinetApi.getComponents({ category: 'base' });
      console.log('📦 Ответ API для base:', response);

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
      console.error('❌ Ошибка загрузки компонентов основания:', error);

      // Мок-данные для продолжения работы в случае ошибки API
      const mockComponents = [
        {
          id: 'mock-base-1',
          name: 'Основание стандартное',
          category: 'base',
          article: 'BASE-STD-01',
          description: 'Стандартное основание шкафа',
          price: 6500.00,
          material: 'сталь',
          color: 'RAL 7035',
          specifications: { 
            type: 'standard', 
            height: 100,
            has_leveling_feet: true 
          }
        }
      ];
      setComponents(mockComponents);

      if (!selectedComponent) {
        setSelectedComponent('mock-base-1');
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
      alert('Выберите тип основания');
      return;
    }

    // Обновляем состояние в store
    updateWizardStep({
      selectedComponents: {
        ...wizardState.selectedComponents,
        base: selectedComponent,
        base_options: {
          base_type: baseType,
          base_height: baseHeight,
          include_leveling_feet: includeLevelingFeet,
          include_cable_channel: includeCableChannel
        }
      }
    });

    // Обновляем на бэкенде
    try {
      if (currentCabinet?.id) {
        await cabinetApi.updateWizardStep(currentCabinet.id, {
          step_name: 'base',
          selected_component_id: selectedComponent
        });

        await cabinetApi.updateConfiguration(currentCabinet.id, {
          selected_base_id: selectedComponent,
          base_options: {
            type: baseType,
            height: baseHeight,
            include_leveling_feet: includeLevelingFeet,
            include_cable_channel: includeCableChannel
          }
        });
      }

      onNext();
    } catch (error) {
      console.error('Ошибка сохранения:', error);
      alert('Ошибка сохранения выбора основания');
    }
  };

  const handleBack = () => {
    updateWizardStep({
      selectedComponents: {
        ...wizardState.selectedComponents,
        base: selectedComponent,
        base_options: {
          base_type: baseType,
          base_height: baseHeight,
          include_leveling_feet: includeLevelingFeet,
          include_cable_channel: includeCableChannel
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
        8. Цоколь (Основание)
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Выберите основание шкафа. Основание обеспечивает устойчивость и защиту от влаги.
      </Typography>

      <Grid container spacing={3}>
        {/* Левая колонка - Выбор типа основания */}
        <Grid item xs={12} md={8}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <FoundationIcon sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6">
                  Основания шкафов
                </Typography>
              </Box>

              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                  <Typography>Загрузка доступных оснований...</Typography>
                </Box>
              ) : components.length === 0 ? (
                <Alert severity="warning">
                  Нет доступных оснований в базе данных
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
                                {component.specifications?.type === 'adjustable' && (
                                  <Chip 
                                    icon={<HeightIcon />}
                                    label="Регулируемое" 
                                    size="small" 
                                    variant="outlined" 
                                    color="info"
                                  />
                                )}
                                {component.specifications?.type === 'raised' && (
                                  <Chip 
                                    label="Повышенное" 
                                    size="small" 
                                    variant="outlined" 
                                    color="warning"
                                  />
                                )}
                                {component.specifications?.height && (
                                  <Chip 
                                    label={`Высота: ${component.specifications.height}мм`} 
                                    size="small" 
                                    variant="outlined" 
                                  />
                                )}
                                {component.specifications?.has_leveling_feet && (
                                  <Chip 
                                    icon={<AdjustIcon />}
                                    label="Регулируемые ножки" 
                                    size="small" 
                                    variant="outlined" 
                                  />
                                )}
                                <Chip 
                                  label={component.material || 'сталь'} 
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

          {/* Настройки основания */}
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Настройка основания
              </Typography>

              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="subtitle2" gutterBottom sx={{ mb: 1 }}>
                      Тип основания
                    </Typography>
                    <ToggleButtonGroup
                      value={baseType}
                      exclusive
                      onChange={(event, newType) => {
                        if (newType !== null) setBaseType(newType);
                      }}
                      orientation="vertical"
                      fullWidth
                    >
                      <ToggleButton value="standard">
                        <Box sx={{ textAlign: 'left', width: '100%' }}>
                          <Typography variant="body2" fontWeight="medium">Стандартное</Typography>
                          <Typography variant="caption" color="text.secondary">
                            Базовая высота 100 мм
                          </Typography>
                        </Box>
                      </ToggleButton>

                      <ToggleButton value="adjustable">
                        <Box sx={{ textAlign: 'left', width: '100%' }}>
                          <HeightIcon sx={{ mb: 0.5 }} />
                          <Typography variant="body2" fontWeight="medium">Регулируемое</Typography>
                          <Typography variant="caption" color="text.secondary">
                            Возможность регулировки высоты
                          </Typography>
                        </Box>
                      </ToggleButton>

                      <ToggleButton value="raised">
                        <Box sx={{ textAlign: 'left', width: '100%' }}>
                          <Typography variant="body2" fontWeight="medium">Повышенное</Typography>
                          <Typography variant="caption" color="text.secondary">
                            Высота 200 мм для защиты от затопления
                          </Typography>
                        </Box>
                      </ToggleButton>
                    </ToggleButtonGroup>
                  </Box>
                </Grid>

                <Grid item xs={12} md={6}>
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="subtitle2" gutterBottom sx={{ mb: 1 }}>
                      Высота основания
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <TextField
                        type="number"
                        value={baseHeight}
                        onChange={(e) => {
                          const value = parseInt(e.target.value);
                          if (value >= 50 && value <= 300) setBaseHeight(value);
                        }}
                        inputProps={{ 
                          min: 50, 
                          max: 300, 
                          step: 10,
                          style: { textAlign: 'center' }
                        }}
                        size="small"
                        sx={{ width: 100 }}
                      />
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="body2" align="center">
                          {baseHeight} мм
                        </Typography>
                        <Typography variant="caption" color="text.secondary" align="center">
                          Рекомендуется: 100-150 мм
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                </Grid>
              </Grid>

              <Divider sx={{ my: 2 }} />

              <FormGroup>
                <FormControlLabel
                  control={
                    <Checkbox 
                      checked={includeLevelingFeet}
                      onChange={(e) => setIncludeLevelingFeet(e.target.checked)}
                      defaultChecked
                      icon={<AdjustIcon />}
                      checkedIcon={<AdjustIcon />}
                    />
                  }
                  label={
                    <Box>
                      <Typography variant="body2">Регулируемые ножки</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Компенсация неровностей пола ±15 мм
                      </Typography>
                    </Box>
                  }
                />

                <FormControlLabel
                  control={
                    <Checkbox 
                      checked={includeCableChannel}
                      onChange={(e) => setIncludeCableChannel(e.target.checked)}
                    />
                  }
                  label={
                    <Box>
                      <Typography variant="body2">Кабельный канал в основании</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Для скрытой прокладки кабелей
                      </Typography>
                    </Box>
                  }
                  sx={{ mt: 2 }}
                />
              </FormGroup>
            </CardContent>
          </Card>
        </Grid>

        {/* Правая колонка - Сводка и кнопки */}
        <Grid item xs={12} md={4}>
          <Card sx={{ position: 'sticky', top: 20 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Выбранное основание
              </Typography>

              {selectedComponentData ? (
                <Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <FoundationIcon sx={{ mr: 1, color: 'primary.main' }} />
                    <Typography variant="subtitle1">
                      {selectedComponentData.name}
                    </Typography>
                  </Box>

                  <Typography variant="body2" color="text.secondary" paragraph>
                    {selectedComponentData.description}
                  </Typography>

                  <Box sx={{ mb: 2 }}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Материал: {selectedComponentData.material || 'сталь'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Цвет: {selectedComponentData.color || 'RAL 7035'}
                    </Typography>
                    {selectedComponentData.specifications?.height && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        Высота: {selectedComponentData.specifications.height} мм
                      </Typography>
                    )}
                    {selectedComponentData.specifications?.type && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        Тип: {selectedComponentData.specifications.type === 'adjustable' ? 'Регулируемое' : 
                              selectedComponentData.specifications.type === 'raised' ? 'Повышенное' : 'Стандартное'}
                      </Typography>
                    )}
                    {selectedComponentData.specifications?.has_leveling_feet && (
                      <Typography variant="caption" color="text-secondary" display="block">
                        Регулируемые ножки: {selectedComponentData.specifications.has_leveling_feet ? 'Да' : 'Нет'}
                      </Typography>
                    )}
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  <Typography variant="h6" gutterBottom>
                    Настройки
                  </Typography>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2">
                      Тип: {baseType === 'adjustable' ? 'Регулируемое' : 
                           baseType === 'raised' ? 'Повышенное' : 'Стандартное'}
                    </Typography>
                    <Typography variant="body2">
                      Высота: {baseHeight} мм
                    </Typography>
                    <Typography variant="body2">
                      Регулируемые ножки: {includeLevelingFeet ? 'Да' : 'Нет'}
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      Кабельный канал: {includeCableChannel ? 'Да' : 'Нет'}
                    </Typography>
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  <Typography variant="h6" gutterBottom>
                    Итоговая стоимость
                  </Typography>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography>Основание:</Typography>
                    <Typography fontWeight="medium">
                      {selectedComponentData.price?.toLocaleString('ru-RU') || '0'} ₽
                    </Typography>
                  </Box>

                  {baseType === 'adjustable' && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography>Регулируемый механизм:</Typography>
                      <Typography color="success.main">+ 2 500 ₽</Typography>
                    </Box>
                  )}

                  {baseType === 'raised' && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography>Повышенная конструкция:</Typography>
                      <Typography color="success.main">+ 1 800 ₽</Typography>
                    </Box>
                  )}

                  {includeLevelingFeet && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography>Регулируемые ножки (4 шт.):</Typography>
                      <Typography color="success.main">+ 1 200 ₽</Typography>
                    </Box>
                  )}

                  {includeCableChannel && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography>Кабельный канал:</Typography>
                      <Typography color="success.main">+ 900 ₽</Typography>
                    </Box>
                  )}

                  <Divider sx={{ my: 2 }} />

                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="h6">Всего:</Typography>
                    <Typography variant="h5" color="primary">
                      {(
                        (selectedComponentData.price || 0) + 
                        (baseType === 'adjustable' ? 2500 : 0) +
                        (baseType === 'raised' ? 1800 : 0) +
                        (includeLevelingFeet ? 1200 : 0) +
                        (includeCableChannel ? 900 : 0)
                      ).toLocaleString('ru-RU')} ₽
                    </Typography>
                  </Box>
                </Box>
              ) : (
                <Alert severity="info">
                  Выберите основание для отображения деталей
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

export default WizardStepBase;