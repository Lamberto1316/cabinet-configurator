// frontend/src/components/ComponentPalette/ComponentPalette.jsx
import React, { useState, useEffect } from 'react';
import { useDrag } from 'react-dnd';
import cabinetApi from '../../api/cabinetApi'; // ← изменён импорт
import './ComponentPalette.css';

const ComponentPalette = () => {
  const [components, setComponents] = useState([]);
  const [filters, setFilters] = useState({
    category: '',
    manufacturer: ''
  });
  const [categories, setCategories] = useState([]);
  const [manufacturers, setManufacturers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Загрузка компонентов
  const loadComponents = async () => {
    try {
      setLoading(true);
      console.log('🔄 Загрузка компонентов с фильтрами:', filters);
      
      const response = await cabinetApi.getComponents(filters);
      
      // Проверяем структуру ответа
      console.log('📥 Ответ API:', response.data);
      
      if (response.data.components) {
        setComponents(response.data.components);
      } else if (Array.isArray(response.data)) {
        setComponents(response.data);
      } else {
        console.warn('Неожиданная структура ответа:', response.data);
        setComponents([]);
      }
      
    } catch (error) {
      console.error('❌ Ошибка загрузки компонентов:', error);
      // Fallback на mock данные для тестирования
      const mockComponents = [
        {
          id: 'mock-1',
          article: 'ABB-S201',
          name: 'ABB S201 1P 16A',
          category: 'circuit_breakers',
          width_mm: 18,
          height_mm: 90,
          manufacturer: 'ABB',
          rated_current: '16A',
          price: 1450,
          svg_url: '/api/dwg-templates/components/circuit_breakers/OptiDin ВМ63 - 1 полюс.svg'
        },
        {
          id: 'mock-2', 
          article: 'IEK-OT25',
          name: 'Рубильник OT25',
          category: 'switches',
          width_mm: 72,
          height_mm: 90,
          manufacturer: 'IEK',
          rated_current: '63A',
          price: 850,
          svg_url: '/api/dwg-templates/components/switches/Чертеж dwg PE-31120-0630.svg'
        }
      ];
      setComponents(mockComponents);
    } finally {
      setLoading(false);
    }
  };

  // Загрузка фильтров
  const loadFilters = async () => {
    try {
      console.log('🔄 Загрузка фильтров...');
      
      const [catsRes, mansRes] = await Promise.all([
        cabinetApi.getComponentCategories(),
        cabinetApi.getComponentManufacturers()
      ]);
      
      console.log('Категории:', catsRes.data);
      console.log('Производители:', mansRes.data);
      
      setCategories(catsRes.data || []);
      setManufacturers(mansRes.data || []);
      
    } catch (error) {
      console.error('❌ Ошибка загрузки фильтров:', error);
      // Fallback значения
      setCategories(['circuit_breakers', 'switches']);
      setManufacturers(['ABB', 'IEK', 'Schneider']);
    }
  };

  useEffect(() => {
    loadFilters();
  }, []);

  useEffect(() => {
    loadComponents();
  }, [filters]);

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
                const fallback = document.createElement('div');
                fallback.className = 'svg-fallback';
                fallback.innerHTML = `<div style="width:40px;height:40px;background:#f0f0f0;border:1px solid #ddd;border-radius:4px;display:flex;align-items:center;justify-content:center;">📦</div>`;
                e.target.parentNode.appendChild(fallback);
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

        <button onClick={loadComponents} className="filter-button" disabled={loading}>
          {loading ? 'Загрузка...' : 'Обновить'}
        </button>
      </div>

      {/* Список компонентов */}
      <div className="components-list">
        {loading ? (
          <div className="loading-state">Загрузка компонентов...</div>
        ) : components.length === 0 ? (
          <div className="empty-state">Нет компонентов</div>
        ) : (
          components.map(comp => (
            <DraggableComponent key={comp.id || comp.article} component={comp} />
          ))
        )}
      </div>
      
      <div className="palette-info">
        <small>Компонентов: {components.length} | Перетащите на панель</small>
      </div>
    </div>
  );
};

export default ComponentPalette;