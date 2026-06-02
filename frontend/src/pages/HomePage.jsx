// frontend/src/pages/HomePage.jsx
import React from 'react';
import { 
  Container, 
  Typography, 
  Grid, 
  Card, 
  CardContent, 
  CardActions, 
  Button,
  Box 
} from '@mui/material';
import { Link } from 'react-router-dom';
import BuildIcon from '@mui/icons-material/Build';
import RuleIcon from '@mui/icons-material/Rule';
import HistoryIcon from '@mui/icons-material/History';
import DashboardIcon from '@mui/icons-material/Dashboard';

const HomePage = () => {
  const features = [
    {
      title: 'Конструктор шкафов',
      description: 'Создавайте и настраивайте конфигурации электрических шкафов',
      icon: <BuildIcon fontSize="large" />,
      path: '/configurator',
      color: '#1976d2'
    },
    {
      title: 'Управление правилами',
      description: 'Настраивайте правила валидации и проверки совместимости',
      icon: <RuleIcon fontSize="large" />,
      path: '/rules',
      color: '#2e7d32'
    },
    {
      title: 'История валидаций',
      description: 'Просматривайте историю проверок и анализируйте ошибки',
      icon: <HistoryIcon fontSize="large" />,
      path: '/history',
      color: '#ed6c02'
    },
    {
      title: 'Каталог компонентов',
      description: 'База данных компонентов для сборки шкафов',
      icon: <DashboardIcon fontSize="large" />,
      path: '/components',
      color: '#9c27b0'
    },
  ];

  return (
    <Container maxWidth="lg">
      {/* Заголовок */}
      <Box textAlign="center" mb={6}>
        <Typography variant="h3" component="h1" gutterBottom>
          Конфигуратор шкафов управления
        </Typography>
        <Typography variant="h6" color="text.secondary" paragraph>
          Проектирование, конфигурация и валидация электрических шкафов
        </Typography>
      </Box>

      {/* Карточки функций */}
      <Grid container spacing={4}>
        {features.map((feature, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card 
              sx={{ 
                height: '100%', 
                display: 'flex', 
                flexDirection: 'column',
                transition: 'transform 0.2s',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: 6
                }
              }}
            >
              <CardContent sx={{ flexGrow: 1, textAlign: 'center' }}>
                <Box sx={{ color: feature.color, mb: 2 }}>
                  {feature.icon}
                </Box>
                <Typography gutterBottom variant="h5" component="h2">
                  {feature.title}
                </Typography>
                <Typography color="text.secondary">
                  {feature.description}
                </Typography>
              </CardContent>
              <CardActions>
                <Button 
                  component={Link} 
                  to={feature.path} 
                  fullWidth 
                  variant="contained"
                  sx={{ backgroundColor: feature.color }}
                >
                  Перейти
                </Button>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Быстрый старт */}
      <Box mt={8}>
        <Typography variant="h5" gutterBottom>
          Быстрый старт
        </Typography>
        <Typography paragraph>
          1. Перейдите в <Link to="/configurator">Конструктор</Link> для создания новой конфигурации
        </Typography>
        <Typography paragraph>
          2. Настройте размеры и добавьте компоненты
        </Typography>
        <Typography paragraph>
          3. Запустите валидацию для проверки правильности конфигурации
        </Typography>
        <Typography paragraph>
          4. При необходимости, настройте правила в разделе <Link to="/rules">Правила</Link>
        </Typography>
      </Box>
    </Container>
  );
};

export default HomePage;