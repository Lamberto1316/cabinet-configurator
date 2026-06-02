// frontend/src/components/CabinetWizard/WizardStepLiftingLugs.jsx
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
  Slider
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import SafetyDividerIcon from '@mui/icons-material/SafetyDivider';
import BuildIcon from '@mui/icons-material/Build';
import cabinetApi from '../../api/cabinetApi';
import { useConfiguratorStore } from '../../store/configuratorStore';

const WizardStepLiftingLugs = ({ onNext, onBack }) => {
  const { wizardState, updateWizardStep, currentCabinet } = useConfiguratorStore();

  // СОСТОЯНИЯ КОМПОНЕНТА
  const [components, setComponents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedComponent, setSelectedComponent] = useState(
    wizardState.selectedComponents.lifting_lugs || null
  );
  const [lugType, setLugType] = useState('standard'); // 'standard', 'heavy_duty', 'retractable'
  const [lugCount, setLugCount] = useState(4);
  const [loadCapacity, setLoadCapacity] = useState(100); // кг
  const [includeSafetyLock, setIncludeSafetyLock] = useState(true);

  useEffect(() => {
    loadComponents();
  }, []);

  const loadComponents = async () => {
    try {
      setLoading(true);
      console.log('🔄 Загрузка компонентов рым-болтов...');

      // 1. Получаем ответ от API
      const response = await cabinetApi.getComponents({ category: 'lifting_lug' });
      console.log('📦 Ответ API для lifting_lug:', response);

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
      console.error('❌ Ошибка загрузки компонентов рым-болтов:', error);

      // Мок-данные для продолжения работы в случае ошибки API
      const mockComponents = [
        {
          id: 'mock-lug-1',
          name: 'Рым-болты стандартные',
          category: 'lifting_lug',
          article: 'LUG-STD-01',
          description: 'Стандартные рым-болты для подъема шкафа',
          price: 2800.00,
          material: 'сталь',
          specifications: { 
            type: 'standard', 
            load_capacity: 100,
            thread_size: 'M10'
          }
        }
      ];
      setComponents(mockComponents);

      if (!selectedComponent) {
        setSelectedComponent('mock-lug-1');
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
      alert('Выберите тип рым-болтов');
      return;
    }

    // Обновляем состояние в store
    updateWizardStep({
      selectedComponents: {
        ...wizardState.selectedComponents,
        lifting_lugs: selectedComponent,
        lifting_lug_options: {
          lug_type: lugType,
          lug_count: lugCount,
          load_capacity: loadCapacity,
          include_safety_lock: includeSafetyLock
        }
      }
    });

    // Обновляем на бэкенде
    try {
      if (currentCabinet?.id) {
        await cabinetApi.updateWizardStep(currentCabinet.id, {
          step_name: 'lifting_lugs',
          selected_component_id: selectedComponent
        });

        await cabinetApi.updateConfiguration(currentCabinet.id, {
          selected_lifting_lugs_id: selectedComponent,
          lifting_lug_options: {
            type: lugType,
            count: lugCount,
            load_capacity: loadCapacity,
            include_safety_lock: includeSafetyLock
          }
        });
      }

      onNext();
    } catch (error) {
      console.error('Ошибка сохранения:', error);
      alert('Ошибка сохранения выбора рым-болтов');
    }
  };

  const handleBack = () => {
    updateWizardStep({
      selectedComponents: {
        ...wizardState.selectedComponents,
        lifting_lugs: selectedComponent,
        lifting_lug_options: {
          lug_type: lugType,
          lug_count: lugCount,
          load_capacity: loadCapacity,
          include_safety_lock: includeSafetyLock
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
        7. Подъемные проушины (рым-болты)
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Выберите рым-болты для безопасного подъема и перемещения шкафа.
      </Typography>

      <Grid container spacing={3}>
        {/* Левая колонка - Выбор типа рым-болтов */}
        <Grid item xs={12} md={8}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <FitnessCenterIcon sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6">
                  Рым-болты
                </Typography>
              </Box>

              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                  <Typography>Загрузка доступных рым-болтов...</Typography>
                </Box>
              ) : components.length === 0 ? (
                <Alert severity="warning">
                  Нет доступных рым-болтов в базе данных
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
                                {component.specifications?.load_capacity && (
                                  <Chip 
                                    icon={<FitnessCenterIcon />}
                                    label={`${component.specifications.load_capacity} кг`} 
                                    size="small" 
                                    variant="outlined" 
                                  />
                                )}
                                {component.specifications?.type === 'heavy_duty' && (
                                  <Chip 
                                    label="Усиленные" 
                                    size="small" 
                                    variant="outlined" 
                                    color="error"
                                  />
                                )}
                                {component.specifications?.type === 'retractable' && (
                                  <Chip 
                                    icon={<BuildIcon />}
                                    label="Выдвижные" 
                                    size="small" 
                                    variant="outlined" 
                                    color="warning"
                                  />
                                )}
                                {component.specifications?.thread_size && (
                                  <Chip 
                                    label={`Резьба ${component.specifications.thread_size}`} 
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

          {/* Настройки рым-болтов */}
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Настройка подъемных элементов
              </Typography>

              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="subtitle2" gutterBottom sx={{ mb: 1 }}>
                      Тип рым-болтов
                    </Typography>
                    <ToggleButtonGroup
                      value={lugType}
                      exclusive
                      onChange={(event, newType) => {
                        if (newType !== null) setLugType(newType);
                      }}
                      orientation="vertical"
                      fullWidth
                    >
                      <ToggleButton value="standard">
                        <Box sx={{ textAlign: 'left', width: '100%' }}>
                          <Typography variant="body2" fontWeight="medium">Стандартные</Typography>
                          <Typography variant="caption" color="text.secondary">
                            Для шкафов до 200 кг
                          </Typography>
                        </Box>
                      </ToggleButton>

                      <ToggleButton value="heavy_duty">
                        <Box sx={{ textAlign: 'left', width: '100%' }}>
                          <Typography variant="body2" fontWeight="medium">Усиленные</Typography>
                          <Typography variant="caption" color="text.secondary">
                            Для тяжелых шкафов до 500 кг
                          </Typography>
                        </Box>
                      </ToggleButton>

                      <ToggleButton value="retractable">
                        <Box sx={{ textAlign: 'left', width: '100%' }}>
                          <Typography variant="body2" fontWeight="medium">Выдвижные</Typography>
                          <Typography variant="caption" color="text.secondary">
                            Скрываются после монтажа
                          </Typography>
                        </Box>
                      </ToggleButton>
                    </ToggleButtonGroup>
                  </Box>
                </Grid>

                <Grid item xs={12} md={6}>
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="subtitle2" gutterBottom sx={{ mb: 1 }}>
                      Количество
                    </Typography>
                    <Box sx={{ px: 2 }}>
                      <Slider
                        value={lugCount}
                        onChange={(event, newValue) => setLugCount(newValue)}
                        valueLabelDisplay="auto"
                        step={2}
                        marks={[
                          { value: 2, label: '2' },
                          { value: 4, label: '4' },
                          { value: 6, label: '6' },
                          { value: 8, label: '8' }
                        ]}
                        min={2}
                        max={8}
                        sx={{ mt: 1 }}
                      />
                    </Box>
                    <Typography variant="caption" color="text.secondary" align="center">
                      Выбрано: {lugCount} рым-болта
                    </Typography>
                  </Box>
                </Grid>
              </Grid>

              <Divider sx={{ my: 2 }} />

              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" gutterBottom sx={{ mb: 1 }}>
                      Необходимая грузоподъемность
                    </Typography>
                    <Box sx={{ px: 2 }}>
                      <Slider
                        value={loadCapacity}
                        onChange={(event, newValue) => setLoadCapacity(newValue)}
                        valueLabelDisplay="auto"
                        step={25}
                        marks={[
                          { value: 50, label: '50 кг' },
                          { value: 100, label: '100 кг' },
                          { value: 200, label: '200 кг' },
                          { value: 500, label: '500 кг' }
                        ]}
                        min={50}
                        max={500}
                        sx={{ mt: 1 }}
                      />
                    </Box>
                    <Typography variant="caption" color="text.secondary" align="center">
                      Грузоподъемность: {loadCapacity} кг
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
                            checked={includeSafetyLock}
                            onChange={(e) => setIncludeSafetyLock(e.target.checked)}
                            defaultChecked
                            icon={<SafetyDividerIcon />}
                            checkedIcon={<SafetyDividerIcon />}
                          />
                        }
                        label={
                          <Box>
                            <Typography variant="body2">Страховочные замки</Typography>
                            <Typography variant="caption" color="text.secondary">
                              Предотвращают случайное выпадение крюка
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
                Выбранные рым-болты
              </Typography>

              {selectedComponentData ? (
                <Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <FitnessCenterIcon sx={{ mr: 1, color: 'primary.main' }} />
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
                    {selectedComponentData.specifications?.load_capacity && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        Грузоподъемность: {selectedComponentData.specifications.load_capacity} кг
                      </Typography>
                    )}
                    {selectedComponentData.specifications?.thread_size && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        Резьба: {selectedComponentData.specifications.thread_size}
                      </Typography>
                    )}
                    {selectedComponentData.specifications?.type && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        Тип: {selectedComponentData.specifications.type === 'heavy_duty' ? 'Усиленные' : 
                              selectedComponentData.specifications.type === 'retractable' ? 'Выдвижные' : 'Стандартные'}
                      </Typography>
                    )}
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  <Typography variant="h6" gutterBottom>
                    Настройки
                  </Typography>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2">
                      Тип: {lugType === 'heavy_duty' ? 'Усиленные' : 
                           lugType === 'retractable' ? 'Выдвижные' : 'Стандартные'}
                    </Typography>
                    <Typography variant="body2">
                      Количество: {lugCount} шт.
                    </Typography>
                    <Typography variant="body2">
                      Грузоподъемность: {loadCapacity} кг
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      Страховочные замки: {includeSafetyLock ? 'Да' : 'Нет'}
                    </Typography>
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  <Typography variant="h6" gutterBottom>
                    Итоговая стоимость
                  </Typography>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography>Рым-болты (комплект):</Typography>
                    <Typography fontWeight="medium">
                      {selectedComponentData.price?.toLocaleString('ru-RU') || '0'} ₽
                    </Typography>
                  </Box>

                  {lugType === 'heavy_duty' && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography>Усиленная конструкция:</Typography>
                      <Typography color="success.main">+ 1 800 ₽</Typography>
                    </Box>
                  )}

                  {lugType === 'retractable' && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography>Выдвижной механизм:</Typography>
                      <Typography color="success.main">+ 3 200 ₽</Typography>
                    </Box>
                  )}

                  {lugCount > 4 && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography>Доп. рым-болты ({lugCount - 4} шт.):</Typography>
                      <Typography color="success.main">+ {(lugCount - 4) * 450} ₽</Typography>
                    </Box>
                  )}

                  {includeSafetyLock && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography>Страховочные замки:</Typography>
                      <Typography color="success.main">+ {lugCount * 120} ₽</Typography>
                    </Box>
                  )}

                  <Divider sx={{ my: 2 }} />

                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="h6">Всего:</Typography>
                    <Typography variant="h5" color="primary">
                      {(
                        (selectedComponentData.price || 0) + 
                        (lugType === 'heavy_duty' ? 1800 : 0) +
                        (lugType === 'retractable' ? 3200 : 0) +
                        (lugCount > 4 ? (lugCount - 4) * 450 : 0) +
                        (includeSafetyLock ? lugCount * 120 : 0)
                      ).toLocaleString('ru-RU')} ₽
                    </Typography>
                  </Box>
                </Box>
              ) : (
                <Alert severity="info">
                  Выберите рым-болты для отображения деталей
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

export default WizardStepLiftingLugs;