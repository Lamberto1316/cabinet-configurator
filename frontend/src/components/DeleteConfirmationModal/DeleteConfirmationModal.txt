import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Button,
  Box,
  Alert,
  FormControlLabel,
  Checkbox,
  Chip,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon
} from '@mui/material';
import {
  Warning,
  Delete,
  Close,
  CheckCircle,
  Error
} from '@mui/icons-material';

const DeleteConfirmationModal = ({
  open,
  onClose,
  onConfirm,
  title = 'Подтверждение удаления',
  itemName,
  itemType = 'элемент',
  cascadeItems = [], // Элементы для каскадного удаления
  warningMessage = null
}) => {
  const [cascadeDelete, setCascadeDelete] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const handleConfirm = () => {
    onConfirm(cascadeDelete);
    setConfirmed(true);
  };

  const handleClose = () => {
    onClose();
    setCascadeDelete(false);
    setConfirmed(false);
  };

  const getSeverityIcon = () => {
    if (cascadeItems.length > 0) {
      return <Error color="warning" sx={{ fontSize: 40 }} />;
    }
    return <Warning color="warning" sx={{ fontSize: 40 }} />;
  };

  const getDialogTitle = () => {
    if (cascadeItems.length > 0) {
      return `Удаление ${itemType} с зависимостями`;
    }
    return title;
  };

  return (
    <Dialog 
      open={open} 
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {getSeverityIcon()}
          <span>{getDialogTitle()}</span>
        </Box>
      </DialogTitle>
      
      <DialogContent>
        {/* Основное сообщение */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="body1" paragraph>
            Вы собираетесь удалить <strong>"{itemName}"</strong>.
          </Typography>
          
          {warningMessage && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              {warningMessage}
            </Alert>
          )}
          
          <Alert severity="error" sx={{ mb: 2 }}>
            Это действие невозможно отменить!
          </Alert>
        </Box>
        
        {/* Каскадное удаление */}
        {cascadeItems.length > 0 && (
          <>
            <Divider sx={{ my: 2 }} />
            
            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle2" color="error" gutterBottom>
                ⚠️ Обнаружены связанные элементы:
              </Typography>
              
              <List dense sx={{ 
                maxHeight: 200, 
                overflow: 'auto',
                border: '1px solid',
                borderColor: 'error.light',
                borderRadius: 1,
                bgcolor: 'error.50',
                p: 1
              }}>
                {cascadeItems.map((item, index) => (
                  <ListItem key={index} sx={{ py: 0.5 }}>
                    <ListItemIcon sx={{ minWidth: 36 }}>
                      <Error color="error" fontSize="small" />
                    </ListItemIcon>
                    <ListItemText
                      primary={item.name || `Элемент ${index + 1}`}
                      secondary={item.type ? `Тип: ${item.type}` : ''}
                    />
                    <Chip 
                      label={item.count ? `${item.count} шт` : '1 шт'} 
                      size="small" 
                      color="error"
                      variant="outlined"
                    />
                  </ListItem>
                ))}
              </List>
              
              <FormControlLabel
                control={
                  <Checkbox
                    checked={cascadeDelete}
                    onChange={(e) => setCascadeDelete(e.target.checked)}
                    color="primary"
                  />
                }
                label={
                  <Typography variant="body2" color="error">
                    Удалить все связанные элементы ({cascadeItems.length} шт.)
                  </Typography>
                }
                sx={{ mt: 2 }}
              />
              
              <Alert severity="warning" sx={{ mt: 1 }}>
                Если не выбрать эту опцию, удаление будет отменено
              </Alert>
            </Box>
          </>
        )}
        
        {/* Подтверждение */}
        <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.100', borderRadius: 1 }}>
          <Typography variant="body2" color="text.secondary" paragraph>
            Для подтверждения введите следующее:
          </Typography>
          <Typography variant="h6" align="center" color="error" sx={{ fontFamily: 'monospace' }}>
            УДАЛИТЬ
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block" align="center">
            (все буквы заглавные)
          </Typography>
        </Box>
      </DialogContent>
      
      <DialogActions sx={{ p: 2, justifyContent: 'space-between' }}>
        <Button 
          onClick={handleClose}
          startIcon={<Close />}
          color="inherit"
        >
          Отмена
        </Button>
        
        <Button
          variant="contained"
          color="error"
          onClick={handleConfirm}
          startIcon={<Delete />}
          disabled={cascadeItems.length > 0 && !cascadeDelete}
          sx={{ minWidth: 120 }}
        >
          Удалить
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DeleteConfirmationModal;