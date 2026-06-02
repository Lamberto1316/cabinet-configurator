// frontend/src/components/CabinetWizard/WizardStepBackWall.jsx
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
import WallpaperIcon from '@mui/icons-material/Wallpaper';
import AirIcon from '@mui/icons-material/Air';
import BuildIcon from '@mui/icons-material/Build';
import cabinetApi from '../../api/cabinetApi';
import { useConfiguratorStore } from '../../store/configuratorStore';

const WizardStepBackWall = ({ onNext, onBack }) => {
  const { wizardState, updateWizardStep, currentCabinet } = useConfiguratorStore();

  // СОСТОЯНИЯ КОМПОНЕНТА
  const [components, setComponents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedComponent, setSelectedComponent] = useState(
    wizardState.selectedComponents.back_wall || null
  );
  const [wallType, setWallType] = useState('solid'); // 'solid', 'perforated', 'removable'
  const [includeMountingHoles, setIncludeMountingHoles] = useState(true);
  const [includeCableHoles, setIncludeCableHoles] = useState(false);

  useEffect(() => {
    loadComponents();
  }, []);

  const loadComponents = async () => {
    try {
      setLoading(true);
      console.log('🔄 Загрузка компонентов задних стенок...');

      // 1. Получаем ответ от API
      const response = await cabinetApi.getComponents({ category: 'back_wall' });
      console.log('📦 Ответ API для back_wall:', response);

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
      console.error('❌ Ошибка загрузки компонентов задних стенок:', error);

      // Мок-данные для продолжения работы в случае ошибки API
      const mockComponents = [
        {
          id: 'mock-backwall-1',
          name: 'Задняя стенка стандартная',
          category: 'back_wall',
          article: 'BACKWALL-STD-01',
          description: 'Стандартная задняя стенка шкафа',
          price: 8500.00,
          material: 'сталь',
          color: 'RAL 7035',
          specifications: { thickness: 1.0, type: 'solid' }
        }
      ];
      setComponents(mockComponents);

      if (!selectedComponent) {
        setSelectedComponent('mock-backwall-1');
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
      alert('Выберите тип задней стенки');
      return;
    }

    // Обновляем состояние в store
    updateWizardStep({
      selectedComponents: {
        ...wizardState.selectedComponents,
        back_wall: selectedComponent,
        back_wall_options: {
          wall_type: wallType,
          include_mounting_holes: includeMountingHoles,
          include_cable_holes: includeCableHoles
        }
      }
    });

    // Обновляем на бэкенде
    try {
      if (currentCabinet?.id) {
        await cabinetApi.updateWizardStep(currentCabinet.id, {
          step_name: 'back_wall',
          selected_component_id: selectedComponent
        });

        await cabinetApi.updateConfiguration(currentCabinet.id, {
          selected_back_wall_id: selectedComponent,
          back_wall_options: {
            type: wallType,
            include_mounting_holes: includeMountingHoles,
            include_cable_holes: includeCableHoles
          }
        });
      }

      onNext();
    } catch (error) {
      console.error('Ошибка сохранения:', error);
      alert('Ошибка сохранения выбора задней стенки');
    }
  };

  const handleBack = () => {
    updateWizardStep({
      selectedComponents: {
        ...wizardState.selectedComponents,
        back_wall: selectedComponent,
        back_wall_options: {
          wall_type: wallType,
          include_mounting_holes: includeMountingHoles,
          include_cable_holes: includeCableHoles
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
        4. Задняя стенка
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Выберите тип задней стенки шкафа. Доступны варианты с перфорацией, съемные и стандартные.
      </Typography>

      <Grid container spacing={3}>
        {/* Левая колонка - Выбор типа задней стенки */}
        <Grid item xs={12} md={8}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <WallpaperIcon sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6">
                  Типы задних стенок
                </Typography>
              </Box>

              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                  <Typography>Загрузка доступных задних стенок...</Typography>
                </Box>
              ) : components.length === 0 ? (
                <Alert severity="warning">
                  Нет доступных задних стенок в базе данных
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
                                {component.specifications?.type === 'perforated' && (
                                  <Chip 
                                    icon={<AirIcon />}
                                    label="Перфорированная" 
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

          {/* Настройки задней стенки */}
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Дополнительные опции задней стенки
              </Typography>

              <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle2" gutterBottom sx={{ mb: 1 }}>
                  Тип стенки
                </Typography>
                <ToggleButtonGroup
                  value={wallType}
                  exclusive
                  onChange={(event, newType) => {
                    if (newType !== null) setWallType(newType);
                  }}
                  orientation="horizontal"
                  fullWidth
                >
                  <ToggleButton value="solid">
                    <Box sx={{ textAlign: 'center', width: '100%' }}>
                      <Typography variant="body2" fontWeight="medium">Глухая</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Стандартная цельная стенка
                      </Typography>
                    </Box>
                  </ToggleButton>

                  <ToggleButton value="perforated">
                    <Box sx={{ textAlign: 'center', width: '100%' }}>
                      <AirIcon sx={{ mb: 0.5 }} />
                      <Typography variant="body2" fontWeight="medium">Перфорированная</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Для лучшей вентиляции
                      </Typography>
                    </Box>
                  </ToggleButton>

                  <ToggleButton value="removable">
                    <Box sx={{ textAlign: 'center', width: '100%' }}>
                      <BuildIcon sx={{ mb: 0.5 }} />
                      <Typography variant="body2" fontWeight="medium">Съемная</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Для удобного монтажа
                      </Typography>
                    </Box>
                  </ToggleButton>
                </ToggleButtonGroup>
              </Box>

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
                      <Typography variant="body2">Предварительные отверстия для монтажа</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Готовые отверстия для DIN-рейки и компонентов
                      </Typography>
                    </Box>
                  }
                />

                <FormControlLabel
                  control={
                    <Checkbox 
                      checked={includeCableHoles}
                      onChange={(e) => setIncludeCableHoles(e.target.checked)}
                    />
                  }
                  label={
                    <Box>
                      <Typography variant="body2">Отверстия для кабелей</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Прорези для ввода силовых кабелей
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
                Выбранная задняя стенка
              </Typography>

              {selectedComponentData ? (
                <Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <WallpaperIcon sx={{ mr: 1, color: 'primary.main' }} />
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
                        Тип: {selectedComponentData.specifications.type === 'perforated' ? 'Перфорированная' : 
                              selectedComponentData.specifications.type === 'removable' ? 'Съемная' : 'Глухая'}
                      </Typography>
                    )}
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  <Typography variant="h6" gutterBottom>
                    Итоговая стоимость
                  </Typography>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography>Задняя стенка:</Typography>
                    <Typography fontWeight="medium">
                      {selectedComponentData.price?.toLocaleString('ru-RU') || '0'} ₽
                    </Typography>
                  </Box>

                  {includeMountingHoles && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography>Отверстия для монтажа:</Typography>
                      <Typography color="success.main">+ 1 200 ₽</Typography>
                    </Box>
                  )}

                  {includeCableHoles && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography>Отверстия для кабелей:</Typography>
                      <Typography color="success.main">+ 800 ₽</Typography>
                    </Box>
                  )}

                  <Divider sx={{ my: 2 }} />

                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="h6">Всего:</Typography>
                    <Typography variant="h5" color="primary">
                      {(
                        (selectedComponentData.price || 0) + 
                        (includeMountingHoles ? 1200 : 0) + 
                        (includeCableHoles ? 800 : 0)
                      ).toLocaleString('ru-RU')} ₽
                    </Typography>
                  </Box>
                </Box>
              ) : (
                <Alert severity="info">
                  Выберите заднюю стенку для отображения деталей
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

export default WizardStepBackWall;