// frontend/src/components/CabinetWizard/WizardStepFrameCompleted.jsx
import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  Alert,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CheckIcon from '@mui/icons-material/Check';
import ErrorIcon from '@mui/icons-material/Error';
import WarningIcon from '@mui/icons-material/Warning';
import cabinetApi from '../../api/cabinetApi';
import { useConfiguratorStore } from '../../store/configuratorStore';

const WizardStepFrameCompleted = ({ onComplete, onBack }) => {
  const { wizardState, currentCabinet, resetWizard } = useConfiguratorStore();
  const [loading, setLoading] = useState(true);
  const [configurationSummary, setConfigurationSummary] = useState(null);
  const [validationErrors, setValidationErrors] = useState([]);
  const [validationWarnings, setValidationWarnings] = useState([]);

  useEffect(() => {
    loadConfigurationSummary();
  }, []);

  const loadConfigurationSummary = async () => {
    try {
      setLoading(true);

      // Получаем сводку конфигурации с бэкенда
      if (currentCabinet?.id) {
        const response = await cabinetApi.getConfigurationSummary(currentCabinet.id);
        console.log('📦 Сводка конфигурации:', response.data);
        
        // Проверяем структуру ответа API
        let summaryData = response.data;
        if (response.data && response.data.data) {
          summaryData = response.data.data;
        }
        
        setConfigurationSummary(summaryData);

        // Проверяем валидность конфигурации
        const validationResponse = await cabinetApi.validateConfiguration(currentCabinet.id);
        console.log('🔍 Результат валидации:', validationResponse.data);

        let validationData = validationResponse.data;
        if (validationResponse.data && validationResponse.data.data) {
          validationData = validationResponse.data.data;
        }

        if (validationData.errors) {
          setValidationErrors(validationData.errors);
        }
        if (validationData.warnings) {
          setValidationWarnings(validationData.warnings);
        }
      } else {
        // Создаем локальную сводку из состояния wizardState
        const localSummary = generateLocalSummary();
        setConfigurationSummary(localSummary);
      }

    } catch (error) {
      console.error('❌ Ошибка загрузки сводки:', error);
      
      // Создаем локальную сводку в случае ошибки
      const localSummary = generateLocalSummary();
      setConfigurationSummary(localSummary);
      setValidationErrors([{ message: 'Не удалось загрузить полную сводку с сервера' }]);
      
    } finally {
      setLoading(false);
    }
  };

  const generateLocalSummary = () => {
    // Генерируем сводку на основе данных из wizardState
    const selectedComponents = wizardState.selectedComponents || {};
    
    const summary = {
      cabinet_type: currentCabinet?.name || 'Не выбран',
      total_price: calculateTotalPrice(),
      components: Object.entries(selectedComponents).map(([category, componentId]) => ({
        category,
        componentId,
        name: getComponentName(category, componentId),
        price: getComponentPrice(category, componentId)
      })),
      timestamp: new Date().toLocaleString('ru-RU')
    };

    return summary;
  };

  const calculateTotalPrice = () => {
    // Простой расчет общей стоимости (в реальном приложении нужно получать с бэкенда)
    let total = 0;
    const selectedComponents = wizardState.selectedComponents || {};
    
    // Базовые цены для демонстрации
    const basePrices = {
      cabinet: 15000,
      ip_roof: 8500,
      door: 12000,
      back_wall: 8500,
      side_walls: 9500,
      cable_flange: 3500,
      lifting_lugs: 2800,
      base: 6500
    };

    Object.keys(selectedComponents).forEach(category => {
      total += basePrices[category] || 0;
    });

    return total;
  };

  const getComponentName = (category, componentId) => {
    // В реальном приложении нужно получать из кэша или API
    const componentNames = {
      cabinet: 'Основной шкаф',
      ip_roof: 'Крыша IP54',
      door: 'Дверь стандартная',
      back_wall: 'Задняя стенка',
      side_walls: 'Боковые стенки',
      cable_flange: 'Кабельный фланец',
      lifting_lugs: 'Рым-болты',
      base: 'Основание'
    };
    
    return componentNames[category] || 'Неизвестный компонент';
  };

  const getComponentPrice = (category, componentId) => {
    // Базовые цены для демонстрации
    const prices = {
      cabinet: 15000,
      ip_roof: 8500,
      door: 12000,
      back_wall: 8500,
      side_walls: 9500,
      cable_flange: 3500,
      lifting_lugs: 2800,
      base: 6500
    };
    
    return prices[category] || 0;
  };

  const handleComplete = async () => {
    try {
      if (currentCabinet?.id) {
        // Финализируем конфигурацию на бэкенде
        await cabinetApi.finalizeConfiguration(currentCabinet.id, {
          status: 'completed',
          completed_at: new Date().toISOString()
        });

        // Сбрасываем состояние мастера
        resetWizard();
      }

      onComplete();
    } catch (error) {
      console.error('Ошибка завершения конфигурации:', error);
      alert('Ошибка при завершении конфигурации');
    }
  };

  const handleBack = () => {
    onBack();
  };

  if (loading) {
    return (
      <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px' }}>
        <Typography variant="h6" gutterBottom>
          Формирование сводки конфигурации...
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Проверка совместимости и расчет стоимости
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom align="center" color="primary">
        🎉 Конфигурация каркаса готова!
      </Typography>
      
      <Typography variant="body1" color="text.secondary" paragraph align="center">
        Проверьте выбранные компоненты и итоговую стоимость перед сохранением.
      </Typography>

      <Grid container spacing={3}>
        {/* Левая колонка - Сводка */}
        <Grid item xs={12} md={8}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <CheckCircleIcon sx={{ mr: 2, fontSize: 40, color: 'success.main' }} />
                <Box>
                  <Typography variant="h5">
                    Сводка конфигурации
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Каркас шкафа успешно сконфигурирован
                  </Typography>
                </Box>
              </Box>

              {configurationSummary ? (
                <>
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="h6" gutterBottom>
                      Основная информация
                    </Typography>
                    <Grid container spacing={2}>
                      <Grid item xs={12} md={6}>
                        <Typography variant="body2">
                          <strong>Тип шкафа:</strong> {configurationSummary.cabinet_type}
                        </Typography>
                      </Grid>
                      <Grid item xs={12} md={6}>
                        <Typography variant="body2">
                          <strong>Дата конфигурации:</strong> {configurationSummary.timestamp}
                        </Typography>
                      </Grid>
                    </Grid>
                  </Box>

                  <Divider sx={{ my: 3 }} />

                  <Typography variant="h6" gutterBottom>
                    Выбранные компоненты
                  </Typography>
                  
                  <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell><strong>Компонент</strong></TableCell>
                          <TableCell><strong>Название</strong></TableCell>
                          <TableCell align="right"><strong>Стоимость</strong></TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {configurationSummary.components && configurationSummary.components.map((component, index) => (
                          <TableRow key={index}>
                            <TableCell>
                              <Chip 
                                label={component.category.replace(/_/g, ' ')} 
                                size="small" 
                                variant="outlined"
                              />
                            </TableCell>
                            <TableCell>{component.name}</TableCell>
                            <TableCell align="right">
                              {component.price?.toLocaleString('ru-RU') || '0'} ₽
                            </TableCell>
                          </TableRow>
                        ))}
                        
                        {/* Итоговая строка */}
                        <TableRow sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                          <TableCell colSpan={2}>
                            <Typography variant="subtitle1" fontWeight="bold">
                              ИТОГО:
                            </Typography>
                          </TableCell>
                          <TableCell align="right">
                            <Typography variant="h6" color="primary">
                              {configurationSummary.total_price?.toLocaleString('ru-RU') || '0'} ₽
                            </Typography>
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </TableContainer>

                  {/* Сообщения о валидации */}
                  {validationErrors.length > 0 && (
                    <Alert 
                      severity="error" 
                      icon={<ErrorIcon />}
                      sx={{ mb: 2 }}
                    >
                      <Typography variant="subtitle2" gutterBottom>
                        Обнаружены ошибки валидации:
                      </Typography>
                      <List dense>
                        {validationErrors.map((error, index) => (
                          <ListItem key={index}>
                            <ListItemIcon>
                              <ErrorIcon color="error" fontSize="small" />
                            </ListItemIcon>
                            <ListItemText primary={error.message} />
                          </ListItem>
                        ))}
                      </List>
                    </Alert>
                  )}

                  {validationWarnings.length > 0 && (
                    <Alert 
                      severity="warning" 
                      icon={<WarningIcon />}
                      sx={{ mb: 2 }}
                    >
                      <Typography variant="subtitle2" gutterBottom>
                        Предупреждения:
                      </Typography>
                      <List dense>
                        {validationWarnings.map((warning, index) => (
                          <ListItem key={index}>
                            <ListItemIcon>
                              <WarningIcon color="warning" fontSize="small" />
                            </ListItemIcon>
                            <ListItemText primary={warning.message} />
                          </ListItem>
                        ))}
                      </List>
                    </Alert>
                  )}

                  {validationErrors.length === 0 && validationWarnings.length === 0 && (
                    <Alert 
                      severity="success" 
                      icon={<CheckIcon />}
                    >
                      <Typography variant="subtitle2">
                        Конфигурация проверена. Все компоненты совместимы.
                      </Typography>
                    </Alert>
                  )}
                </>
              ) : (
                <Alert severity="info">
                  Не удалось загрузить сводку конфигурации
                </Alert>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Правая колонка - Действия */}
        <Grid item xs={12} md={4}>
          <Card sx={{ position: 'sticky', top: 20 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Дальнейшие действия
              </Typography>

              <List sx={{ mb: 3 }}>
                <ListItem>
                  <ListItemIcon>
                    <CheckIcon color="success" />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Сохранить конфигурацию" 
                    secondary="Конфигурация будет сохранена в системе"
                  />
                </ListItem>
                
                <ListItem>
                  <ListItemIcon>
                    <CheckIcon color="success" />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Начать 2D-компоновку" 
                    secondary="Перейти к размещению электрооборудования"
                  />
                </ListItem>
                
                <ListItem>
                  <ListItemIcon>
                    <CheckIcon color="success" />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Сформировать документацию" 
                    secondary="Создать чертежи и спецификации"
                  />
                </ListItem>
              </List>

              <Divider sx={{ my: 2 }} />

              <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Статус конфигурации
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <CheckCircleIcon sx={{ mr: 1, color: 'success.main' }} />
                  <Typography variant="body2">
                    Каркас: <strong>Сконфигурирован</strong>
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <CheckCircleIcon sx={{ mr: 1, color: 'action.disabled' }} />
                  <Typography variant="body2" color="text.secondary">
                    2D-компоновка: <strong>Не начата</strong>
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <CheckCircleIcon sx={{ mr: 1, color: 'action.disabled' }} />
                  <Typography variant="body2" color="text.secondary">
                    Документация: <strong>Не сформирована</strong>
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Button
                  variant="outlined"
                  onClick={handleBack}
                  fullWidth
                >
                  Назад к основанию
                </Button>
                
                <Button
                  variant="contained"
                  onClick={handleComplete}
                  disabled={validationErrors.length > 0}
                  fullWidth
                  size="large"
                  startIcon={<CheckIcon />}
                >
                  {validationErrors.length > 0 ? 'Исправьте ошибки' : 'Завершить конфигурацию'}
                </Button>
              </Box>

              {validationErrors.length > 0 && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  Нельзя завершить конфигурацию с ошибками валидации
                </Alert>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default WizardStepFrameCompleted;