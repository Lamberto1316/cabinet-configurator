// frontend/src/components/CabinetWorkspace/CabinetWorkspace.jsx - БАЗОВАЯ ВЕРСИЯ
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Box, Paper, Typography, Button, CircularProgress, Alert,
  IconButton, Tooltip, Chip
} from '@mui/material';
import { ArrowBack, Build, Add, Settings } from '@mui/icons-material';
import cabinetApi from '../../api/cabinetApi';

const CabinetWorkspace = () => {
  const { assemblyId } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [assembly, setAssembly] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadAssembly = async () => {
      try {
        setLoading(true);
        const response = await cabinetApi.getAssemblyById(assemblyId);
        setAssembly(response.data);
      } catch (err) {
        setError(`Ошибка загрузки сборки: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };
    
    if (assemblyId) loadAssembly();
  }, [assemblyId]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Шапка */}
      <Paper sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2, borderRadius: 0 }}>
        <Tooltip title="Назад к сборкам">
          <IconButton onClick={() => navigate(`/assemblies/${assemblyId}`)}>
            <ArrowBack />
          </IconButton>
        </Tooltip>
        
        <Box sx={{ flex: 1 }}>
          <Typography variant="h6">
            {assembly?.name || 'Рабочая область'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Режим конструктора
          </Typography>
        </Box>
        
        <Chip label="Черновик" color="warning" size="small" />
        
        <Button variant="contained" startIcon={<Settings />}>
          Сохранить
        </Button>
      </Paper>

      {/* Основное содержимое */}
      <Box sx={{ flex: 1, display: 'flex', p: 2, gap: 2, overflow: 'hidden' }}>
        
        {/* Левая панель - заглушка */}
        <Paper sx={{ width: 300, p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Typography variant="h6">🏗️ Компоненты</Typography>
          <Typography variant="body2" color="text.secondary">
            Панель компонентов будет здесь
          </Typography>
          <Button variant="outlined" startIcon={<Add />}>
            Добавить шкаф
          </Button>
        </Paper>
        
        {/* Центральная область - заглушка */}
        <Paper sx={{ flex: 1, p: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <Build sx={{ fontSize: 60, color: '#e0e0e0', mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            Рабочая область
          </Typography>
          <Typography variant="body2" color="text.secondary" align="center" sx={{ mb: 3, maxWidth: 400 }}>
            Здесь будет SVG шкафа и система перетаскивания компонентов.<br />
            Компоненты будут загружаться из палитры слева.
          </Typography>
          
          {assembly?.cabinet_configurations?.[0] && (
            <Box sx={{ mt: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: 2 }}>
              <Typography variant="subtitle2">
                Выбранный шкаф: {assembly.cabinet_configurations[0].name}
              </Typography>
            </Box>
          )}
        </Paper>
        
        {/* Правая панель - заглушка */}
        <Paper sx={{ width: 300, p: 2 }}>
          <Typography variant="h6">Свойства</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            Панель свойств будет здесь
          </Typography>
        </Paper>
      </Box>

      {/* Подвал */}
      <Paper sx={{ p: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderRadius: 0 }}>
        <Typography variant="caption" color="text.secondary">
          Сборка ID: {assemblyId}
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button size="small">Помощь</Button>
          <Button size="small" color="primary">
            Сохранить и выйти
          </Button>
        </Box>
      </Paper>

      {error && (
        <Alert severity="error" sx={{ position: 'absolute', bottom: 16, right: 16 }}>
          {error}
        </Alert>
      )}
    </Box>
  );
};

export default CabinetWorkspace;