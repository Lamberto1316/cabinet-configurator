// frontend/src/components/CabinetWizard/WizardStepSideWalls.jsx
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
  FormControlLabel
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ViewSidebarIcon from '@mui/icons-material/ViewSidebar';
import AirIcon from '@mui/icons-material/Air';
import BuildIcon from '@mui/icons-material/Build';
import cabinetApi from '../../api/cabinetApi';
import { useConfiguratorStore } from '../../store/configuratorStore';

const WizardStepSideWalls = ({ onNext, onBack }) => {
  const { wizardState, updateWizardStep, currentCabinet } = useConfiguratorStore();

  // СОСТОЯНИЯ КОМПОНЕНТА
  const [components, setComponents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedComponent, setSelectedComponent] = useState(
    wizardState.selectedComponents.side_walls || null
  );
  const [leftSideType, setLeftSideType] = useState('standard'); // 'standard', 'ventilated', 'removable'
  const [rightSideType, setRightSideType] = useState('standard');
  const [includeMountingHoles, setIncludeMountingHoles] = useState(true);

  useEffect(() => {
    loadComponents();
  }, []);

  const loadComponents = async () => {
    try {
      setLoading(true);
      console.log('🔄 Загрузка компонентов боковых стенок...');

      // 1. Получаем ответ от API
      const response = await cabinetApi.getComponents({ category: 'side_wall' });
      console.log('📦 Ответ API для side_wall:', response);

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
      console.error('❌ Ошибка загрузки компонентов боковых стенок:', error);

      // Мок-данные для продолжения работы в случае ошибки API
      const mockComponents = [
        {
          id: 'mock-sidewall-1',
          name: 'Боковые стенки стандартные',
          category: 'side_wall',
          article: 'SIDEWALL-STD-01',
          description: 'Стандартные боковые стенки шкафа',
          price: 9500.00,
          material: 'сталь',
          color: 'RAL 7035',
          specifications: { thickness: 1.0, type: 'standard' }
        }
      ];
      setComponents(mockComponents);

      if (!selectedComponent) {
        setSelectedComponent('mock-sidewall-1');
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
      alert('Выберите тип боковых стенок');
      return;
    }

    // Обновляем состояние в store
    updateWizardStep({
      selectedComponents: {
        ...wizardState.selectedComponents,
        side_walls: selectedComponent,
        side_wall_options: {
          left_type: leftSideType,
          right_type: rightSideType,
          include_mounting_holes: includeMountingHoles
        }
      }
    });

    // Обновляем на бэкенде
    try {
      if (currentCabinet?.id) {
        await cabinetApi.updateWizardStep(currentCabinet.id, {
          step_name: 'side_wall',
          selected_component_id: selectedComponent
        });

        await cabinetApi.updateConfiguration(currentCabinet.id, {
          selected_side_walls_id: selectedComponent,
          side_wall_options: {
            left_type: leftSideType,
            right_type: rightSideType,
            include_mounting_holes: includeMountingHoles
          }
        });
      }

      onNext();
    } catch (error) {
      console.error('Ошибка сохранения:', error);
      alert('Ошибка сохранения выбора боковых стенок');
    }
  };

  const handleBack = () => {
    updateWizardStep({
      selectedComponents: {
        ...wizardState.selectedComponents,
        side_walls: selectedComponent,
        side_wall_options: {
          left_type: leftSideType,
          right_type: rightSideType,
          include_mounting_holes: includeMountingHoles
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
        5. Боковые стенки
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Настройте боковые стенки шкафа. Можно выбрать разные типы для левой и правой сторон.
      </Typography>

      <Grid container spacing={3}>
        {/* Левая колонка - Выбор типа стенок */}
        <Grid item xs={12} md={8}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <ViewSidebarIcon sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6">
                  Боковые стенки
                </Typography>
              </Box>

              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                  <Typography>Загрузка доступных боковых стенок...</Typography>
                </Box>
              ) : components.length === 0 ? (
                <Alert severity="warning">
                  Нет доступных боковых стенок в базе данных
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
                                {component.specifications?.type === 'ventilated' && (
                                  <Chip 
                                    icon={<AirIcon />}
                                    label="Вентилируемая" 
                                    size="small" 
                                    variant="outlined" 
                                    color="info"
                                  />
                                )}
                                {component.specifications?.type === 'removable' && (
                                  <Chip 
                                    icon={<BuildIcon />}
                                    label="Съемная" 
                                    size="small" 
                                    variant="outlined" 
                                    color="warning"
                                  />
                                )}
                                <Chip 
                                  label={`Толщина: ${component.specifications?.thickness || 1.0}мм`} 
                                  size="small" 
                                  variant="outlined" 
                                />
                                <Chip 
                                  label={component.material || 'сталь'} 
                                  size="small" 
                                  variant="outlined" 
                                />
                                <Chip 
                                  label={component.color || 'RAL 7035'} 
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

          {/* Настройки левой и правой сторон */}
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Настройка сторон
              </Typography>

              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="subtitle2" gutterBottom>
                      Левая боковая стенка
                    </Typography>

                    <ToggleButtonGroup
                      value={leftSideType}
                      exclusive
                      onChange={(event, newType) => {
                        if (newType !== null) setLeftSideType(newType);
                      }}
                      orientation="vertical"
                      fullWidth
                    >
                      <ToggleButton value="standard">
                        <Box sx={{ textAlign: 'left', width: '100%' }}>
                          <Typography variant="body2" fontWeight="medium">Стандартная</Typography>
                          <Typography variant="caption" color="text.secondary">
                            Глухая стенка
                          </Typography>
                        </Box>
                      </ToggleButton>

                      <ToggleButton value="ventilated">
                        <Box sx={{ textAlign: 'left', width: '100%' }}>
                          <Typography variant="body2" fontWeight="medium">Вентилируемая</Typography>
                          <Typography variant="caption" color="text.secondary">
                            С перфорацией для охлаждения
                          </Typography>
                        </Box>
                      </ToggleButton>

                      <ToggleButton value="removable">
                        <Box sx={{ textAlign: 'left', width: '100%' }}>
                          <Typography variant="body2" fontWeight="medium">Съемная</Typography>
                          <Typography variant="caption" color="text.secondary">
                            На винтах для легкого доступа
                          </Typography>
                        </Box>
                      </ToggleButton>
                    </ToggleButtonGroup>
                  </Box>
                </Grid>

                <Grid item xs={12} md={6}>
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="subtitle2" gutterBottom>
                      Правая боковая стенка
                    </Typography>

                    <ToggleButtonGroup
                      value={rightSideType}
                      exclusive
                      onChange={(event, newType) => {
                        if (newType !== null) setRightSideType(newType);
                      }}
                      orientation="vertical"
                      fullWidth
                    >
                      <ToggleButton value="standard">
                        <Box sx={{ textAlign: 'left', width: '100%' }}>
                          <Typography variant="body2" fontWeight="medium">Стандартная</Typography>
                          <Typography variant="caption" color="text.secondary">
                            Глухая стенка
                          </Typography>
                        </Box>
                      </ToggleButton>

                      <ToggleButton value="ventilated">
                        <Box sx={{ textAlign: 'left', width: '100%' }}>
                          <Typography variant="body2" fontWeight="medium">Вентилируемая</Typography>
                          <Typography variant="caption" color="text.secondary">
                            С перфорацией для охлаждения
                          </Typography>
                        </Box>
                      </ToggleButton>

                      <ToggleButton value="removable">
                        <Box sx={{ textAlign: 'left', width: '100%' }}>
                          <Typography variant="body2" fontWeight="medium">Съемная</Typography>
                          <Typography variant="caption" color="text.secondary">
                            На винтах для легкого доступа
                          </Typography>
                        </Box>
                      </ToggleButton>
                    </ToggleButtonGroup>
                  </Box>
                </Grid>
              </Grid>

              <Divider sx={{ my: 2 }} />

              <FormGroup>
                <FormControlLabel
                  control={
                    <Checkbox 
                      checked={includeMountingHoles}
                      onChange={(e) => setIncludeMountingHoles(e.target.checked)}
                      defaultChecked
                    />
                  }
                  label={
                    <Box>
                      <Typography variant="body2">Отверстия для монтажа DIN-рейки</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Предварительно просверленные отверстия
                      </Typography>
                    </Box>
                  }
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
                Выбранные боковые стенки
              </Typography>

              {selectedComponentData ? (
                <Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <ViewSidebarIcon sx={{ mr: 1, color: 'primary.main' }} />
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
                    {selectedComponentData.specifications?.thickness && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        Толщина: {selectedComponentData.specifications.thickness} мм
                      </Typography>
                    )}
                    {selectedComponentData.specifications?.type && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        Тип: {selectedComponentData.specifications.type === 'ventilated' ? 'Вентилируемая' : 
                              selectedComponentData.specifications.type === 'removable' ? 'Съемная' : 'Стандартная'}
                      </Typography>
                    )}
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  <Typography variant="h6" gutterBottom>
                    Настройки сторон
                  </Typography>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2">
                      Левая сторона: {leftSideType === 'ventilated' ? 'Вентилируемая' : 
                                    leftSideType === 'removable' ? 'Съемная' : 'Стандартная'}
                    </Typography>
                    <Typography variant="body2">
                      Правая сторона: {rightSideType === 'ventilated' ? 'Вентилируемая' : 
                                     rightSideType === 'removable' ? 'Съемная' : 'Стандартная'}
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      Отверстия для DIN-рейки: {includeMountingHoles ? 'Да' : 'Нет'}
                    </Typography>
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  <Typography variant="h6" gutterBottom>
                    Итоговая стоимость
                  </Typography>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography>Боковые стенки:</Typography>
                    <Typography fontWeight="medium">
                      {selectedComponentData.price?.toLocaleString('ru-RU') || '0'} ₽
                    </Typography>
                  </Box>

                  {includeMountingHoles && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography>Отверстия для DIN-рейки:</Typography>
                      <Typography color="success.main">+ 1 500 ₽</Typography>
                    </Box>
                  )}

                  <Divider sx={{ my: 2 }} />

                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="h6">Всего:</Typography>
                    <Typography variant="h5" color="primary">
                      {(
                        (selectedComponentData.price || 0) + 
                        (includeMountingHoles ? 1500 : 0)
                      ).toLocaleString('ru-RU')} ₽
                    </Typography>
                  </Box>
                </Box>
              ) : (
                <Alert severity="info">
                  Выберите боковые стенки для отображения деталей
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

export default WizardStepSideWalls;