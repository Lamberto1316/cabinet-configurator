// frontend/src/components/ApiStatus/ApiStatus.jsx
import React, { useState, useEffect } from 'react';
import { Chip, CircularProgress } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import cabinetApi from '../../api/cabinetApi';

const ApiStatus = () => {
  const [status, setStatus] = useState('checking');
  const [lastCheck, setLastCheck] = useState(null);

  const checkApiStatus = async () => {
    try {
      const healthData = await cabinetApi.healthCheck();
      setStatus('healthy');
      setLastCheck(new Date());
    } catch (error) {
      setStatus('error');
      setLastCheck(new Date());
    }
  };

  useEffect(() => {
    checkApiStatus();
    // Проверяем каждые 30 секунд
    const interval = setInterval(checkApiStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const getStatusIcon = () => {
    switch (status) {
      case 'healthy':
        return <CheckCircleIcon fontSize="small" />;
      case 'error':
        return <ErrorIcon fontSize="small" />;
      default:
        return <CircularProgress size={16} />;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'healthy':
        return 'success';
      case 'error':
        return 'error';
      default:
        return 'default';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'healthy':
        return 'API доступен';
      case 'error':
        return 'API недоступен';
      default:
        return 'Проверка...';
    }
  };

  return (
    <Chip
      icon={getStatusIcon()}
      label={getStatusText()}
      color={getStatusColor()}
      variant="outlined"
      size="small"
    />
  );
};

export default ApiStatus;