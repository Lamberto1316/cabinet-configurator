// frontend/src/pages/AssemblyDetailPage.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Box, Paper, Typography, Button, Grid, Card, CardContent,
  IconButton, Divider, Chip, Alert, CircularProgress 
} from '@mui/material';
import { 
  ArrowBack, Edit, Delete, Download, Share, 
  Build, Schedule, CheckCircle, Error 
} from '@mui/icons-material';
import cabinetApi from '../api/cabinetApi';

const AssemblyDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [assembly, setAssembly] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadAssembly = async () => {
      try {
        setLoading(true);
        const response = await cabinetApi.getAssemblyById(id);
        setAssembly(response.data);
      } catch (err) {
        setError(`Ошибка загрузки сборки: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };
    
    if (id) loadAssembly();
  }, [id]);

  // Кнопка открытия в рабочей области
  const handleOpenInWorkspace = () => {
    navigate(`/workspace/${id}`);
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !assembly) {
    return (
      <Box sx={{ p: 4 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error || 'Сборка не найдена'}
        </Alert>
        <Button 
          startIcon={<ArrowBack />}
          onClick={() => navigate('/assemblies')}
        >
          Назад к списку
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Шапка */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <IconButton onClick={() => navigate('/assemblies')}>
            <ArrowBack />
          </IconButton>
          <Typography variant="h4">
            {assembly.name}
          </Typography>
          <Chip 
            label={assembly.status || 'черновик'} 
            color={assembly.status === 'completed' ? 'success' : 'default'}
            size="small"
          />
        </Box>
        
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button 
            variant="contained" 
            startIcon={<Build />}
            onClick={handleOpenInWorkspace}
          >
            Открыть в конструкторе
          </Button>
          <Button variant="outlined" startIcon={<Edit />}>
            Редактировать
          </Button>
          <Button variant="outlined" color="error" startIcon={<Delete />}>
            Удалить
          </Button>
        </Box>
      </Box>

      <Grid container spacing={3}>
        
        {/* Левая колонка: Информация */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Информация о сборке
            </Typography>
            
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Описание
                </Typography>
                <Typography>
                  {assembly.description || 'Без описания'}
                </Typography>
              </Box>
              
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Дата создания
                </Typography>
                <Typography>
                  {new Date(assembly.created_at).toLocaleDateString()}
                </Typography>
              </Box>
              
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Последнее изменение
                </Typography>
                <Typography>
                  {new Date(assembly.updated_at).toLocaleDateString()}
                </Typography>
              </Box>
              
              {assembly.tags && (
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Теги
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 0.5 }}>
                    {assembly.tags.map((tag, index) => (
                      <Chip key={index} label={tag} size="small" />
                    ))}
                  </Box>
                </Box>
              )}
            </Box>
            
            <Divider sx={{ my: 3 }} />
            
            {/* Действия */}
            <Typography variant="subtitle2" gutterBottom>
              Действия
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Button startIcon={<Download />} variant="outlined" fullWidth>
                Экспорт в PDF
              </Button>
              <Button startIcon={<Download />} variant="outlined" fullWidth>
                Экспорт в DXF
              </Button>
              <Button startIcon={<Share />} variant="outlined" fullWidth>
                Поделиться
              </Button>
            </Box>
          </Paper>
          
          {/* Валидация */}
          <Paper sx={{ p: 3, mt: 3 }}>
            <Typography variant="h6" gutterBottom>
              Проверка сборки
            </Typography>
            <Button 
              variant="contained" 
              fullWidth
              startIcon={<CheckCircle />}
              sx={{ mt: 1 }}
            >
              Запустить проверку
            </Button>
          </Paper>
        </Grid>
        
        {/* Правая колонка: Контент */}
        <Grid item xs={12} md={8}>
          {/* Если есть старая версия UnifiedAssemblyViewer, можно её тут показать */}
          <Paper sx={{ p: 3, height: 600, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <Typography variant="h6" color="text.secondary" gutterBottom>
              Предпросмотр сборки
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Для редактирования нажмите "Открыть в конструкторе"
            </Typography>
            
            <Button 
              variant="contained" 
              size="large"
              startIcon={<Build />}
              onClick={handleOpenInWorkspace}
            >
              Открыть в конструкторе
            </Button>
          </Paper>
          
          {/* Шкафы в сборке */}
          {assembly.cabinet_configurations && (
            <Paper sx={{ p: 3, mt: 3 }}>
              <Typography variant="h6" gutterBottom>
                Шкафы в сборке ({assembly.cabinet_configurations.length})
              </Typography>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                {assembly.cabinet_configurations.map((cabinet, index) => (
                  <Grid item xs={12} md={6} key={cabinet.id}>
                    <Card variant="outlined">
                      <CardContent>
                        <Typography variant="subtitle1">
                          {cabinet.name || `Шкаф ${index + 1}`}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Тип: {cabinet.type || 'Не указан'}
                        </Typography>
                        <Typography variant="caption" display="block">
                          Компонентов: {cabinet.components_count || 0}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Paper>
          )}
        </Grid>
      </Grid>
    </Box>
  );
};

export default AssemblyDetailPage;