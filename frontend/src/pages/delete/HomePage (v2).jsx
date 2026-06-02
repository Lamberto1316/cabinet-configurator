// frontend/src/pages/HomePage.jsx
import React from 'react';
import { Container, Typography, Paper, Box, Button, Grid, Card, CardContent } from '@mui/material';
import { Link } from 'react-router-dom';
import BuildIcon from '@mui/icons-material/Build';
import SettingsIcon from '@mui/icons-material/Settings';
import HistoryIcon from '@mui/icons-material/History';
import DashboardIcon from '@mui/icons-material/Dashboard';

const HomePage = () => {
  return (
    <Container maxWidth="lg">
      <Box sx={{ my: 4, textAlign: 'center' }}>
        <Typography variant="h3" component="h1" gutterBottom>
          Конфигуратор шкафов управления
        </Typography>
        <Typography variant="h6" color="text.secondary" paragraph>
          Проектирование и валидация электрических шкафов
        </Typography>
      </Box>

      <Grid container spacing={3} sx={{ mt: 4 }}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <BuildIcon sx={{ fontSize: 40, mb: 2 }} />
              <Typography variant="h5" gutterBottom>
                Конструктор
              </Typography>
              <Typography color="text.secondary">
                Создание и настройка конфигураций шкафов
              </Typography>
              <Button 
                component={Link} 
                to="/configurator" 
                variant="contained" 
                sx={{ mt: 2 }}
              >
                Открыть
              </Button>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <SettingsIcon sx={{ fontSize: 40, mb: 2 }} />
              <Typography variant="h5" gutterBottom>
                Правила
              </Typography>
              <Typography color="text.secondary">
                Управление правилами валидации
              </Typography>
              <Button 
                component={Link} 
                to="/rules" 
                variant="contained" 
                sx={{ mt: 2 }}
              >
                Открыть
              </Button>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <HistoryIcon sx={{ fontSize: 40, mb: 2 }} />
              <Typography variant="h5" gutterBottom>
                История
              </Typography>
              <Typography color="text.secondary">
                Просмотр истории валидаций
              </Typography>
              <Button 
                component={Link} 
                to="/history" 
                variant="contained" 
                sx={{ mt: 2 }}
              >
                Открыть
              </Button>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <DashboardIcon sx={{ fontSize: 40, mb: 2 }} />
              <Typography variant="h5" gutterBottom>
                Компоненты
              </Typography>
              <Typography color="text.secondary">
                Каталог компонентов шкафа
              </Typography>
              <Button 
                component={Link} 
                to="/components" 
                variant="contained" 
                sx={{ mt: 2 }}
              >
                Открыть
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
};

export default HomePage;