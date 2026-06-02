import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Alert,
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem
} from '@mui/material';
import { Add, Delete, Visibility, CheckCircle } from '@mui/icons-material';
import cabinetApi from '../api/cabinetApi';

const AssembliesPage = () => {
  const [assemblies, setAssemblies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [newAssembly, setNewAssembly] = useState({
    name: '',
    description: '',
    shell_type: 'scho70',
    layout_width: 5000,
    layout_height: 3000
  });
  
  const navigate = useNavigate();

  // Получить все сборки
  const fetchAssemblies = async () => {
    try {
      setLoading(true);
      const response = await cabinetApi.getAssemblies();
      // Проверяем разные форматы ответа
      const assembliesData = response.data || response || [];
      setAssemblies(Array.isArray(assembliesData) ? assembliesData : []);
      setError(null);
    } catch (err) {
      console.error('Ошибка загрузки сборок:', err);
      setError('Ошибка загрузки сборок: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssemblies();
  }, []);

  // Создать новую сборку
  const handleCreateAssembly = async () => {
    try {
      // Валидация
      if (!newAssembly.name.trim()) {
        alert('Введите название сборки');
        return;
      }

      console.log('🔄 Создание сборки:', newAssembly);
      
      // Отправляем запрос на создание
      const response = await cabinetApi.createAssembly(newAssembly);
      console.log('✅ Ответ создания:', response);
      
      // Получаем ID новой сборки
      const newAssemblyId = response.data?.id || response.id;
      
      if (!newAssemblyId) {
        throw new Error('Не получен ID новой сборки');
      }
      
      // Закрываем диалог и очищаем форму
      setOpenDialog(false);
      setNewAssembly({
        name: '',
        description: '',
        shell_type: 'scho70',
        layout_width: 5000,
        layout_height: 3000
      });
      
      // Переходим на страницу новой сборки
      console.log(`📌 Переход к сборке ${newAssemblyId}`);
      navigate(`/assembly/${newAssemblyId}`);
      
    } catch (err) {
      console.error('❌ Ошибка создания сборки:', err);
      alert('Ошибка создания сборки: ' + (err.response?.data?.detail || err.message));
    }
  };

  // Проверить сборку
  const handleValidateAssembly = async (assemblyId) => {
    try {
      const response = await cabinetApi.validateAssembly(assemblyId);
      if (response.data?.validation?.is_valid) {
        alert('✅ Сборка валидна! Все шкафы имеют одинаковый тип оболочки.');
      } else {
        const errors = response.data?.validation?.errors || [];
        alert(`❌ Ошибки валидации: ${errors.map(e => e.message).join(', ')}`);
      }
    } catch (err) {
      console.error('Ошибка проверки:', err);
      alert('Ошибка проверки: ' + (err.response?.data?.detail || err.message));
    }
  };

  // Удалить сборку
  const handleDeleteAssembly = async (assemblyId) => {
    if (window.confirm('Вы уверены, что хотите удалить эту сборку?')) {
      try {
        await cabinetApi.deleteAssembly(assemblyId);
        fetchAssemblies(); // Обновить список
      } catch (err) {
        console.error('Ошибка удаления сборки:', err);
        alert('Ошибка удаления сборки: ' + (err.response?.data?.detail || err.message));
      }
    }
  };

  // Открыть сборку
  const handleOpenAssembly = (assemblyId) => {
    navigate(`/assembly/${assemblyId}`);
  };

  const shellTypeLabels = {
    scho70: 'ЩО70',
    vru1: 'ВРУ-1',
    amper_s: 'Ампер-С',
    amper_k: 'Ампер-К',
    amper_mmc: 'Ампер-ММС'
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      {/* Заголовок и кнопка */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1">
          Сборки установок
        </Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setOpenDialog(true)}
        >
          Новая сборка
        </Button>
      </Box>

      {/* Сообщения об ошибках */}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Список сборок */}
      {loading ? (
        <Typography>Загрузка...</Typography>
      ) : assemblies.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="textSecondary" gutterBottom>
            Нет созданных сборок
          </Typography>
          <Typography variant="body2" color="textSecondary" paragraph>
            Создайте новую сборку, чтобы начать работу
          </Typography>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setOpenDialog(true)}
          >
            Создать первую сборку
          </Button>
        </Paper>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Название</TableCell>
                <TableCell>Тип оболочки</TableCell>
                <TableCell>Кол-во шкафов</TableCell>
                <TableCell>Размер плана</TableCell>
                <TableCell>Статус</TableCell>
                <TableCell>Действия</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {assemblies.map((assembly) => (
                <TableRow key={assembly.id} hover>
                  <TableCell>
                    <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>
                      {assembly.name || 'Без названия'}
                    </Typography>
                    {assembly.description && (
                      <Typography variant="body2" color="textSecondary">
                        {assembly.description}
                      </Typography>
                    )}
                    <Typography variant="caption" color="textSecondary" display="block">
                      ID: {assembly.id}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={shellTypeLabels[assembly.shell_type] || assembly.shell_type}
                      color="primary"
                      size="small"
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>
                    <Typography>{assembly.cabinet_count || 0} шт.</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {assembly.layout_width || 5000} × {assembly.layout_height || 3000} мм
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {assembly.cabinet_count > 0 ? (
                        <>
                          <IconButton
                            size="small"
                            onClick={() => handleValidateAssembly(assembly.id)}
                            title="Проверить сборку"
                            color="primary"
                          >
                            <CheckCircle />
                          </IconButton>
                          <Typography variant="body2" color="success.main">
            Готова к проверке
          </Typography>
        </>
      ) : (
        <Typography variant="body2" color="textSecondary">
          Пустая
        </Typography>
      )}
    </Box>
  </TableCell>
  <TableCell>
    <Box sx={{ display: 'flex', gap: 1 }}>
      <IconButton
        size="small"
        onClick={() => handleOpenAssembly(assembly.id)}
        title="Открыть сборку"
        color="primary"
      >
        <Visibility />
      </IconButton>
      <IconButton
        size="small"
        color="error"
        title="Удалить"
        onClick={() => handleDeleteAssembly(assembly.id)}
      >
        <Delete />
      </IconButton>
    </Box>
  </TableCell>
</TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Диалог создания сборки */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Создать новую сборку</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              label="Название сборки *"
              fullWidth
              value={newAssembly.name}
              onChange={(e) => setNewAssembly({ ...newAssembly, name: e.target.value })}
              required
              placeholder="Например: Электрощит офиса №1"
            />
            <TextField
              label="Описание"
              fullWidth
              multiline
              rows={2}
              value={newAssembly.description}
              onChange={(e) => setNewAssembly({ ...newAssembly, description: e.target.value })}
              placeholder="Краткое описание назначения сборки"
            />
            <FormControl fullWidth>
              <InputLabel>Тип оболочки *</InputLabel>
              <Select
                value={newAssembly.shell_type}
                label="Тип оболочки *"
                onChange={(e) => setNewAssembly({ ...newAssembly, shell_type: e.target.value })}
              >
                {Object.entries(shellTypeLabels).map(([value, label]) => (
                  <MenuItem key={value} value={value}>{label}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <Typography variant="caption" color="textSecondary">
              Все шкафы в этой сборке должны иметь одинаковый тип оболочки
            </Typography>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField
                label="Ширина плана (мм)"
                type="number"
                fullWidth
                value={newAssembly.layout_width}
                onChange={(e) => setNewAssembly({ ...newAssembly, layout_width: parseInt(e.target.value) || 5000 })}
                helperText="Ширина рабочей области"
              />
              <TextField
                label="Высота плана (мм)"
                type="number"
                fullWidth
                value={newAssembly.layout_height}
                onChange={(e) => setNewAssembly({ ...newAssembly, layout_height: parseInt(e.target.value) || 3000 })}
                helperText="Высота рабочей области"
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Отмена</Button>
          <Button
            onClick={handleCreateAssembly}
            variant="contained"
            disabled={!newAssembly.name.trim()}
          >
            Создать сборку
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default AssembliesPage;