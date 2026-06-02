// frontend/src/components/ComponentPalette/ComponentPalette.jsx
import React, { useState, useEffect } from 'react';
import { useDrag } from 'react-dnd';
import apiClient from '../../api/client';
import './ComponentPalette.css';

const ComponentPalette = () => {
  const [components, setComponents] = useState([]);
  const [filters, setFilters] = useState({
    category: '',
    manufacturer: ''
  });
  const [categories, setCategories] = useState([]);
  const [manufacturers, setManufacturers] = useState([]);

  // Загрузка компонентов
  const loadComponents = async () => {
    try {
      const params = new URLSearchParams();
      if (filters.category) params.append('category', filters.category);
      if (filters.manufacturer) params.append('manufacturer', filters.manufacturer);
      
      const response = await apiClient.get(`/components/with-urls?${params}`);
      setComponents(response.data.components || response.data);
      
      console.log('✅ Загружено компонентов:', response.data.count || response.data.length);
    } catch (error) {
      console.error('❌ Ошибка загрузки компонентов:', error);
    }
  };

  // Загрузка фильтров
  const loadFilters = async () => {
    try {
      const [catsRes, mansRes] = await Promise.all([
        apiClient.get('/components/categories'),
        apiClient.get('/components/manufacturers')
      ]);
      setCategories(catsRes.data || []);
      setManufacturers(mansRes.data || []);
    } catch (error) {
      console.error('Ошибка загрузки фильтров:', error);
    }
  };

  useEffect(() => {
    loadFilters();
    loadComponents();
  }, []);

  // При изменении фильтров
  useEffect(() => {
    loadComponents();
  }, [filters]);

  return (
    <div className="component-palette">
      <h3>📦 Компоненты</h3>
      
      {/* Фильтры */}
      <div className="filters">
        <select 
          value={filters.category}
          onChange={(e) => setFilters({...filters, category: e.target.value})}
          className="filter-select"
        >
          <option value="">Все категории</option>
          {categories.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>

        <select 
          value={filters.manufacturer}
          onChange={(e) => setFilters({...filters, manufacturer: e.target.value})}
          className="filter-select"
        >
          <option value="">Все производители</option>
          {manufacturers.map(man => (
            <option key={man} value={man}>{man}</option>
          ))}
        </select>

        <button onClick={loadComponents} className="filter-button">
          Обновить
        </button>
      </div>

      {/* Список компонентов */}
      <div className="components-list">
        {components.length === 0 ? (
          <div className="empty-state">Нет компонентов</div>
        ) : (
          components.map(comp => (
            <DraggableComponent key={comp.id || comp.article} component={comp} />
          ))
        )}
      </div>
    </div>
  );
};

const DraggableComponent = ({ component }) => {
  const [{ isDragging }, drag] = useDrag({
    type: 'COMPONENT',
    item: {
      id: component.id,
      article: component.article,
      name: component.name,
      width_mm: component.width_mm,
      height_mm: component.height_mm,
      svg_url: component.svg_url,
      svg_file: component.svg_file,
      price: component.price,
      type: 'component'
    },
    collect: monitor => ({
      isDragging: !!monitor.isDragging()
    })
  });

  return (
    <div 
      ref={drag}
      className={`component-item ${isDragging ? 'dragging' : ''}`}
      title={`${component.name}\nАртикул: ${component.article}\nРазмер: ${component.width_mm}x${component.height_mm}мм`}
    >
      <div className="component-preview">
        {component.svg_url ? (
          <img 
            src={component.svg_url}
            alt={component.name}
            width={40}
            height={40}
            onError={(e) => {
              console.warn(`SVG не загружен: ${component.svg_url}`);
              e.target.style.display = 'none';
              // Fallback
              const fallback = document.createElement('div');
              fallback.className = 'svg-fallback';
              fallback.innerHTML = `<div style="width:40px;height:40px;background:#f0f0f0;border:1px solid #ddd;border-radius:4px;display:flex;align-items:center;justify-content:center;">📦</div>`;
              e.target.parentNode.appendChild(fallback);
            }}
            onLoad={(e) => {
              console.log(`SVG загружен: ${component.svg_url}`);
            }}
          />
        ) : (
          <div className="svg-placeholder">
            <div className="placeholder-icon">📦</div>
          </div>
        )}
      </div>
      <div className="component-info">
        <div className="component-name" title={component.name}>
          {component.name.length > 20 ? component.name.substring(0, 20) + '...' : component.name}
        </div>
        <div className="component-details">
          <span className="component-article">{component.article}</span>
          {component.manufacturer && (
            <span className="component-manufacturer">{component.manufacturer}</span>
          )}
          {component.rated_current && (
            <span className="component-current">{component.rated_current}</span>
          )}
          {component.price && component.price > 0 && (
            <span className="component-price">{component.price} ₽</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default ComponentPalette;