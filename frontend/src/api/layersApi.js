// frontend/src/api/layersApi.js
import apiClient from './client';

const layersApi = {
  // =========== СЛОИ ===========
  
  /**
   * Получить все слои шкафа
   * @param {string} cabinetId - ID конфигурации шкафа
   * @param {Object} params - Параметры фильтрации
   * @returns {Promise}
   */
  getCabinetLayers: async (cabinetId, params = {}) => {
    try {
      console.log(`📦 Загрузка слоев для шкафа ${cabinetId}`, params);
      
      const response = await apiClient.get(`/layers/cabinet/${cabinetId}`, { params });
      
      console.log(`✅ Загружено слоев: ${response.data.length}`);
      return response;
    } catch (error) {
      console.error('❌ Ошибка загрузки слоев:', error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Получить конкретный слой
   * @param {string} layerId - ID слоя
   * @returns {Promise}
   */
  getLayer: async (layerId) => {
    try {
      console.log(`📦 Загрузка слоя ${layerId}`);
      
      const response = await apiClient.get(`/layers/${layerId}`);
      
      console.log(`✅ Слой загружен:`, response.data);
      return response;
    } catch (error) {
      console.error('❌ Ошибка загрузки слоя:', error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Создать новый слой
   * @param {Object} layerData - Данные слоя
   * @returns {Promise}
   */
  createLayer: async (layerData) => {
    try {
      console.log(`📦 Создание слоя:`, layerData);
      
      const response = await apiClient.post('/layers', layerData);
      
      console.log(`✅ Слой создан:`, response.data);
      return response;
    } catch (error) {
      console.error('❌ Ошибка создания слоя:', error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Обновить слой
   * @param {string} layerId - ID слоя
   * @param {Object} layerData - Данные для обновления
   * @returns {Promise}
   */
  updateLayer: async (layerId, layerData) => {
    try {
      console.log(`📦 Обновление слоя ${layerId}:`, layerData);
      
      const response = await apiClient.put(`/layers/${layerId}`, layerData);
      
      console.log(`✅ Слой обновлен:`, response.data);
      return response;
    } catch (error) {
      console.error('❌ Ошибка обновления слоя:', error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Удалить слой
   * @param {string} layerId - ID слоя
   * @returns {Promise}
   */
  deleteLayer: async (layerId) => {
    try {
      console.log(`📦 Удаление слоя ${layerId}`);
      
      const response = await apiClient.delete(`/layers/${layerId}`);
      
      console.log(`✅ Слой удален`);
      return response;
    } catch (error) {
      console.error('❌ Ошибка удаления слоя:', error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Пакетное обновление слоев (после перетаскивания)
   * @param {string} cabinetId - ID шкафа
   * @param {Array} updates - Массив обновлений
   * @returns {Promise}
   */
  batchUpdateLayers: async (cabinetId, updates) => {
    try {
      console.log(`📦 Пакетное обновление слоев для шкафа ${cabinetId}:`, updates.length, 'изменений');
      
      const response = await apiClient.post('/layers/batch-update', updates, {
        params: { cabinet_id: cabinetId }
      });
      
      console.log(`✅ Обновлено слоев:`, response.data);
      return response;
    } catch (error) {
      console.error('❌ Ошибка пакетного обновления:', error.response?.data || error.message);
      throw error;
    }
  },

  // =========== ШАБЛОНЫ ===========

  /**
   * Получить все шаблоны компонентов
   * @param {Object} params - Параметры фильтрации
   * @returns {Promise}
   */
  getTemplates: async (params = {}) => {
    try {
      console.log(`📦 Загрузка шаблонов с параметрами:`, params);
    
      // Если params пустой, не передаем ничего
      const config = Object.keys(params).length > 0 ? { params } : {};
    
      const response = await apiClient.get('/layers/templates', config);
    
      console.log(`✅ Загружено шаблонов:`, response.data);
      return response;
    } catch (error) {
      console.error('❌ Ошибка загрузки шаблонов:', error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Получить шаблон по ID
   * @param {string} templateId - ID шаблона
   * @returns {Promise}
   */
  getTemplate: async (templateId) => {
    try {
      console.log(`📦 Загрузка шаблона ${templateId}`);
      
      const response = await apiClient.get(`/layers/templates/${templateId}`);
      
      console.log(`✅ Шаблон загружен:`, response.data);
      return response;
    } catch (error) {
      console.error('❌ Ошибка загрузки шаблона:', error.response?.data || error.message);
      throw error;
    }
  },

  // =========== НАСТРАИВАЕМЫЕ СЛОИ ===========

  /**
   * Настроить слой (создать конфигурацию)
   * @param {string} layerId - ID слоя
   * @param {Object} configData - Данные конфигурации
   * @returns {Promise}
   */
  configureLayer: async (layerId, configData) => {
    try {
      console.log(`📦 Настройка слоя ${layerId}:`, configData);
      
      const response = await apiClient.post(`/layers/${layerId}/configure`, configData);
      
      console.log(`✅ Слой настроен:`, response.data);
      return response;
    } catch (error) {
      console.error('❌ Ошибка настройки слоя:', error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Обновить конфигурацию слоя
   * @param {string} layerId - ID слоя
   * @param {Object} configUpdate - Обновленные данные
   * @returns {Promise}
   */
  updateConfiguration: async (layerId, configUpdate) => {
    try {
      console.log(`📦 Обновление конфигурации слоя ${layerId}:`, configUpdate);
      
      const response = await apiClient.put(`/layers/${layerId}/configure`, configUpdate);
      
      console.log(`✅ Конфигурация обновлена:`, response.data);
      return response;
    } catch (error) {
      console.error('❌ Ошибка обновления конфигурации:', error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Получить конфигурацию слоя
   * @param {string} layerId - ID слоя
   * @returns {Promise}
   */
  getConfiguration: async (layerId) => {
    try {
      console.log(`📦 Загрузка конфигурации слоя ${layerId}`);
      
      const response = await apiClient.get(`/layers/${layerId}/configuration`);
      
      console.log(`✅ Конфигурация загружена:`, response.data);
      return response;
    } catch (error) {
      console.error('❌ Ошибка загрузки конфигурации:', error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Предпросмотр конфигурации
   * @param {Object} previewData - Данные для предпросмотра
   * @returns {Promise}
   */
  previewConfiguration: async (previewData) => {
    try {
      console.log(`📦 Предпросмотр конфигурации:`, previewData);
      
      const response = await apiClient.post('/layers/preview', previewData);
      
      console.log(`✅ Предпросмотр получен`);
      return response;
    } catch (error) {
      console.error('❌ Ошибка предпросмотра:', error.response?.data || error.message);
      throw error;
    }
  }
};

export default layersApi;