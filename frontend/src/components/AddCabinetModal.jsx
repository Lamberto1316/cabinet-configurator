// frontend/src/components/AddCabinetModal.jsx
import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Alert,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  CircularProgress,
  Chip
} from '@mui/material';
import { CheckCircle, Error as ErrorIcon } from '@mui/icons-material';
import cabinetApi from '../api/cabinetApi';

const AddCabinetModal = ({ open, onClose, onSuccess, assemblyId, assemblyShellType, existingCabinets = [] }) => {
  const [availableCabinets, setAvailableCabinets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCabinet, setSelectedCabinet] = useState(null);
  const [error, setError] = useState(null);
  const [validationResult, setValidationResult] = useState(null);
  const [addingCabinet, setAddingCabinet] = useState(false);

  // Загрузка доступных шкафов
  const loadAvailableCabinets = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔄 Загрузка доступных шкафов для сборки...');
      
      const response = await cabinetApi.getConfigurations();
      
      // Фильтруем шкафы по типу оболочки сборки
      const filteredCabinets = response.data.filter(cabinet => 
        cabinet.shell_type === assemblyShellType
      );
      
      console.log(`✅ Загружено ${filteredCabinets.length} подходящих шкафов`);
      setAvailableCabinets(filteredCabinets);
      
    } catch (error) {
      console.error('❌ Ошибка загрузки списка шкафов:', error);
      setError('Не удалось загрузить список доступных шкафов: ' + (error.response?.data?.detail || error.message));
      setAvailableCabinets([]);
    } finally {
      setLoading(false);
    }
  };

  // Проверяем выбранный шкаф
  const validateCabinet = async (cabinetId) => {
    try {
      const response = await cabinetApi.validateAssembly(assemblyId);
      setValidationResult(response.data);
    } catch (err) {
      console.error('Ошибка валидации:', err);
      setValidationResult(null);
    }
  };

  // Обработчик выбора шкафа
  const handleSelectCabinet = (cabinet) => {
    setSelectedCabinet(cabinet);
    validateCabinet(cabinet.id);
  };

  // 🔧 ИСПРАВЛЕННАЯ ФУНКЦИЯ добавления шкафа
  const handleAddCabinet = async () => {
    if (!selectedCabinet) {
      setError('Выберите шкаф для добавления');
      return;
    }

    try {
      setAddingCabinet(true);
      setError(null);
      
      console.log('➕ Начинаем добавление шкафа в сборку...');
      console.log('📋 Данные для отправки:', {
        assemblyId,
        cabinetId: selectedCabinet.id,
        cabinetName: selectedCabinet.name
      });
      
      // 🔥 КЛЮЧЕВОЕ ИСПРАВЛЕНИЕ: 
      // Параметр 3 - ОБЪЕКТ position или undefined для авторасчета
      const result = await cabinetApi.addCabinetToAssembly(
        assemblyId, 
        selectedCabinet.id
        // Не передаём existingCabinets - функция в cabinetApi.js сама рассчитает позицию
        // ИЛИ можно передать явный объект:
        // { x: 0, y: 0, rotation: 0 }
      );
      
      console.log('✅ Шкаф успешно добавлен в сборку:', result);
      
      // Показываем успешное сообщение
      setError(null);
      
      // Закрываем модалку и обновляем родительский компонент
      onSuccess();
      
    } catch (error) {
      console.group('🔴 ДЕТАЛИ ОШИБКИ ДОБАВЛЕНИЯ ШКАФА');
      console.log('Статус:', error.response?.status);
      console.log('Данные ошибки:', error.response?.data);
      console.log('Полный ответ:', error.response);
      console.groupEnd();
      
      // Показываем понятное сообщение об ошибке
      if (error.response?.status === 422) {
        const errorData = error.response.data;
        console.log('📋 Структура ошибки 422:', errorData);
      
        if (errorData.detail) {
          if (Array.isArray(errorData.detail)) {
            // Pydantic ошибки валидации
            const messages = errorData.detail.map(err => {
              const field = err.loc?.join('.') || 'неизвестное поле';
              return `Поле ${field}: ${err.msg} (тип: ${err.type})`;
            }).join('; ');
            setError(`Ошибки валидации: ${messages}`);
          } else {
            setError(`Ошибка: ${JSON.stringify(errorData.detail)}`);
          }
        } else {
          setError(`Ошибка 422: ${JSON.stringify(errorData)}`);
        }
      } else if (error.response?.status === 400) {
        setError(`Ошибка запроса: ${JSON.stringify(error.response.data)}`);
      } else if (error.response?.status === 404) {
        setError('Сборка или шкаф не найдены');
      } else if (error.response?.status === 409) {
        setError('Шкаф уже добавлен в сборку или конфликт данных');
      } else {
        setError(`Ошибка сервера: ${error.response?.data?.detail || error.message}`);
      }
    } finally {
      setAddingCabinet(false);
    }
  };

  // Загружаем шкафы при открытии модалки
  useEffect(() => {
    if (open) {
      loadAvailableCabinets();
      setSelectedCabinet(null);
      setValidationResult(null);
      setError(null);
      setAddingCabinet(false);
    }
  }, [open, assemblyShellType]);

  const shellTypeLabels = {
    scho70: 'ЩО70',
    vru1: 'ВРУ-1',
    amper_s: 'Ампер-С',
    amper_k: 'Ампер-К',
    amper_mmc: 'Ампер-ММС'
  };

  // Функция для безопасного получения цены
  const getCabinetPrice = (cabinet) => {
    const price = cabinet.total_price || cabinet.price || 0;
    return typeof price === 'number' ? price : 0;
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        Добавить шкаф в сборку
        <Typography variant="caption" display="block" color="textSecondary">
          Тип сборки: {shellTypeLabels[assemblyShellType] || assemblyShellType}
        </Typography>
      </DialogTitle>
      
      <DialogContent>
        {error && (
          <Alert 
            severity={error.includes('успешно') ? "success" : "error"} 
            sx={{ mb: 2 }} 
            onClose={() => setError(null)}
          >
            {error}
          </Alert>
        )}
        
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
            <Typography sx={{ ml: 2 }}>Загрузка шкафов...</Typography>
          </Box>
        ) : availableCabinets.length === 0 ? (
          <Alert severity="warning">
            Нет доступных шкафов типа "{shellTypeLabels[assemblyShellType] || assemblyShellType}".
            Сначала создайте шкаф через мастер конфигурации.
          </Alert>
        ) : (
          <>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
              Выберите шкаф для добавления ({availableCabinets.length} доступно):
            </Typography>
            
            <List sx={{ maxHeight: 400, overflow: 'auto', bgcolor: 'background.paper' }}>
              {availableCabinets.map((cabinet) => (
                <ListItem key={cabinet.id} disablePadding>
                  <ListItemButton
                    selected={selectedCabinet?.id === cabinet.id}
                    onClick={() => handleSelectCabinet(cabinet)}
                    disabled={addingCabinet}
                  >
                    <ListItemText
                      primary={
                        <Typography variant="subtitle1" fontWeight="medium">
                          {cabinet.name || `Шкаф ${cabinet.id?.substring(0, 8)}`}
                        </Typography>
                      }
                      secondary={
                        <>
                          <Typography variant="body2" component="span" color="text.secondary">
                            {cabinet.description || 'Без описания'}
                          </Typography>
                          <br />
                          <Chip
                            label={`Стоимость: ${getCabinetPrice(cabinet).toLocaleString('ru-RU')} ₽`}
                            size="small"
                            variant="outlined"
                            sx={{ mt: 0.5, mr: 1 }}
                          />
                          {cabinet.shell_type && (
                            <Chip
                              label={shellTypeLabels[cabinet.shell_type] || cabinet.shell_type}
                              size="small"
                              color="primary"
                              variant="outlined"
                              sx={{ mt: 0.5 }}
                            />
                          )}
                        </>
                      }
                    />
                    
                    {selectedCabinet?.id === cabinet.id && (
                      <CheckCircle color="primary" sx={{ ml: 2 }} />
                    )}
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
            
            {/* Результат валидации */}
            {selectedCabinet && validationResult && (
              <Box sx={{ mt: 3, p: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
                <Typography variant="subtitle2" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
                  {validationResult.validation?.is_valid ? (
                    <>
                      <CheckCircle color="success" sx={{ mr: 1 }} />
                      Шкаф совместим со сборкой
                    </>
                  ) : (
                    <>
                      <ErrorIcon color="error" sx={{ mr: 1 }} />
                      Проблемы с совместимостью
                    </>
                  )}
                </Typography>
                
                {validationResult.validation?.errors?.map((err, index) => (
                  <Typography key={index} variant="body2" color="error">
                    • {err.message}
                  </Typography>
                ))}
              </Box>
            )}
            
            {/* Информация о выбранном шкафе */}
            {selectedCabinet && !addingCabinet && (
              <Box sx={{ mt: 2, p: 2, border: '1px dashed', borderColor: 'primary.main', borderRadius: 1 }}>
                <Typography variant="subtitle2" color="primary">
                  Выбран шкаф: <strong>{selectedCabinet.name}</strong>
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  ID: {selectedCabinet.id}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Будет добавлен в сборку с автоматически рассчитанной позицией.
                </Typography>
              </Box>
            )}
          </>
        )}
      </DialogContent>
      
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose} disabled={addingCabinet}>
          Отмена
        </Button>
        <Button
          onClick={handleAddCabinet}
          variant="contained"
          disabled={!selectedCabinet || addingCabinet || loading}
          startIcon={addingCabinet ? <CircularProgress size={20} color="inherit" /> : null}
        >
          {addingCabinet ? 'Добавление...' : 'Добавить шкаф'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AddCabinetModal;