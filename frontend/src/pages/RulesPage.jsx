// frontend/src/pages/RulesPage.jsx
import React from 'react';
import { Container, Typography, Paper, Box } from '@mui/material';

const RulesPage = () => {
  return (
    <Container maxWidth="lg">
      <Box sx={{ my: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Управление правилами
        </Typography>
        <Paper sx={{ p: 3 }}>
          <Typography variant="body1">
            Раздел правил в разработке...
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            Здесь будет управление бизнес-правилами валидации.
          </Typography>
        </Paper>
      </Box>
    </Container>
  );
};

export default RulesPage;