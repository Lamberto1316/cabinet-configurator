// frontend/src/components/CabinetWizard/WizardStepDoor.jsx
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
import DoorFrontIcon from '@mui/icons-material/DoorFront';
import WindowIcon from '@mui/icons-material/Window';
import LockIcon from '@mui/icons-material/Lock';
import VisibilityIcon from '@mui/icons-material/Visibility';
import cabinetApi from '../../api/cabinetApi';
import { useConfiguratorStore } from '../../store/configuratorStore';

const WizardStepDoor = ({ onNext, onBack }) => {
  const { wizardState, updateWizardStep, currentCabinet } = useConfiguratorStore();

  // СОСТОЯНИЯ КОМПОНЕНТА
  const [components, setComponents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedComponent, setSelectedComponent] = useState(
    wizardState.selectedComponents.door || null
  );
  const [doorType, setDoorType] = useState('single'); // 'single', 'double'
  const [includeWindow, setIncludeWindow] = useState(false);
  const [includeLock, setIncludeLock] = useState(true);
  const [windowType, setWindowType] = useState('rectangular'); // 'rectangular', 'round', 'none'

  useEffect(() => {
    loadComponents();
  }, []);

  const loadComponents = async () => {
    try {
      setLoading(true);
      console.log('🔄 Загрузка компонентов дверей...');

      // 1. Получаем ответ от API
      const response = await cabinetApi.getComponents({ category: 'door' });
      console.log('📦 Ответ API для door:', response);

      // 2. Извлекаем данные из правильной структуры (КЛЮЧЕВОЙ ПАТТЕРН)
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
      console.error('❌ Ошибка загрузки компонентов дверей:', error);

      // Мок-данные для продолжения работы в случае ошибки API
      const mockComponents = [
        {
          id: 'mock-door-1',
          name: 'Дверь стандартная',
          category: 'door',
          article: 'DOOR-STD-01',
          description: 'Стандартная дверь шкафа',
          price: 12000.00,
          material: 'сталь',
          color: 'RAL 7035',
          specifications: { thickness: 1.5, has_window: false }
        }
      ];
      setComponents(mockComponents);

      if (!selectedComponent) {
        setSelectedComponent('mock-door-1');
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
      alert('Выберите тип двери');
      return;
    }

    // Обновляем состояние в store
    updateWizardStep({
      selectedComponents: {
        ...wizardState.selectedComponents,
        door: selectedComponent,
        door_options: {
          door_type: doorType,
          include_window: includeWindow,
          window_type: includeWindow ? windowType : 'none',
          include_lock: includeLock
        }
      }
    });

    // Обновляем на бэкенде
    try {
      if (currentCabinet?.id) {
        await cabinetApi.updateWizardStep(currentCabinet.id, {
          step_name: 'door',
          selected_component_id: selectedComponent
        });

        await cabinetApi.updateConfiguration(currentCabinet.id, {
          selected_door_id: selectedComponent,
          door_options: {
            type: doorType,
            include_window: includeWindow,
            window_type: includeWindow ? windowType : 'none',
            include_lock: includeLock
          }
        });
      }

      onNext();
    } catch (error) {
      console.error('Ошибка сохранения:', error);
      alert('Ошибка сохранения выбора двери');
    }
  };

  const handleBack = () => {
    updateWizardStep({
      selectedComponents: {
        ...wizardState.selectedComponents,
        door: selectedComponent,
        door_options: {
          door_type: doorType,
          include_window: includeWindow,
          window_type: includeWindow ? windowType : 'none',
          include_lock: includeLock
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
        3. Дверь шкафа
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Выберите дверь для шкафа управления. Доступны варианты с окном и без, различные типы замков.
      </Typography>

      <Grid container spacing={3}>
        {/* Левая колонка - Выбор типа двери */}
        <Grid item xs={12} md={8}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <DoorFrontIcon sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6">
                  Типы дверей
                </Typography>
              </Box>

              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                  <Typography>Загрузка доступных дверей...</Typography>
                </Box>
              ) : components.length === 0 ? (
                <Alert severity="warning">
                  Нет доступных дверей в базе данных. Убедитесь, что скрипт seed_cabinet_components.py был выполнен.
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
                                {component.specifications?.has_window && (
                                  <Chip 
                                    icon={<WindowIcon />}
                                    label="С окном" 
                                    size="small" 
                                    variant="outlined" 
                                    color="info"
                                  />
                                )}
                                <Chip 
                                  label={`Толщина: ${component.specifications?.thickness || 1.5}мм`} 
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

          {/* Настройки двери */}
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Дополнительные опции двери
              </Typography>

              <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle2" gutterBottom sx={{ mb: 1 }}>
                  Тип двери
                </Typography>
                <ToggleButtonGroup
                  value={doorType}
                  exclusive
                  onChange={(event, newType) => {
                    if (newType !== null) setDoorType(newType);
                  }}
                  orientation="horizontal"
                  fullWidth
                >
                  <ToggleButton value="single">
                    <Box sx={{ textAlign: 'center', width: '100%' }}>
                      <Typography variant="body2" fontWeight="medium">Одностворчатая</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Стандартная дверь
                      </Typography>
                    </Box>
                  </ToggleButton>

                  <ToggleButton value="double">
                    <Box sx={{ textAlign: 'center', width: '100%' }}>
                      <Typography variant="body2" fontWeight="medium">Двустворчатая</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Для широких шкафов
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
                      checked={includeWindow}
                      onChange={(e) => setIncludeWindow(e.target.checked)}
                      icon={<WindowIcon />}
                      checkedIcon={<WindowIcon />}
                    />
                  }
                  label={
                    <Box>
                      <Typography variant="body2">Установить смотровое окно</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Позволяет видеть индикацию без открытия двери
                      </Typography>
                    </Box>
                  }
                />

                {includeWindow && (
                  <Box sx={{ ml: 4, mt: 1 }}>
                    <Typography variant="subtitle2" gutterBottom sx={{ mb: 1 }}>
                      Форма окна
                    </Typography>
                    <ToggleButtonGroup
                      value={windowType}
                      exclusive
                      onChange={(event, newType) => {
                        if (newType !== null) setWindowType(newType);
                      }}
                      size="small"
                    >
                      <ToggleButton value="rectangular">
                        <Typography variant="body2">Прямоугольное</Typography>
                      </ToggleButton>
                      <ToggleButton value="round">
                        <Typography variant="body2">Круглое</Typography>
                      </ToggleButton>
                    </ToggleButtonGroup>
                  </Box>
                )}

                <FormControlLabel
                  control={
                    <Checkbox 
                      checked={includeLock}
                      onChange={(e) => setIncludeLock(e.target.checked)}
                      icon={<LockIcon />}
                      checkedIcon={<LockIcon />}
                    />
                  }
                  label={
                    <Box>
                      <Typography variant="body2">Замок с ключом</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Защита от несанкционированного доступа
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
                Выбранная дверь
              </Typography>

              {selectedComponentData ? (
                <Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <DoorFrontIcon sx={{ mr: 1, color: 'primary.main' }} />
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
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  <Typography variant="h6" gutterBottom>
                    Итоговая стоимость
                  </Typography>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography>Дверь:</Typography>
                    <Typography fontWeight="medium">
                      {selectedComponentData.price?.toLocaleString('ru-RU') || '0'} ₽
                    </Typography>
                  </Box>

                  {includeWindow && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography>Смотровое окно:</Typography>
                      <Typography color="success.main">+ 2 500 ₽</Typography>
                    </Box>
                  )}

                  {includeLock && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography>Замок:</Typography>
                      <Typography color="success.main">+ 1 800 ₽</Typography>
                    </Box>
                  )}

                  <Divider sx={{ my: 2 }} />

                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="h6">Всего:</Typography>
                    <Typography variant="h5" color="primary">
                      {(
                        (selectedComponentData.price || 0) + 
                        (includeWindow ? 2500 : 0) + 
                        (includeLock ? 1800 : 0)
                      ).toLocaleString('ru-RU')} ₽
                    </Typography>
                  </Box>
                </Box>
              ) : (
                <Alert severity="info">
                  Выберите дверь для отображения деталей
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

export default WizardStepDoor;