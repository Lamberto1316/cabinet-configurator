// frontend/src/components/CabinetWizard/WizardStepIpRoof.jsx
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
  FormControl,
  FormControlLabel,
  RadioGroup,
  Radio,
  Alert,
  ToggleButton,
  ToggleButtonGroup,
  FormGroup,
  Checkbox,
  Divider
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RoofingIcon from '@mui/icons-material/Roofing';
import WaterDropIcon from '@mui/icons-material/WaterDrop';
import AcUnitIcon from '@mui/icons-material/AcUnit';
import ElectricBoltIcon from '@mui/icons-material/ElectricBolt';
import cabinetApi from '../../api/cabinetApi';
import { useConfiguratorStore } from '../../store/configuratorStore';

const WizardStepIpRoof = ({ onNext, onBack }) => {
  const { wizardState, updateWizardStep, currentCabinet } = useConfiguratorStore();
  
  // СОСТОЯНИЯ КОМПОНЕНТА (ВАЖНО: все должны быть объявлены!)
  const [components, setComponents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedComponent, setSelectedComponent] = useState(
    wizardState.selectedComponents.ip_roof || null
  );
  const [roofType, setRoofType] = useState('standard'); // 'standard', 'canopy', 'ventilated'
  const [ipRating, setIpRating] = useState('IP54');
  const [includeHeating, setIncludeHeating] = useState(false);
  const [includeLightningRod, setIncludeLightningRod] = useState(false);

  useEffect(() => {
    loadComponents();
  }, []);

  const loadComponents = async () => {
    try {
      setLoading(true);
      console.log('🔄 Загрузка компонентов крыши...');
      
      // Получаем ответ от API
      const response = await cabinetApi.getComponents({ category: 'ip_roof' });
      console.log('📦 Ответ API для ip_roof:', response);
      
      // Извлекаем данные из правильной структуры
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
      
      // Автоматически выбираем первый компонент, если ничего не выбрано
      if (componentsData.length > 0 && !selectedComponent) {
        setSelectedComponent(componentsData[0].id);
      }
      
    } catch (error) {
      console.error('❌ Ошибка загрузки компонентов:', error);
      
      // Мок-данные для продолжения работы
      const mockComponents = [
        {
          id: 'mock-roof-1',
          name: 'Крыша стандартная IP54',
          category: 'ip_roof',
          article: 'ROOF-IP54-01',
          description: 'Стандартная крыша для тестирования',
          price: 8500.00,
          material: 'сталь',
          specifications: { ip_rating: 'IP54', type: 'standard' }
        }
      ];
      setComponents(mockComponents);
      
      if (!selectedComponent) {
        setSelectedComponent('mock-roof-1');
      }
      
    } finally {
      setLoading(false);
    }
  };

  const handleSelectComponent = (componentId) => {
    setSelectedComponent(componentId);
    
    // Автоматически устанавливаем IP рейтинг из выбранного компонента
    const selected = components.find(c => c.id === componentId);
    if (selected && selected.specifications?.ip_rating) {
      setIpRating(selected.specifications.ip_rating);
    }
  };

  const handleNext = async () => {
    if (!selectedComponent) {
      alert('Выберите тип крыши');
      return;
    }

    // Обновляем состояние в store
    updateWizardStep({
      selectedComponents: {
        ...wizardState.selectedComponents,
        ip_roof: selectedComponent,
        ip_roof_options: {
          roof_type: roofType,
          ip_rating: ipRating,
          include_heating: includeHeating,
          include_lightning_rod: includeLightningRod
        }
      }
    });

    // Обновляем на бэкенде
    try {
      if (currentCabinet?.id) {
        await cabinetApi.updateWizardStep(currentCabinet.id, {
          step_name: 'ip_roof',
          selected_component_id: selectedComponent
        });

        await cabinetApi.updateConfiguration(currentCabinet.id, {
          selected_ip_rating_id: selectedComponent,
          ip_rating: ipRating,
          roof_options: {
            type: roofType,
            include_heating: includeHeating,
            include_lightning_rod: includeLightningRod
          }
        });
      }
      
      onNext();
    } catch (error) {
      console.error('Ошибка сохранения:', error);
      alert('Ошибка сохранения выбора крыши');
    }
  };

  const handleBack = () => {
    updateWizardStep({
      selectedComponents: {
        ...wizardState.selectedComponents,
        ip_roof: selectedComponent,
        ip_roof_options: {
          roof_type: roofType,
          ip_rating: ipRating,
          include_heating: includeHeating,
          include_lightning_rod: includeLightningRod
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
        2. IP-защита и крыша
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Выберите тип крыши и степень IP-защиты шкафа. Можно добавить опции подогрева и громоотвода.
      </Typography>

      <Grid container spacing={3}>
        {/* Левая колонка - Выбор типа крыши */}
        <Grid item xs={12} md={8}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <RoofingIcon sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6">
                  Типы крыш
                </Typography>
              </Box>

              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                  <Typography>Загрузка...</Typography>
                </Box>
              ) : components.length === 0 ? (
                <Alert severity="warning">
                  Нет доступных крыш в базе данных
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
                            borderWidth: selectedComponent === component.id ? 2 : 1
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
                              </Box>

                              <Typography variant="body2" color="text.secondary" paragraph>
                                {component.description}
                              </Typography>

                              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                                <Chip 
                                  label={`IP${component.specifications?.ip_rating || '54'}`} 
                                  size="small" 
                                  variant="outlined" 
                                />
                                <Chip 
                                  label={component.material || 'сталь'} 
                                  size="small" 
                                  variant="outlined" 
                                />
                                <Chip 
                                  label={component.specifications?.type || 'стандартная'} 
                                  size="small" 
                                  variant="outlined" 
                                />
                              </Box>

                              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                <Typography variant="caption" color="text.secondary">
                                  Артикул: {component.article}
                                </Typography>
                                <Typography variant="h6">
                                  {component.price?.toLocaleString() || 0} ₽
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

          {/* Настройки крыши */}
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Настройки крыши
              </Typography>

              <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle2" gutterBottom sx={{ mb: 1 }}>
                  Тип крыши
                </Typography>
                <ToggleButtonGroup
                  value={roofType}
                  exclusive
                  onChange={(event, newType) => {
                    if (newType !== null) setRoofType(newType);
                  }}
                  orientation="horizontal"
                  fullWidth
                >
                  <ToggleButton value="standard">
                    <Box sx={{ textAlign: 'center', width: '100%' }}>
                      <Typography variant="body2" fontWeight="medium">Стандартная</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Плоская крыша
                      </Typography>
                    </Box>
                  </ToggleButton>

                  <ToggleButton value="canopy">
                    <Box sx={{ textAlign: 'center', width: '100%' }}>
                      <Typography variant="body2" fontWeight="medium">С козырьком</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Защита от осадков
                      </Typography>
                    </Box>
                  </ToggleButton>

                  <ToggleButton value="ventilated">
                    <Box sx={{ textAlign: 'center', width: '100%' }}>
                      <Typography variant="body2" fontWeight="medium">Вентилируемая</Typography>
                      <Typography variant="caption" color="text.secondary">
                        С естественной вентиляцией
                      </Typography>
                    </Box>
                  </ToggleButton>
                </ToggleButtonGroup>
              </Box>

              <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle2" gutterBottom sx={{ mb: 1 }}>
                  Степень защиты IP
                </Typography>
                <ToggleButtonGroup
                  value={ipRating}
                  exclusive
                  onChange={(event, newRating) => {
                    if (newRating !== null) setIpRating(newRating);
                  }}
                  orientation="horizontal"
                  fullWidth
                >
                  <ToggleButton value="IP54">
                    <Box sx={{ textAlign: 'center', width: '100%' }}>
                      <WaterDropIcon sx={{ mb: 0.5 }} />
                      <Typography variant="body2" fontWeight="medium">IP54</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Защита от брызг
                      </Typography>
                    </Box>
                  </ToggleButton>

                  <ToggleButton value="IP55">
                    <Box sx={{ textAlign: 'center', width: '100%' }}>
                      <WaterDropIcon sx={{ mb: 0.5 }} />
                      <Typography variant="body2" fontWeight="medium">IP55</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Защита от струй
                      </Typography>
                    </Box>
                  </ToggleButton>

                  <ToggleButton value="IP65">
                    <Box sx={{ textAlign: 'center', width: '100%' }}>
                      <WaterDropIcon sx={{ mb: 0.5 }} />
                      <Typography variant="body2" fontWeight="medium">IP65</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Пылевлагозащита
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
                      checked={includeHeating} 
                      onChange={(e) => setIncludeHeating(e.target.checked)}
                    />
                  }
                  label={
                    <Box>
                      <Typography variant="body2">Подогрев крыши</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Для предотвращения образования наледи
                      </Typography>
                    </Box>
                  }
                />
                <FormControlLabel
                  control={
                    <Checkbox 
                      checked={includeLightningRod} 
                      onChange={(e) => setIncludeLightningRod(e.target.checked)}
                    />
                  }
                  label={
                    <Box>
                      <Typography variant="body2">Громоотвод</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Защита от грозовых перенапряжений
                      </Typography>
                    </Box>
                  }
                />
              </FormGroup>

              {includeHeating && (
                <Alert severity="info" sx={{ mt: 2 }}>
                  <AcUnitIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Подогрев крыши рекомендуется для регионов с холодным климатом
                </Alert>
              )}

              {includeLightningRod && (
                <Alert severity="info" sx={{ mt: 1 }}>
                  <ElectricBoltIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Громоотвод обязателен для высотных установок
                </Alert>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Правая колонка: Информация и навигация */}
        <Grid item xs={12} md={4}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Выбранная крыша
              </Typography>
              
              {selectedComponentData ? (
                <Box>
                  <Typography variant="subtitle1" gutterBottom>
                    {selectedComponentData.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" paragraph>
                    {selectedComponentData.description}
                  </Typography>
                  
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2">Степень защиты:</Typography>
                      <Typography variant="body2" fontWeight="medium">
                        IP{selectedComponentData.specifications?.ip_rating || '54'}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2">Материал:</Typography>
                      <Typography variant="body2" fontWeight="medium">
                        {selectedComponentData.material || 'сталь'}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2">Тип:</Typography>
                      <Typography variant="body2" fontWeight="medium">
                        {selectedComponentData.specifications?.type || 'стандартная'}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2">Цена:</Typography>
                      <Typography variant="h6" color="primary">
                        {selectedComponentData.price?.toLocaleString() || 0} ₽
                      </Typography>
                    </Box>
                  </Box>
                </Box>
              ) : (
                <Alert severity="info">
                  Крыша не выбрана. Выберите тип крыши из списка.
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Кнопки навигации */}
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Button variant="outlined" onClick={handleBack} fullWidth sx={{ mr: 1 }}>
                  Назад
                </Button>
                <Button 
                  variant="contained" 
                  onClick={handleNext} 
                  disabled={!selectedComponent}
                  fullWidth 
                  sx={{ ml: 1 }}
                >
                  Далее
                </Button>
              </Box>
              
              <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block', textAlign: 'center' }}>
                Шаг 2 из 9 • IP-защита и крыша
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default WizardStepIpRoof;