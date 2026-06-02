// frontend/src/components/CabinetWorkspace/WorkspaceControls.jsx
import React from 'react';
import { 
  ZoomIn, 
  ZoomOut, 
  GridOn, 
  GridOff,
  Fullscreen,
  Settings 
} from '@mui/icons-material';

const WorkspaceControls = ({ 
  scale,
  showGrid,
  gridSize,
  onScaleChange,
  onGridToggle,
  onGridSizeChange 
}) => {
  return (
    <div className="workspace-controls">
      <div className="control-group">
        <button 
          className="control-btn"
          onClick={() => onScaleChange(Math.max(0.1, scale - 0.1))}
          title="Уменьшить"
        >
          <ZoomOut fontSize="small" />
        </button>
        
        <span className="scale-display">
          {(scale * 100).toFixed(0)}%
        </span>
        
        <button 
          className="control-btn"
          onClick={() => onScaleChange(Math.min(3, scale + 0.1))}
          title="Увеличить"
        >
          <ZoomIn fontSize="small" />
        </button>
      </div>
      
      <div className="control-group">
        <button 
          className={`control-btn ${showGrid ? 'active' : ''}`}
          onClick={onGridToggle}
          title={showGrid ? 'Скрыть сетку' : 'Показать сетку'}
        >
          {showGrid ? <GridOn fontSize="small" /> : <GridOff fontSize="small" />}
        </button>
        
        {showGrid && (
          <select 
            className="grid-size-select"
            value={gridSize}
            onChange={(e) => onGridSizeChange(Number(e.target.value))}
            title="Размер сетки"
          >
            <option value="5">5 мм</option>
            <option value="10">10 мм</option>
            <option value="25">25 мм</option>
            <option value="50">50 мм</option>
          </select>
        )}
      </div>
      
      <div className="control-group">
        <button 
          className="control-btn"
          onClick={() => onScaleChange(1)}
          title="Сброс масштаба"
        >
          <Fullscreen fontSize="small" />
        </button>
      </div>
    </div>
  );
};

export default WorkspaceControls;