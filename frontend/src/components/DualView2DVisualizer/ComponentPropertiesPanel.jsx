// frontend/src/components/DualView2DVisualizer/ComponentPropertiesPanel.jsx
import React, { useState, useEffect } from 'react';
import {
  Paper,
  Typography,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Button,
  Divider,
  Box,
  Chip
} from '@mui/material';
import { Settings, Delete, ContentCopy } from '@mui/icons-material';

const ComponentPropertiesPanel = ({ component, onPropertiesChange }) => {
  const [properties, setProperties] = useState({});
  
  useEffect(() => {
    if (component) {
      setProperties(component.properties || {});
    } else {
      setProperties({});
    }
  }, [component]);
  
  if (!component) {
    return (
      <Paper className="properties-panel empty">
        <Box sx={{ p: 3, textAlign: 'center' }}>
          <Settings sx={{ fontSize: 48, color: '#bdbdbd', mb: 2 }} />
          <Typography color="text.secondary">
            Выберите компонент для редактирования свойств
          </Typography>
        </Box>
      </Paper>
    );
  }
  
  const handlePropertyChange = (key, value) => {
    const newProperties = { ...properties, [key]: value };
    setProperties(newProperties);
    onPropertiesChange(newProperties);
  };
  
  return (
    <Paper className="properties-panel">
      <Box sx={{ p: 2 }}>
        <Typography variant="h6" gutterBottom>
          Свойства компонента
        </Typography>
        
        <Chip 
          label={component.area === 'internal' ? 'Внутренний' : 'На двери'} 
          color={component.area === 'internal' ? 'primary' : 'warning'}
          size="small"
          sx={{ mb: 2 }}
        />
        
        <Typography variant="body2" color="text.secondary" gutterBottom>
          {component.name}
        </Typography>
        
        <Divider sx={{ my: 2 }} />
        
        {/* Основные свойства */}
        <Typography variant="subtitle2" gutterBottom>
          Основные параметры
        </Typography>
        
        <FormControl fullWidth size="small" sx={{ mb: 2 }}>
          <InputLabel>Производитель</InputLabel>
          <Select
            value={properties.manufacturer || ''}
            label="Производитель"
            onChange={(e) => handlePropertyChange('manufacturer', e.target.value)}
          >
            <MenuItem value="ABB">ABB</MenuItem>
            <MenuItem value="IEK">IEK</MenuItem>
            <MenuItem value="Schneider">Schneider Electric</MenuItem>
            <MenuItem value="Промэлектро">Промэлектро</MenuItem>
          </Select>
        </FormControl>
        
        <TextField
          fullWidth
          size="small"
          label="Номинальный ток"
          value={properties.rated_current || ''}
          onChange={(e) => handlePropertyChange('rated_current', e.target.value)}
          sx={{ mb: 2 }}
        />
        
        <TextField
          fullWidth
          size="small"
          label="Характеристика"
          value={properties.characteristic || ''}
          onChange={(e) => handlePropertyChange('characteristic', e.target.value)}
          sx={{ mb: 2 }}
        />
        
        <Divider sx={{ my: 2 }} />
        
        {/* Позиция */}
        <Typography variant="subtitle2" gutterBottom>
          Позиция
        </Typography>
        
        <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
          <TextField
            size="small"
            label="X, мм"
            type="number"
            value={component.x || 0}
            disabled
            fullWidth
          />
          <TextField
            size="small"
            label="Y, мм"
            type="number"
            value={component.y || 0}
            disabled
            fullWidth
          />
        </Box>
        
        {component.din_rail_number && (
          <Chip 
            label={`DIN рейка ${component.din_rail_number}`}
            color="warning"
            size="small"
            variant="outlined"
            sx={{ mb: 2 }}
          />
        )}
        
        <Divider sx={{ my: 2 }} />
        
        {/* Действия */}
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            size="small"
            startIcon={<ContentCopy />}
            variant="outlined"
            fullWidth
          >
            Копировать
          </Button>
          <Button
            size="small"
            startIcon={<Delete />}
            variant="outlined"
            color="error"
            fullWidth
          >
            Удалить
          </Button>
        </Box>
      </Box>
    </Paper>
  );
};

export default ComponentPropertiesPanel;