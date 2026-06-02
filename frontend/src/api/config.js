// frontend/src/api/config.js
export const API_BASE_URL = process.env.NODE_ENV === 'production' 
  ? 'https://ваш-домен/api' 
  : 'http://localhost:8000/api';

export const API_ENDPOINTS = {
  // Компоненты
  COMPONENTS: '/api/components',
  COMPONENT_BY_ARTICLE: (article) => `/api/components/${article}`,
  
  // Конфигурации
  CONFIGURATIONS: '/api/configurations',
  CONFIGURATION_BY_ID: (id) => `/api/configurations/${id}`,
  
  // Правила и валидация
  RULES: '/rules',
  RULE_BY_CODE: (code) => `/rules/${code}`,
  VALIDATE: '/rules/validate',
  VALIDATION_HISTORY: '/rules/validation-history',
  RULE_STATS: '/rules/stats/overview',
  
  // Системные
  HEALTH: '/health',
  API_HEALTH: '/api/health'
};