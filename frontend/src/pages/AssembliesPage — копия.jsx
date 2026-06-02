import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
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
  Box
} from '@mui/material';
import { Add, Edit, Delete } from '@mui/icons-material';
import cabinetApi from '../api/cabinetApi';

const AssembliesPage = () => {
  const [assemblies, setAssemblies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAssemblies();
  }, []);

  const loadAssemblies = async () => {
    try {
      setLoading(true);
      const response = await cabinetApi.getAssemblies();
      setAssemblies(response.data || []);
    } catch (error) {
      console.error('Ошибка загрузки сборок:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAssembly = async (assemblyId) => {
    if (window.confirm('Удалить эту сборку?')) {
      try {
        await cabinetApi.deleteAssembly(assemblyId);
        loadAssemblies(); // Перезагружаем список
      } catch (error) {
        console.error('Ошибка удаления сборки:', error);
        alert('Не удалось удалить сборку');
      }
    }
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      {/* Заголовок и кнопка создания */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography variant="h4">
          Электрические сборки
        </Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          component={Link}
          to="/assembly/new"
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
                
                <Box sx={{ mt: 2 }}>
                  <Chip 
                    label={`Панелей: ${assembly.cabinet_count || 0}`} 
                    size="small" 
                    sx={{ mr: 1 }}
                  />
                  <Chip 
                    label={`Компонентов: ${assembly.component_count || 0}`} 
                    size="small" 
                  />
                </Box>
                
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 2 }}>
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

      {/* Сообщение, если нет сборок */}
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
            component={Link}
            to="/assembly/new"
          >
            Создать первую сборку
          </Button>
        </Paper>
      )}
    </Container>
  );
};

export default AssembliesPage;