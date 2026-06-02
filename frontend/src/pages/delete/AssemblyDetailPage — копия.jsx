// frontend/src/pages/AssemblyDetailPage.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  Paper,
  Grid,
  Button,
  IconButton,
  Chip,
  Alert,
  Divider,
  List,
  ListItem,
  ListItemText,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import {
  ArrowBack,
  Add,
  Delete,
  CheckCircle,
  Error as ErrorIcon,
  Cabin as CabinetIcon,
  Info,
  Warning
} from '@mui/icons-material';
import cabinetApi from '../api/cabinetApi';
import AddCabinetModal from '../components/AddCabinetModal';
import DualView2DVisualizer from '../components/DualView2DVisualizer/DualView2DVisualizer';
import UnifiedAssemblyViewer from '../components/DualView2DVisualizer/UnifiedAssemblyViewer';

const AssemblyDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [assembly, setAssembly] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [validationResult, setValidationResult] = useState(null);
  const [openAddModal, setOpenAddModal] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, cabinetId: null });

  // Загружаем данные сборки
  const fetchAssembly = async () => {
    try {
      setLoading(true);
      const response = await cabinetApi.getAssemblyById(id);
      setAssembly(response.data);
      setError(null);
    } catch (err) {
      setError('Ошибка загрузки сборки: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  // Проверяем валидность сборки
  const validateAssembly = async () => {
    try {
      const response = await cabinetApi.validateAssembly(id);
      setValidationResult(response.data);
    } catch (err) {
      console.error('Ошибка валидации:', err);
      setValidationResult({
        validation: {
          is_valid: assembly?.cabinet_configurations?.length > 0,
          errors: assembly?.cabinet_configurations?.length === 0 ? 
            [{ message: 'В сборке нет шкафов' }] : []
        }
      });
    }
  };

  // Удаляем шкаф из сборки
  const handleRemoveCabinet = async (cabinetId) => {
    try {
      await cabinetApi.removeCabinetFromAssembly(id, cabinetId);
      fetchAssembly(); // Обновляем данные
      validateAssembly(); // Перепроверяем валидность
    } catch (err) {
      setError('Ошибка удаления шкафа: ' + (err.response?.data?.detail || err.message));
    }
    setDeleteDialog({ open: false, cabinetId: null });
  };

  // Обработка успешного добавления шкафа
  const handleCabinetAdded = () => {
    fetchAssembly();
    validateAssembly();
    setOpenAddModal(false);
  };

  useEffect(() => {
    if (id) {
      fetchAssembly();
      validateAssembly();
    }
  }, [id]);

  const shellTypeLabels = {
    scho70: 'ЩО70',
    vru1: 'ВРУ-1',
    amper_s: 'Ампер-С',
    amper_k: 'Ампер-К',
    amper_mmc: 'Ампер-ММС'
  };

  const getShellTypeColor = (type) => {
    const colors = {
      scho70: 'primary',
      vru1: 'success',
      amper_s: 'warning',
      amper_k: 'error',
      amper_mmc: 'info'
    };
    return colors[type] || 'default';
  };

  if (loading) {
    return (
      <Container sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Container>
    );
  }

  if (error) {
    return (
      <Container sx={{ mt: 4 }}>
        <Alert severity="error">{error}</Alert>
        <Button startIcon={<ArrowBack />} onClick={() => navigate('/assemblies')} sx={{ mt: 2 }}>
          Вернуться к списку
        </Button>
      </Container>
    );
  }

  if (!assembly) {
    return (
      <Container sx={{ mt: 4 }}>
        <Alert severity="warning">Сборка не найдена</Alert>
        <Button startIcon={<ArrowBack />} onClick={() => navigate('/assemblies')} sx={{ mt: 2 }}>
          Вернуться к списку
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 3, mb: 5 }}>
      {/* Хлебные крошки и заголовок */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, gap: 2 }}>
        <IconButton onClick={() => navigate('/assemblies')}>
          <ArrowBack />
        </IconButton>
        <Box>
          <Typography variant="h4" component="h1">
            {assembly.name}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            {assembly.description || 'Без описания'}
          </Typography>
        </Box>
        <Box sx={{ flexGrow: 1 }} />
        <Chip
          label={shellTypeLabels[assembly.shell_type] || assembly.shell_type}
          color={getShellTypeColor(assembly.shell_type)}
          size="medium"
        />
      </Box>

      <Grid container spacing={3}>
        {/* Левая колонка: Информация */}
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
              <Info sx={{ mr: 1 }} />
              Информация о сборке
            </Typography>
            
            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="textSecondary">
                  Тип оболочки
                </Typography>
                <Typography variant="body1">
                  {shellTypeLabels[assembly.shell_type] || assembly.shell_type}
                </Typography>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="textSecondary">
                  Размер плана
                </Typography>
                <Typography variant="body1">
                  {assembly.layout_width} × {assembly.layout_height} мм
                </Typography>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="textSecondary">
                  Количество шкафов
                </Typography>
                <Typography variant="body1">
                  {assembly.cabinet_configurations?.length || 0}
                </Typography>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="textSecondary">
                  Общая стоимость
                </Typography>
                <Typography variant="body1" fontWeight="bold">
                  {assembly.total_price?.toLocaleString('ru-RU') || 0} ₽
                </Typography>
              </Grid>
            </Grid>

            {/* Блок валидации */}
            <Box sx={{ mt: 3 }}>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
                {validationResult?.validation?.is_valid ? (
                  <CheckCircle color="success" sx={{ mr: 1 }} />
                ) : (
                  <Warning color="warning" sx={{ mr: 1 }} />
                )}
                Проверка правил
              </Typography>
              
              {validationResult && (
                <Alert 
                  severity={validationResult.validation?.is_valid ? "success" : "warning"}
                  sx={{ mb: 2 }}
                >
                  <Typography variant="body2">
                    {validationResult.validation?.is_valid 
                      ? `✅ Сборка валидна. Все шкафы имеют тип оболочки "${shellTypeLabels[assembly.shell_type] || assembly.shell_type}"`
                      : `⚠️ Обнаружены проблемы: ${validationResult.validation?.errors?.[0]?.message || 'Неизвестная ошибка'}`
                    }
                  </Typography>
                </Alert>
              )}
              
              <Button 
                variant="outlined" 
                onClick={validateAssembly}
                startIcon={<CheckCircle />}
                size="small"
              >
                Проверить заново
              </Button>
            </Box>
          </Paper>

          {/* 🆕 DUAL VIEW - ДВЕ ОБЛАСТИ ВСЕГДА ВИДНЫ */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
              🎯 Двойная компоновка шкафов
            </Typography>
            
            <Box sx={{ mb: 2 }}>
              <Alert severity="info" sx={{ mb: 2 }}>
                <Typography variant="body2">
                  <strong>Верхняя область:</strong> Внутренняя компоновка (без дверей) • 
                  <strong> Нижняя область:</strong> Дверная компоновка
                </Typography>
              </Alert>
              
              <Typography variant="body2" color="text.secondary">
                Используйте панель компонентов для перетаскивания оборудования. 
                Компоненты можно размещать как внутри шкафа, так и на дверях.
              </Typography>
            </Box>
            
            <UnifiedAssemblyViewer assemblyId={id} />
          </Paper>

          {/* Список шкафов в сборке */}
          <Paper sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center' }}>
                <CabinetIcon sx={{ mr: 1 }} />
                Шкафы в сборке ({assembly.cabinet_configurations?.length || 0})
              </Typography>
              
              <Button
                variant="contained"
                startIcon={<Add />}
                onClick={() => setOpenAddModal(true)}
              >
                Добавить шкаф
              </Button>
            </Box>

            {assembly.cabinet_configurations && assembly.cabinet_configurations.length > 0 ? (
              <List>
                {assembly.cabinet_configurations.map((cabinet, index) => (
                  <React.Fragment key={cabinet.id}>
                    <ListItem
                      sx={{
                        bgcolor: 'background.default',
                        borderRadius: 1,
                        mb: 1,
                        '&:hover': { bgcolor: 'action.hover' }
                      }}
                      secondaryAction={
                        <IconButton
                          edge="end"
                          color="error"
                          onClick={() => setDeleteDialog({ open: true, cabinetId: cabinet.id })}
                          title="Удалить шкаф из сборки"
                        >
                          <Delete />
                        </IconButton>
                      }
                    >
                      <Box sx={{ flex: 1 }}>
                        {/* Primary content */}
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                          <CabinetIcon fontSize="small" color="action" />
                          <Typography variant="subtitle1">
                            {cabinet.name || `Шкаф ${index + 1}`}
                          </Typography>
                          <Chip
                            label={`${cabinet.total_price?.toLocaleString('ru-RU') || 0} ₽`}
                            size="small"
                            color="primary"
                            variant="outlined"
                          />
                          <Chip
                            label="Двойная компоновка"
                            size="small"
                            color="info"
                            variant="outlined"
                            sx={{ ml: 1 }}
                          />
                        </Box>
                        
                        {/* Secondary content - полностью кастомный */}
                        {cabinet.description && (
                          <Typography 
                            variant="body2" 
                            color="text.secondary"
                            sx={{ mb: 0.5 }}
                          >
                            {cabinet.description}
                          </Typography>
                        )}
                        
                        <Typography 
                          variant="caption" 
                          color="text.secondary"
                          sx={{ display: 'block' }}
                        >
                          ID: {cabinet.id.substring(0, 8)}...
                          {cabinet.position_in_assembly && ` | Позиция: X:${cabinet.position_in_assembly.x}, Y:${cabinet.position_in_assembly.y}`}
                        </Typography>
                      </Box>
                    </ListItem>
                    {index < assembly.cabinet_configurations.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </List>
            ) : (
              <Alert severity="info">
                В этой сборке пока нет шкафов. Добавьте первый шкаф, нажав кнопку "Добавить шкаф".
              </Alert>
            )}
          </Paper>
        </Grid>

        {/* Правая колонка: Правила и информация */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
              <ErrorIcon sx={{ mr: 1 }} />
              Бизнес-правила
            </Typography>
            
            <Alert severity="info" sx={{ mb: 2 }}>
              <Typography variant="body2" fontWeight="bold">
                Правило #ASSM001
              </Typography>
              <Typography variant="body2">
                Все шкафы в установке должны иметь одинаковый тип оболочки.
              </Typography>
            </Alert>
            
            <Alert severity="success" sx={{ mb: 2 }}>
              <Typography variant="body2" fontWeight="bold">
                Режим: Двойная компоновка
              </Typography>
              <Typography variant="body2">
                Одновременное редактирование внутренней и дверной компоновки.
              </Typography>
            </Alert>
            
            <List dense>
              <ListItem>
                <ListItemText
                  primary="Тип сборки"
                  secondary={shellTypeLabels[assembly.shell_type] || assembly.shell_type}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Области компоновки"
                  secondary="Внутренняя + Дверная"
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Система привязки"
                  secondary="DIN-рейка 35мм, шаг 18мм"
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Текущий статус"
                  secondary={
                    validationResult?.validation?.is_valid 
                      ? '✅ Правило соблюдается' 
                      : '⚠️ Нарушение правила'
                  }
                />
              </ListItem>
            </List>
          </Paper>

          {/* Подсказки для двойной компоновки */}
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              💡 Как использовать двойную компоновку
            </Typography>
            <List dense>
              <ListItem>
                <ListItemText
                  primary="1. Перетаскивание компонентов"
                  secondary="Из панели компонентов в любую область"
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="2. Привязка к DIN-рейкам"
                  secondary="Автоматическое прилипание к ближайшей рейке"
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="3. Копирование между областями"
                  secondary="Кнопка 'Копировать' в панели инструментов"
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="4. Уплотнение компонентов"
                  secondary="Автоматическое выравнивание на рейках"
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="5. Работа с дверями"
                  secondary="Секционные двери с индивидуальной высотой"
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="6. Экспорт спецификации"
                  secondary="Формирование Excel с компонентами"
                />
              </ListItem>
            </List>
          </Paper>
          
          {/* Статистика */}
          <Paper sx={{ p: 3, mt: 3 }}>
            <Typography variant="h6" gutterBottom>
              📊 Системные параметры
            </Typography>
            <List dense>
              <ListItem>
                <ListItemText
                  primary="DIN-рейка стандарт"
                  secondary="35мм шириной"
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Модульный шаг"
                  secondary="18мм (стандартный модуль)"
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Привязка"
                  secondary="Автоматическая с допуском 5px"
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Минимальный отступ"
                  secondary="5мм между компонентами"
                />
              </ListItem>
            </List>
          </Paper>
        </Grid>
      </Grid>

      {/* Модальное окно добавления шкафа */}
      <AddCabinetModal
        open={openAddModal}
        onClose={() => setOpenAddModal(false)}
        onSuccess={handleCabinetAdded}
        assemblyId={id}
        assemblyShellType={assembly.shell_type}
        existingCabinets={assembly.cabinet_configurations || []}
      />

      {/* Диалог подтверждения удаления */}
      <Dialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, cabinetId: null })}
      >
        <DialogTitle>Удалить шкаф из сборки?</DialogTitle>
        <DialogContent>
          <Box>
            Шкаф будет удалён из этой сборки, но останется в системе.
            <Typography 
              variant="body2" 
              color="text.secondary" 
              sx={{ mt: 1 }}
            >
              Примечание: Все компоненты компоновки этого шкафа также будут удалены из Dual View.
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog({ open: false, cabinetId: null })}>
            Отмена
          </Button>
          <Button
            onClick={() => handleRemoveCabinet(deleteDialog.cabinetId)}
            color="error"
            variant="contained"
          >
            Удалить
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default AssemblyDetailPage;