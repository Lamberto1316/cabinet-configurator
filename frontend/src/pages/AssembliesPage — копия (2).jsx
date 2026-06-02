import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Button,
  Paper,
  Grid,
  Card,
  CardContent,
  CardActions,
  Chip,
  IconButton,
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField
} from '@mui/material';
import { Add, Edit, Delete } from '@mui/icons-material';
import cabinetApi from '../api/cabinetApi';

const AssembliesPage = () => {
  const [assemblies, setAssemblies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newAssemblyName, setNewAssemblyName] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    loadAssemblies();
  }, []);

  const loadAssemblies = async () => {
    try {
      setLoading(true);
      const response = await cabinetApi.getAssemblies();
      const assembliesData = response.data || response || [];
      setAssemblies(Array.isArray(assembliesData) ? assembliesData : []);
    } catch (error) {
      console.error('Ошибка загрузки сборок:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAssembly = async () => {
    if (!newAssemblyName.trim()) {
      alert('Введите название сборки');
      return;
    }

    try {
      const newAssembly = {
        name: newAssemblyName,
        description: 'Новая электрическая сборка'
      };
      
      const response = await cabinetApi.createAssembly(newAssembly);
      const newAssemblyId = response.data?.id || response.id;
      
      // Закрываем диалог и очищаем поле
      setCreateDialogOpen(false);
      setNewAssemblyName('');
      
      // Перенаправляем на новую сборку
      navigate(`/assembly/${newAssemblyId}`);
      
    } catch (error) {
      console.error('Ошибка создания сборки:', error);
      alert('Не удалось создать сборку');
    }
  };

  const handleDeleteAssembly = async (assemblyId) => {
    if (window.confirm('Удалить эту сборку?')) {
      try {
        await cabinetApi.deleteAssembly(assemblyId);
        loadAssemblies();
      } catch (error) {
        console.error('Ошибка удаления сборки:', error);
        alert('Не удалось удалить сборку');
      }
    }
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      {/* Заголовок и кнопка */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography variant="h4">
          Электрические сборки
        </Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setCreateDialogOpen(true)}
        >
          Новая сборка
        </Button>
      </Box>

      {/* Список сборок */}
      <Grid container spacing={3}>
        {assemblies.map((assembly) => (
          <Grid item xs={12} md={6} lg={4} key={assembly.id}>
            <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
              <CardContent sx={{ flexGrow: 1 }}>
                <Typography variant="h6" gutterBottom>
                  {assembly.name || 'Без названия'}
                </Typography>
                <Typography variant="body2" color="text.secondary" paragraph>
                  {assembly.description || 'Описание отсутствует'}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  ID: {assembly.id}
                </Typography>
                <Typography variant="caption" display="block">
                  Создано: {new Date(assembly.created_at).toLocaleDateString()}
                </Typography>
              </CardContent>
              <CardActions>
                <Button
                  size="small"
                  component={Link}
                  to={`/assembly/${assembly.id}`}
                  startIcon={<Edit />}
                >
                  Открыть
                </Button>
                <IconButton
                  size="small"
                  onClick={() => handleDeleteAssembly(assembly.id)}
                  sx={{ ml: 'auto' }}
                >
                  <Delete />
                </IconButton>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Сообщение если нет сборок */}
      {!loading && assemblies.length === 0 && (
        <Paper sx={{ p: 4, textAlign: 'center', mt: 4 }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            Нет созданных сборок
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            Создайте новую сборку, чтобы начать работу
          </Typography>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setCreateDialogOpen(true)}
          >
            Создать первую сборку
          </Button>
        </Paper>
      )}

      {/* Диалог создания новой сборки */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)}>
        <DialogTitle>Создание новой сборки</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Название сборки"
            type="text"
            fullWidth
            variant="outlined"
            value={newAssemblyName}
            onChange={(e) => setNewAssemblyName(e.target.value)}
            placeholder="Например: Электрощит дома №1"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)}>Отмена</Button>
          <Button onClick={handleCreateAssembly} variant="contained">
            Создать
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default AssembliesPage;