// frontend/src/components/DualView2DVisualizer/DraggableComponent.jsx
import React from 'react';
import { 
  Box, 
  Paper, 
  Typography, 
  Tooltip,
  Chip
} from '@mui/material';
import { useDrag } from 'react-dnd';

const DraggableComponent = ({ 
  component, 
  disabled = false,
  onDragStart,
  disableTooltip = false,
  tooltipMessage = ''
}) => {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: 'component',
    item: () => {
      if (onDragStart) onDragStart();
      return { component };
    },
    canDrag: !disabled,
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  }), [component, disabled]);

  const content = (
    <Paper
      ref={drag}
      sx={{
        p: 1.5,
        mb: 1,
        cursor: disabled ? 'not-allowed' : 'grab',
        opacity: disabled ? 0.5 : isDragging ? 0.7 : 1,
        bgcolor: disabled ? '#f5f5f5' : '#fff',
        border: disabled ? '1px dashed #ccc' : '1px solid #e0e0e0',
        '&:hover': !disabled && {
          bgcolor: '#f9f9f9',
          borderColor: '#1976d2',
          boxShadow: 1,
        },
        transition: 'all 0.2s',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {component.name}
          </Typography>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
            {component.poles && (
              <Chip 
                size="small" 
                label={`${component.poles} полюса`}
                variant="outlined"
                sx={{ height: 20, fontSize: '0.7rem' }}
              />
            )}
            
            {component.rating_a && (
              <Chip 
                size="small" 
                label={`${component.rating_a}А`}
                variant="outlined"
                sx={{ height: 20, fontSize: '0.7rem' }}
              />
            )}
            
            {component.width_mm && component.height_mm && (
              <Chip 
                size="small" 
                label={`${component.width_mm}×${component.height_mm}мм`}
                variant="outlined"
                sx={{ height: 20, fontSize: '0.7rem' }}
              />
            )}
          </Box>
          
          {component.price && (
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
              Цена: {component.price.toLocaleString('ru-RU')} ₽
            </Typography>
          )}
        </Box>
        
        {disabled && (
          <Typography variant="caption" color="error" sx={{ ml: 1 }}>
            Недоступно
          </Typography>
        )}
      </Box>
    </Paper>
  );

  if (disableTooltip) {
    return content;
  }

  return (
    <Tooltip 
      title={disabled ? tooltipMessage : `Перетащите для установки`}
      placement="right"
    >
      {content}
    </Tooltip>
  );
};

export default DraggableComponent;