// frontend/src/pages/HistoryPage.jsx
import React from 'react';
import { Container, Typography, Paper, Box } from '@mui/material';

const HistoryPage = () => {
  return (
    <Container maxWidth="lg">
      <Box sx={{ my: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          История валидаций
        </Typography>
        <Paper sx={{ p: 3 }}>
          <Typography variant="body1">
            Раздел истории в разработке...
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            Здесь будет история проверок конфигураций.
          </Typography>
        </Paper>
      </Box>
    </Container>
  );
};


export default HistoryPage;