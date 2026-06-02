// frontend/src/api/cabinetApi.js
import axios from 'axios';

const apiClient = axios.create({
  baseURL: 'http://localhost:8000/api/',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Обработчик ошибок
apiClient.interceptors.response.use(
  (response) => response, 
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

const cabinetApi = {
  // === SVG ФАЙЛЫ ===
  getSvgFile: async (svgUrl) => {
    console.log('📥 Загрузка SVG:', svgUrl);
    
    try {
      const response = await axios.get(`http://localhost:8000${svgUrl}`, {
        responseType: 'text',
        timeout: 10000
      });
      
      console.log('✅ SVG загружен успешно:', response.data.length, 'байт');
      return response;
      
    } catch (error) {
      console.error('❌ Ошибка загрузки SVG:', error.message);
      throw error;
    }
  },

  /**
   * Загрузка SVG файла с правильной обработкой ошибок
   * @param {string} svgPath - Путь к SVG (например: /api/dwg-templates/enclosures/ЩО-70 20-60-60.svg)
   * @returns {Promise<string>} - Содержимое SVG файла
   */
  loadSvgFile: async (svgPath) => {
    try {
      // Нормализуем путь
      let normalizedPath = svgPath;
      
      // Убираем дублирующиеся enclosures
      if (normalizedPath.includes('/enclosures/enclosures/')) {
        normalizedPath = normalizedPath.replace('/enclosures/enclosures/', '/enclosures/');
      }
      
      // Формируем полный URL
      const url = `http://localhost:8000${normalizedPath.startsWith('/') ? '' : '/'}${normalizedPath}`;
      
      console.log(`📥 Загрузка SVG через API:`, url);
      
      const response = await fetch(url, {
        headers: {
          'Accept': 'image/svg+xml'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const text = await response.text();
      
      // Проверяем, что это действительно SVG
      if (!text.includes('<svg') && !text.includes('<?xml')) {
        throw new Error('Получен не SVG контент');
      }
      
      console.log(`✅ SVG загружен: ${text.length} байт`);
      return text;
      
    } catch (error) {
      console.error(`❌ Ошибка загрузки SVG:`, error);
      throw error;
    }
  },

  /**
   * Проверка существования SVG файла
   * @param {string} svgPath - Путь к SVG
   * @returns {Promise<boolean>} - Существует ли файл
   */
  checkSvgExists: async (svgPath) => {
    try {
      const url = `http://localhost:8000${svgPath.startsWith('/') ? '' : '/'}${svgPath}`;
      const response = await fetch(url, { method: 'HEAD' });
      return response.ok;
    } catch {
      return false;
    }
  },

  /**
   * Загрузка SVG с fallback для дверей
   * @param {string} basePath - Базовый путь (без -дверь)
   * @param {boolean} isDoor - Это дверь?
   * @returns {Promise<{content: string, usedFallback: boolean}>}
   */
  loadSvgWithFallback: async (basePath, isDoor = false) => {
    try {
      // Для дверей сначала пробуем обычный SVG
      if (isDoor) {
        const normalPath = basePath.replace('-дверь.svg', '.svg');
        try {
          console.log(`🔄 Пробуем обычный SVG для двери:`, normalPath);
          const content = await cabinetApi.loadSvgFile(normalPath);
          return { content, usedFallback: true };
        } catch (normalError) {
          console.log(`⚠️ Обычный SVG не загрузился, пробуем дверной`);
          // Если обычный не загрузился, пробуем дверной
          const doorContent = await cabinetApi.loadSvgFile(basePath);
          return { content: doorContent, usedFallback: false };
        }
      }
      
      // Для внутренних - просто загружаем
      const content = await cabinetApi.loadSvgFile(basePath);
      return { content, usedFallback: false };
      
    } catch (error) {
      console.error(`❌ Не удалось загрузить SVG:`, error);
      throw error;
    }
  },

  // === ОСНОВНЫЕ МЕТОДЫ ===
  
  // КОМПОНЕНТЫ
  getComponents: (params = {}) => {
    return apiClient.get('/components', { params });
  },
  
  getComponentsWithUrls: () => {
    return apiClient.get('/components/with-urls');
  },
  
  getEnclosuresWithUrls: () => {
    return apiClient.get('/components/enclosures-with-urls');
  },

  // Для палитры - используем таблицу components
  getEnclosuresForPalette: async (shellType = null) => {
    const params = {};
    if (shellType) params.shell_type = shellType;
    
    console.log('🎨 Загрузка оболочек для палитры...');
    
    try {
      // Используем эндпоинт /enclosures из components.py
      const response = await apiClient.get('/components/enclosures', { params });
      
      console.log('✅ Оболочки для палитры:', {
        total: response.data.total,
        count: response.data.enclosures?.length || 0
      });
      
      if (response.data.enclosures && response.data.enclosures.length > 0) {
        console.log('📋 Первые 3 оболочки:');
        response.data.enclosures.slice(0, 3).forEach((enc, i) => {
          console.log(`  ${i+1}. ${enc.name} (${enc.enclosure_type}) - ${enc.svg_url || 'нет SVG'}`);
        });
      }
      
      return response;
    } catch (error) {
      console.error('❌ Ошибка загрузки оболочек для палитры:', error);
      
      // Fallback данные
      return { 
        data: {
          total: 2,
          skip: 0,
          limit: 100,
          enclosures: [
            {
              id: 'palette-shch70',
              name: 'ЩО-70 Стандарт (тест)',
              enclosure_type: 'SHCH70',
              width_mm: 600,
              height_mm: 2000,
              svg_url: '/api/dwg-templates/enclosures/ЩО-70 1.svg',
              svg_url_door: '/api/dwg-templates/enclosures/ЩО-70 1-дверь.svg',
              price: 15000
            },
            {
              id: 'palette-vru1',
              name: 'ВРУ-1 Стандарт (тест)',
              enclosure_type: 'VRU-1',
              width_mm: 800,
              height_mm: 2200,
              svg_url: '/api/dwg-templates/enclosures/ВРУ-1 1.svg',
              svg_url_door: '/api/dwg-templates/enclosures/ВРУ-1 1-дверь.svg',
              price: 25000
            }
          ]
        }
      };
    }
  },
  
  getConfigurationById: async (id) => {
    try {
      const response = await apiClient.get(`/configurations/${id}`);
      return response;
    } catch (error) {
      console.error('Ошибка загрузки конфигурации:', error);
      throw error;
    }
  },

  // Для мастера конфигурации - используем таблицу cabinet_components
  getCabinetComponentsForWizard: async (category = null, shellType = null) => {
    const params = {};
    if (category) params.category = category;
    if (shellType) params.shell_type = shellType;
    
    console.log('🛠️ Загрузка компонентов для мастера...');
    
    try {
      // Используем другой эндпоинт (нужно создать)
      const response = await apiClient.get('/cabinet-components', { params });
      return response;
    } catch (error) {
      console.error('❌ Ошибка загрузки компонентов для мастера:', error);
      return { data: [] };
    }
  },
  
  // СБОРКИ
  getAssemblies: () => {
    return apiClient.get('/assemblies');
  },
  
  getAssemblyById: (id) => {
    return apiClient.get(`/assemblies/${id}`);
  },
  
  validateAssembly: (assemblyId) => {
    return apiClient.get(`/assemblies/${assemblyId}/validate`);
  },

  createAssembly: (data) => {
    return apiClient.post('/assemblies', data);
  },
  
  addCabinetToAssembly: async (assemblyId, componentId, positionData = null) => {
    const x = positionData?.x || 0;
    const y = positionData?.y || 0;
    const rotation = positionData?.rotation || 0;
  
    const requestData = {
      component_id: componentId,
      position: {
        x: x,
        y: y,
        rotation: rotation
      }
    };
  
    console.log('📤 Добавление оболочки из палитры:', {
      assemblyId,
      componentId,
      position: requestData.position
    });
  
    try {
      // Используем правильный эндпоинт
      const response = await apiClient.post(
        `/assemblies/${assemblyId}/cabinets`, 
        requestData
      );
    
      console.log('✅ Успешно добавлено:', response.data);
      return response;
    
    } catch (error) {
      console.error('❌ Ошибка API:', error.response?.data || error.message);
    
      // Показываем понятную ошибку
      if (error.response?.data?.detail) {
        throw new Error(error.response.data.detail);
      }
    
      throw error;
    }
  },

  // === МЕТОДЫ ДЛЯ УДАЛЕНИЯ ШКАФА ===
  
  /**
   * Удаление шкафа из сборки
   * @param {string} assemblyId - ID сборки
   * @param {string} cabinetId - ID шкафа (cabinet_config_id)
   * @returns {Promise} - Ответ API
   */
  removeCabinetFromAssembly: async (assemblyId, cabinetId) => {
    try {
      console.log(`🗑️ Удаление шкафа ${cabinetId} из сборки ${assemblyId}`);
      
      // Проверяем, какой эндпоинт существует
      const response = await apiClient.delete(`/assemblies/${assemblyId}/cabinets/${cabinetId}`);
      
      console.log('✅ Шкаф удален:', response.data);
      return response;
    } catch (error) {
      console.error('❌ Ошибка удаления шкафа:', error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Удаление шкафа из сборки с каскадным удалением компонентов
   * @param {string} assemblyId - ID сборки
   * @param {string} cabinetId - ID шкафа (cabinet_config_id)
   * @param {boolean} cascade - Удалять ли установленные компоненты (true/false)
   * @returns {Promise} - Ответ API
   */
  removeCabinetFromAssemblyCascade: async (assemblyId, cabinetId, cascade = true) => {
    try {
      console.log(`🗑️ Удаление шкафа ${cabinetId} из сборки ${assemblyId} (cascade=${cascade})`);
      
      const response = await apiClient.delete(
        `/assemblies/${assemblyId}/cabinets/${cabinetId}?cascade=${cascade}`
      );
      
      console.log('✅ Шкаф удален (каскадно):', response.data);
      return response;
    } catch (error) {
      console.error('❌ Ошибка удаления шкафа:', error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Альтернативный метод с использованием query параметров
   * @param {string} assemblyId - ID сборки
   * @param {string} cabinetId - ID шкафа (cabinet_config_id)
   * @param {Object} options - Опции удаления
   * @returns {Promise} - Ответ API
   */
  deleteCabinetFromAssembly: async (assemblyId, cabinetId, options = {}) => {
    try {
      const { cascade = false, force = false } = options;
      
      console.log(`🗑️ Удаление шкафа ${cabinetId} из сборки ${assemblyId}:`, {
        cascade,
        force
      });
      
      // Формируем query параметры
      const params = new URLSearchParams();
      if (cascade) params.append('cascade', 'true');
      if (force) params.append('force', 'true');
      
      const queryString = params.toString();
      const url = `/assemblies/${assemblyId}/cabinets/${cabinetId}${queryString ? `?${queryString}` : ''}`;
      
      const response = await apiClient.delete(url);
      
      console.log('✅ Шкаф удален (с опциями):', response.data);
      return response;
    } catch (error) {
      console.error('❌ Ошибка удаления шкафа:', error.response?.data || error.message);
      throw error;
    }
  },

  // КОНФИГУРАЦИИ
  getConfigurations: (params = {}) => {
    return apiClient.get('/configurations', { params });
  },
  
  getConfigurationById: (id) => {
    return apiClient.get(`/configurations/${id}`);
  },
  
  createConfiguration: (data) => {
    return apiClient.post('/configurations', data);
  },
  
  updateConfiguration: (id, data) => {
    return apiClient.put(`/configurations/${id}`, data);
  },
  
  deleteConfiguration: (id) => {
    return apiClient.delete(`/configurations/${id}`);
  },

  // 2D-КОМПОНОВКА
  updateCabinetLayout: async (cabinetId, layoutData) => {
    const response = await apiClient.put(`/configurations/${cabinetId}/layout`, layoutData);
    return response.data;
  },

  getCabinetLayout: async (cabinetId) => {
    const response = await apiClient.get(`/configurations/${cabinetId}/layout`);
    return response.data;
  },
  
  saveCabinetLayout: async (cabinetId, layoutData) => {
    const response = await apiClient.put(`/configurations/${cabinetId}/layout`, layoutData);
    return response.data;
  },
  
  // Обновление позиции шкафа
  updateCabinetPosition: async (assemblyId, cabinetId, positionData) => {
    try {
      console.log(`📌 Обновление позиции шкафа ${cabinetId}:`, positionData);
      
      const response = await apiClient.put(
        `/assemblies/${assemblyId}/cabinets/${cabinetId}/position`,
        positionData
      );
      
      console.log('✅ Позиция обновлена:', response.data);
      return response;
    } catch (error) {
      console.error('❌ Ошибка обновления позиции:', error.response?.data || error.message);
      throw error;
    }
  },
  
  // МАСТЕР КОНФИГУРАЦИИ
  updateWizardStep: (cabinetId, stepData) => {
    return apiClient.put(`/configurations/${cabinetId}/wizard-step`, stepData);
  },
  
  // Получение установленных компонентов
  getInstalledComponents: (assemblyId) => {
    return apiClient.get(`/assemblies/${assemblyId}/installed-components`);
  },

  // Сохранение установленного компонента
  saveInstalledComponent: (assemblyId, componentData) => {
    return apiClient.post(`/assemblies/${assemblyId}/installed-components`, componentData);
  },

  // Удаление установленного компонента
  removeInstalledComponent: (assemblyId, componentId) => {
    return apiClient.delete(`/assemblies/${assemblyId}/installed-components/${componentId}`);
  },

  // Обновление позиции установленного компонента
  updateInstalledComponent: (assemblyId, componentId, positionData) => {
    return apiClient.put(`/assemblies/${assemblyId}/installed-components/${componentId}`, positionData);
  },

  // ПРАВИЛА
  getRules: () => {
    return apiClient.get('/rules');
  },
  
  validateRule: (ruleId, data) => {
    return apiClient.post(`/rules/${ruleId}/validate`, data);
  },

  // === РЕАЛЬНЫЕ КОМПОНЕНТЫ для палитры ===
  getRealComponents: async () => {
    try {
      console.log('📡 Запрос компонентов с URLs...');
      const response = await cabinetApi.getComponentsWithUrls();
      
      console.log('📊 Структура ответа:', response.data);
      
      let components = [];
      
      // Обработка разных форматов ответа
      if (Array.isArray(response.data)) {
        // Формат 1: просто массив
        components = response.data;
        console.log(`✅ Формат 1: массив из ${components.length} элементов`);
      } else if (response.data && Array.isArray(response.data.components)) {
        // Формат 2: {count, components: [...]}
        components = response.data.components;
        console.log(`✅ Формат 2: объект с ${components.length} компонентами`);
      } else if (response.data && response.data.enclosures) {
        // Формат 3: {enclosures: [...]}
        components = response.data.enclosures;
        console.log(`✅ Формат 3: объект с ${components.length} оболочками`);
      } else {
        console.warn('⚠ Неизвестный формат ответа:', response.data);
      }
      
      console.log(`✅ Получено компонентов: ${components.length}`);
      
      // Фильтруем только компоненты (не оболочки)
      const componentsOnly = components.filter(comp => 
        comp.component_type !== 'enclosure' && 
        comp.category !== 'enclosure'
      );
      
      console.log(`✅ После фильтрации: ${componentsOnly.length} компонентов`);
      
      if (componentsOnly.length > 0) {
        const firstComp = componentsOnly[0];
        console.log('🔍 Первый компонент:', firstComp.name);
        console.log('🔍 SVG URL:', firstComp.svg_url);
        console.log('🔍 Категория:', firstComp.category);
        
        // Тестируем загрузку SVG
        if (firstComp.svg_url) {
          console.log('🧪 Тестируем загрузку SVG...');
          try {
            const svgTest = await cabinetApi.getSvgFile(firstComp.svg_url);
            console.log('✅ SVG тест: успех!', svgTest.data.length, 'байт');
          } catch (svgError) {
            console.log('❌ SVG тест: ошибка', svgError.message);
          }
        }
      }
      
      return { data: componentsOnly };
      
    } catch (error) {
      console.error('❌ Ошибка загрузки компонентов:', error);
      
      // Fallback: получаем обычные компоненты
      try {
        console.log('🔄 Пробуем обычные компоненты...');
        const response = await cabinetApi.getComponents();
        let fallbackComponents = [];
        
        // Та же логика обработки форматов
        if (Array.isArray(response.data)) {
          fallbackComponents = response.data;
        } else if (response.data && Array.isArray(response.data.components)) {
          fallbackComponents = response.data.components;
        }
        
        console.log(`✅ Обычные компоненты: ${fallbackComponents.length}`);
        
        // Фильтруем и добавляем SVG URLs
        const filtered = fallbackComponents
          .filter(comp => comp.component_type !== 'enclosure')
          .map(comp => ({
            ...comp,
            svg_url: comp.svg_url || `/api/dwg-templates/components/${comp.category || 'general'}/stub.svg`
          }));
        
        return { data: filtered };
        
      } catch (secondError) {
        console.error('❌ Ошибка fallback:', secondError);
        
        // Полный failback
        const testComponents = [
          {
            id: 'test-1',
            name: 'Автоматический выключатель',
            category: 'circuit_breakers',
            width_mm: 18,
            height_mm: 90,
            price: 1450,
            svg_url: '/api/dwg-templates/components/circuit_breakers/OptiDin%20%D0%92%D0%9C63%20-%201%20%D0%BF%D0%BE%D0%BB%D1%8E%D1%81.svg',
            svg_file: 'components/circuit_breakers/OptiDin ВМ63 - 1 полюс.svg',
            component_type: 'component'
          }
        ];
        
        return { data: testComponents };
      }
    }
  },

  // === ТЕСТИРОВАНИЕ ===
  testSvgEndpoint: async () => {
    console.log('🧪 Тестируем SVG endpoint...');
    
    // Тест 1: Проверяем endpoint в Swagger
    const testUrl = '/api/dwg-templates/components/circuit_breakers/OptiDin%20%D0%92%D0%9C63%20-%201%20%D0%BF%D0%BE%D0%BB%D1%8E%D1%81.svg';
    
    console.log('🔍 Тестовый URL:', testUrl);
    
    try {
      // Пробуем загрузить через браузерный fetch (чистый HTTP)
      const response = await fetch(`http://localhost:8000${testUrl}`);
      console.log('📊 Статус:', response.status, response.statusText);
      
      if (response.ok) {
        const text = await response.text();
        console.log('✅ Успех! Размер:', text.length, 'байт');
        console.log('📄 Первые 200 символов:', text.substring(0, 200));
        return { success: true, size: text.length };
      } else {
        const errorText = await response.text();
        console.log('❌ Ошибка:', errorText);
        return { success: false, status: response.status, error: errorText };
      }
    } catch (error) {
      console.log('❌ Исключение:', error.message);
      return { success: false, error: error.message };
    }
  }
};

export default cabinetApi;