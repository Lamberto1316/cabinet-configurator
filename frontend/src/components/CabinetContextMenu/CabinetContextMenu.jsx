// frontend/src/components/CabinetContextMenu/CabinetContextMenu.jsx
import React from 'react';
import { Menu, MenuItem, ListItemIcon, ListItemText, Divider } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import InfoIcon from '@mui/icons-material/Info';

const CabinetContextMenu = ({
  open,
  position,
  onClose,
  onDelete,
  onCopy,
  onReplace,
  onProperties,
  cabinetName
}) => {
  return (
    <Menu
      open={open}
      onClose={onClose}
      anchorReference="anchorPosition"
      anchorPosition={
        position !== null
          ? { top: position.y, left: position.x }
          : undefined
      }
    >
      <MenuItem disabled>
        <ListItemText primary={cabinetName || 'Шкаф'} secondary="Действия" />
      </MenuItem>
      <Divider />
      
      <MenuItem onClick={onDelete}>
        <ListItemIcon>
          <DeleteIcon fontSize="small" color="error" />
        </ListItemIcon>
        <ListItemText primary="Удалить" />
      </MenuItem>
      
      <MenuItem onClick={onCopy}>
        <ListItemIcon>
          <ContentCopyIcon fontSize="small" />
        </ListItemIcon>
        <ListItemText primary="Копировать" />
      </MenuItem>
      
      <MenuItem onClick={onReplace}>
        <ListItemIcon>
          <SwapHorizIcon fontSize="small" />
        </ListItemIcon>
        <ListItemText primary="Заменить" />
      </MenuItem>
      
      <MenuItem onClick={onProperties}>
        <ListItemIcon>
          <InfoIcon fontSize="small" />
        </ListItemIcon>
        <ListItemText primary="Свойства" />
      </MenuItem>
    </Menu>
  );
};

export default CabinetContextMenu;