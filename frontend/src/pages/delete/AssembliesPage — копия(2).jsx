import React, { useState, useEffect } from 'react';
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

  // Получить все сборки
  const fetchAssemblies = async () => {
    try {
      setLoading(true);
      // ИСПРАВЛЕНИЕ: используем getAssemblies вместо getAll
      const response = await cabinetApi.getAssemblies();
      setAssemblies(response.data);
      setError(null);
    } catch (err) {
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
      // ИСПРАВЛЕНИЕ: используем createAssembly вместо create
      await cabinetApi.createAssembly(newAssembly);
      setOpenDialog(false);
      setNewAssembly({
        name: '',
        description: '',
        shell_type: 'scho70',
        layout_width: 5000,
        layout_height: 3000
      });
      fetchAssemblies(); // Обновить список
    } catch (err) {
      setError('Ошибка создания сборки: ' + (err.response?.data?.detail || err.message));
    }
  };

  // Проверить сборку
  const handleValidateAssembly = async (assemblyId) => {
    try {
      // ИСПРАВЛЕНИЕ: используем validateAssembly вместо validate
      const response = await cabinetApi.validateAssembly(assemblyId);
      if (response.data.validation.is_valid) {
        alert('✅ Сборка валидна! Все шкафы имеют одинаковый тип оболочки.');
      } else {
        alert(`❌ Ошибки валидации: ${response.data.validation.errors.map(e => e.message).join(', ')}`);
      }
    } catch (err) {
      alert('Ошибка проверки: ' + (err.response?.data?.detail || err.message));
    }
  };

  // Дополнительно: Удалить сборку
  const handleDeleteAssembly = async (assemblyId) => {
    if (window.confirm('Вы уверены, что хотите удалить эту сборку?')) {
      try {
        // ИСПРАВЛЕНИЕ: используем deleteAssembly
        await cabinetApi.deleteAssembly(assemblyId);
        fetchAssemblies(); // Обновить список
      } catch (err) {
        setError('Ошибка удаления сборки: ' + (err.response?.data?.detail || err.message));
      }
    }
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

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Typography>Загрузка...</Typography>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Название</TableCell>
                <TableCell>Тип оболочки</TableCell>
                <TableCell>Кол-во шкафов</TableCell>
                <TableCell>Стоимость</TableCell>
                <TableCell>Статус</TableCell>
                <TableCell>Действия</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {assemblies.map((assembly) => (
                <TableRow key={assembly.id}>
                  <TableCell>
                    <Typography variant="subtitle1">{assembly.name}</Typography>
                    {assembly.description && (
                      <Typography variant="body2" color="textSecondary">
                        {assembly.description}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={shellTypeLabels[assembly.shell_type] || assembly.shell_type}
                      color="primary"
                      size="small"
                    />
                  </TableCell>
                  <TableCell>{assembly.cabinet_count || 0}</TableCell>
                  <TableCell>{assembly.total_price?.toLocaleString('ru-RU') || 0} ₽</TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <IconButton
                        size="small"
                        onClick={() => handleValidateAssembly(assembly.id)}
                        title="Проверить сборку"
                      >
                        <CheckCircle color="action" />
                      </IconButton>
                      <Typography variant="body2">
                        {assembly.cabinet_count > 0 ? 'Готова к проверке' : 'Пустая'}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <IconButton
                      size="small"
                      onClick={() => window.location.href = `/assemblies/${assembly.id}`}
                      title="Просмотреть"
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
              label="Название сборки"
              fullWidth
              value={newAssembly.name}
              onChange={(e) => setNewAssembly({ ...newAssembly, name: e.target.value })}
              required
            />
            <TextField
              label="Описание"
              fullWidth
              multiline
              rows={2}
              value={newAssembly.description}
              onChange={(e) => setNewAssembly({ ...newAssembly, description: e.target.value })}
            />
            <FormControl fullWidth>
              <InputLabel>Тип оболочки</InputLabel>
              <Select
                value={newAssembly.shell_type}
                label="Тип оболочки"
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
                onChange={(e) => setNewAssembly({ ...newAssembly, layout_width: e.target.value })}
              />
              <TextField
                label="Высота плана (мм)"
                type="number"
                fullWidth
                value={newAssembly.layout_height}
                onChange={(e) => setNewAssembly({ ...newAssembly, layout_height: e.target.value })}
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
            Создать
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default AssembliesPage;