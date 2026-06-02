// frontend/src/pages/ConfiguratorPage.jsx
import React, { useState, useEffect } from 'react';
import { 
  Box, Paper, Typography, Button, Grid, Card, CardContent, 
  CardActions, TextField, MenuItem, Alert, CircularProgress 
} from '@mui/material';
import { Add, Build, List, ArrowForward } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import cabinetApi from '../api/cabinetApi';

const ConfiguratorPage = () => {
  const navigate = useNavigate();
  const [assemblies, setAssemblies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newAssemblyName, setNewAssemblyName] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState('');

  // Загрузка существующих сборок
  useEffect(() => {
    const loadAssemblies = async () => {
      try {
        setLoading(true);
        const response = await cabinetApi.getAssemblies();
        setAssemblies(response.data || []);
      } catch (err) {
        setError(`Ошибка загрузки сборок: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };
    
    loadAssemblies();
  }, []);

  // Создание новой сборки
  const handleCreateAssembly = async () => {
    if (!newAssemblyName.trim()) {
      alert('Введите название сборки');
      return;
    }
    
    try {
      const response = await cabinetApi.createAssembly({
        name: newAssemblyName,
        description: `Сборка "${newAssemblyName}"`,
        template_type: selectedTemplate || 'standard'
      });
      
      // Переходим в рабочую область новой сборки
      navigate(`/workspace/${response.data.id}`);
      
    } catch (err) {
      alert(`Ошибка создания сборки: ${err.message}`);
    }
  };

  // Открытие существующей сборки
  const handleOpenAssembly = (assemblyId) => {
    navigate(`/workspace/${assemblyId}`);
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 4, maxWidth: 1200, margin: '0 auto' }}>
      {/* Заголовок */}
      <Box sx={{ mb: 4, textAlign: 'center' }}>
        <Typography variant="h3" gutterBottom sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
          <Build fontSize="large" /> Конфигуратор шкафов управления
        </Typography>
        <Typography variant="subtitle1" color="text.secondary">
          Создавайте и редактируйте сборки шкафов управления
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Две колонки: создание и список */}
      <Grid container spacing={4}>
        
        {/* Левая колонка: Создание новой сборки */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Add /> Создать новую сборку
            </Typography>
            
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 3 }}>
              <TextField
                label="Название сборки"
                value={newAssemblyName}
                onChange={(e) => setNewAssemblyName(e.target.value)}
                placeholder="Например: Шкаф управления насосной станцией"
                fullWidth
              />
              
              <TextField
                select
                label="Шаблон сборки"
                value={selectedTemplate}
                onChange={(e) => setSelectedTemplate(e.target.value)}
                fullWidth
              >
                <MenuItem value="standard">Стандартный шкаф</MenuItem>
                <MenuItem value="control_panel">Панель управления</MenuItem>
                <MenuItem value="distribution">Распределительный щит</MenuItem>
                <MenuItem value="custom">Пользовательский</MenuItem>
              </TextField>
              
              <Button 
                variant="contained" 
                size="large" 
                onClick={handleCreateAssembly}
                sx={{ mt: 2 }}
                startIcon={<Add />}
              >
                Создать сборку
              </Button>
            </Box>
          </Paper>
        </Grid>
        
        {/* Правая колонка: Существующие сборки */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <List /> Мои сборки
            </Typography>
            
            {assemblies.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography color="text.secondary">
                  У вас пока нет сборок
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  Создайте первую сборку
                </Typography>
              </Box>
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
                {assemblies.map((assembly) => (
                  <Card key={assembly.id} variant="outlined">
                    <CardContent>
                      <Typography variant="h6">
                        {assembly.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {assembly.description || 'Без описания'}
                      </Typography>
                      <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                        Создано: {new Date(assembly.created_at).toLocaleDateString()}
                      </Typography>
                    </CardContent>
                    <CardActions>
                      <Button 
                        size="small" 
                        onClick={() => handleOpenAssembly(assembly.id)}
                        startIcon={<ArrowForward />}
                      >
                        Открыть
                      </Button>
                      <Button size="small" color="secondary">
                        Удалить
                      </Button>
                    </CardActions>
                  </Card>
                ))}
              </Box>
            )}
            
            <Button 
              variant="outlined" 
              fullWidth 
              sx={{ mt: 3 }}
              onClick={() => navigate('/assemblies')}
            >
              Показать все сборки
            </Button>
          </Paper>
        </Grid>
      </Grid>
      
      {/* Быстрый старт */}
      <Paper sx={{ p: 3, mt: 4 }}>
        <Typography variant="h6" gutterBottom>
          🚀 Быстрый старт
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <Box sx={{ p: 2, bgcolor: '#e3f2fd', borderRadius: 2 }}>
              <Typography variant="subtitle2" gutterBottom>1. Выберите шкаф</Typography>
              <Typography variant="body2">Начните с выбора типа шкафа из каталога</Typography>
            </Box>
          </Grid>
          <Grid item xs={12} md={4}>
            <Box sx={{ p: 2, bgcolor: '#f3e5f5', borderRadius: 2 }}>
              <Typography variant="subtitle2" gutterBottom>2. Добавьте компоненты</Typography>
              <Typography variant="body2">Перетаскивайте компоненты из палитры в шкаф</Typography>
            </Box>
          </Grid>
          <Grid item xs={12} md={4}>
            <Box sx={{ p: 2, bgcolor: '#e8f5e9', borderRadius: 2 }}>
              <Typography variant="subtitle2" gutterBottom>3. Сохраните сборку</Typography>
              <Typography variant="body2">Сохраните готовую сборку и экспортируйте схему</Typography>
            </Box>
          </Grid>
        </Grid>
      </Paper>
    </Box>
  );
};

export default ConfiguratorPage;