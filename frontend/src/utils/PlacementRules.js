// frontend/src/utils/PlacementRules.js
class PlacementRules {
  constructor(enclosure) {
    this.enclosure = enclosure;
    this.installedComponents = [];
  }
  
  setInstalledComponents(components) {
    this.installedComponents = components;
  }
  
  // Основной метод проверки
  validatePlacement(component, position) {
    const rules = this.getRulesForComponent(component);
    const errors = [];
    
    // Проверка требований
    if (rules.requires) {
      const hasRequired = this.installedComponents.some(installed => 
        rules.requires.includes(installed.component.component_type)
      );
      
      if (!hasRequired) {
        errors.push({
          code: 'REQUIRES_MISSING',
          message: rules.messages?.requires || `Требуется: ${rules.requires.join(', ')}`,
          fixHint: rules.fixHint || `Установите ${rules.requires.join(' или ')}`
        });
      }
    }
    
    // Проверка позиции
    if (rules.position) {
      errors.push(...this.validatePosition(component, position, rules.position));
    }
    
    // Проверка совместимости
    if (rules.compatibleWith) {
      errors.push(...this.validateCompatibility(component));
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings: this.getWarnings(component, position)
    };
  }
  
  // Визуальные подсказки
  getVisualHints(component) {
    const rules = this.getRulesForComponent(component);
    const hints = [];
    
    if (rules.requires) {
      const missing = rules.requires.filter(reqType => 
        !this.installedComponents.some(c => c.component.component_type === reqType)
      );
      
      if (missing.length > 0) {
        hints.push({
          type: 'REQUIREMENT',
          message: `Для установки ${component.name} требуется:`,
          items: missing.map(type => ({
            type,
            name: this.getComponentTypeName(type),
            action: `Установить ${this.getComponentTypeName(type)}`
          }))
        });
      }
    }
    
    return hints;
  }
  
  // Пример правил для конкретных компонентов
  getRulesForComponent(component) {
    const rules = {
      // Автоматический выключатель
      circuit_breaker: {
        requires: ['din_rail'],
        messages: {
          requires: 'Сначала установите DIN-рейку',
          position: 'Должен быть установлен на DIN-рейке'
        },
        position: {
          type: 'ON_RAIL',
          railType: 'din_rail',
          gridSize: 18,
          height: 90
        },
        fixHint: 'Перетащите компонент на установленную DIN-рейку',
        visualHint: {
          color: '#ff9800',
          icon: '⚡'
        }
      },
      
      // DIN-рейка
      din_rail: {
        requires: ['mounting_panel', 'enclosure'],
        messages: {
          requires: 'Сначала установите монтажную панель в шкаф',
          position: 'Должна быть установлена горизонтально'
        },
        position: {
          type: 'HORIZONTAL',
          minHeight: 100,
          maxHeight: 1800,
          spacing: 125
        }
      },
      
      // Монтажная панель
      mounting_panel: {
        requires: ['enclosure'],
        messages: {
          requires: 'Выберите шкаф для установки',
          position: 'Должна быть установлена вертикально'
        },
        position: {
          type: 'VERTICAL',
          mountingHoles: {
            spacing: 25,
            diameter: 5
          }
        }
      }
    };
    
    return rules[component.component_type] || {};
  }
  
  // Автоматическая привязка к правильному месту
  getSnapPosition(component, currentPosition) {
    const rules = this.getRulesForComponent(component);
    
    if (rules.requires) {
      // Ищем подходящую позицию рядом с требуемым компонентом
      const requiredComponent = this.installedComponents.find(c => 
        rules.requires.includes(c.component.component_type)
      );
      
      if (requiredComponent) {
        return this.calculateSnapPosition(component, requiredComponent, rules);
      }
    }
    
    return currentPosition;
  }
  
  // Вспомогательные методы
  calculateSnapPosition(component, targetComponent, rules) {
    // Используем позицию targetComponent
    const currentPosition = targetComponent.position;
    
    // Логика автоматической привязки
    switch (rules.position?.type) {
      case 'ON_RAIL':
        return {
          x: this.snapToGrid(currentPosition.x, rules.position.gridSize || 18),
          y: currentPosition.y,
          rotation: 0
        };
        
      case 'HORIZONTAL':
        return {
          x: currentPosition.x,
          y: this.findNextRailPosition(currentPosition.y, rules.position.spacing),
          rotation: 0
        };
        
      default:
        return currentPosition;
    }
  }
  
  snapToGrid(value, gridSize) {
    return Math.round(value / gridSize) * gridSize;
  }
  
  findNextRailPosition(currentY, spacing) {
    // Находим следующую свободную позицию для DIN-рейки
    const existingRails = this.installedComponents
      .filter(c => c.component.component_type === 'din_rail')
      .map(c => c.position.y)
      .sort((a, b) => a - b);
    
    let nextY = 200; // Начальная позиция
    
    for (const railY of existingRails) {
      if (Math.abs(railY - nextY) < spacing) {
        nextY = railY + spacing;
      }
    }
    
    return nextY;
  }
  
  // Валидация позиции (заглушка - нужно реализовать)
  validatePosition(component, position, positionRules) {
    const errors = [];
    
    // Базовые проверки
    if (position.x < 0 || position.x > (this.enclosure?.width || 600)) {
      errors.push({
        code: 'OUT_OF_BOUNDS_X',
        message: 'Компонент выходит за границы шкафа по ширине',
        fixHint: 'Переместите компонент внутрь шкафа'
      });
    }
    
    if (position.y < 0 || position.y > (this.enclosure?.height || 1800)) {
      errors.push({
        code: 'OUT_OF_BOUNDS_Y',
        message: 'Компонент выходит за границы шкафа по высоте',
        fixHint: 'Переместите компонент внутрь шкафа'
      });
    }
    
    // Проверка наложения с другими компонентами
    const collisions = this.checkCollisions(component, position);
    if (collisions.length > 0) {
      errors.push({
        code: 'COLLISION',
        message: `Компонент пересекается с: ${collisions.map(c => c.component.name).join(', ')}`,
        fixHint: 'Переместите компонент в свободное место'
      });
    }
    
    return errors;
  }
  
  // Проверка совместимости (заглушка)
  validateCompatibility(component) {
    return []; // TODO: Реализовать проверку совместимости
  }
  
  // Получение предупреждений (заглушка)
  getWarnings(component, position) {
    return []; // TODO: Реализовать предупреждения
  }
  
  // Проверка коллизий
  checkCollisions(component, position) {
    const collisions = [];
    const componentWidth = component.width_mm || 54;
    const componentHeight = component.height_mm || 90;
    
    for (const installed of this.installedComponents) {
      const installedWidth = installed.component.width_mm || 54;
      const installedHeight = installed.component.height_mm || 90;
      
      // Простая проверка пересечения прямоугольников
      const isColliding = 
        position.x < installed.position.x + installedWidth &&
        position.x + componentWidth > installed.position.x &&
        position.y < installed.position.y + installedHeight &&
        position.y + componentHeight > installed.position.y;
      
      if (isColliding) {
        collisions.push(installed);
      }
    }
    
    return collisions;
  }
  
  // Получение имени типа компонента
  getComponentTypeName(type) {
    const names = {
      'circuit_breaker': 'Автоматический выключатель',
      'rcd': 'УЗО',
      'contactor': 'Контактор',
      'relay': 'Реле',
      'terminal': 'Клеммник',
      'din_rail': 'DIN-рейка',
      'mounting_panel': 'Монтажная панель',
      'enclosure': 'Шкаф'
    };
    
    return names[type] || type;
  }
  
  // Получение всех правил (для отображения в UI)
  getRules() {
    return [
      {
        id: 'circuit_breaker',
        name: 'Автоматические выключатели',
        description: 'Устанавливаются на DIN-рейку',
        icon: 'circuit_breaker'
      },
      {
        id: 'din_rail',
        name: 'DIN-рейки',
        description: 'Устанавливаются на монтажные панели',
        icon: 'din_rail'
      },
      {
        id: 'mounting_panel',
        name: 'Монтажные панели',
        description: 'Устанавливаются в шкаф',
        icon: 'mounting_panel'
      }
    ];
  }
}

export default PlacementRules;