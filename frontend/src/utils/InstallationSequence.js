// utils/InstallationSequence.js
class InstallationSequence {
  constructor(enclosureType = 'SHCH70') {
    this.enclosureType = enclosureType;
    this.sequence = this.getSequenceForType(enclosureType);
    this.currentStepIndex = 0;
    this.completedSteps = new Set();
  }
  
  getSequenceForType(type) {
    // Базовая последовательность для шкафов ЩО-70
    const sequences = {
      'SHCH70': [
        {
          id: 1,
          name: 'Вертикальные стойки',
          description: 'Установите вертикальные стойки по бокам шкафа',
          componentTypes: ['structural'],
          minCount: 2,
          maxCount: 4,
          positionRules: {
            x: [0, 'end'], // от начала до конца
            y: [0, 'end'], // по всей высоте
            spacing: 300 // расстояние между стойками
          }
        },
        {
          id: 2,
          name: 'Монтажные панели',
          description: 'Установите монтажные панели на стойки',
          componentTypes: ['mounting'],
          requires: [1], // требует завершения шага 1
          positionRules: {
            attachTo: 'structural', // крепится к стойкам
            orientation: 'horizontal',
            heightStep: 25 // шаг по высоте
          }
        },
        {
          id: 3,
          name: 'DIN-рейки',
          description: 'Установите DIN-рейки на панели',
          componentTypes: ['accessory'],
          requires: [2], // требует панелей
          positionRules: {
            attachTo: 'mounting',
            spacing: 125 // расстояние между рейками
          }
        },
        {
          id: 4,
          name: 'Оборудование',
          description: 'Установите автоматические выключатели и другое оборудование',
          componentTypes: ['functional'],
          requires: [3], // требует реек
          positionRules: {
            attachTo: 'accessory',
            moduleWidth: 18 // ширина модуля
          }
        }
      ]
    };
    
    return sequences[type] || sequences['SHCH70'];
  }
  
  getCurrentStep() {
    return this.sequence[this.currentStepIndex];
  }
  
  canProceedToStep(stepId) {
    const step = this.sequence.find(s => s.id === stepId);
    if (!step) return false;
    
    // Проверяем требования
    if (step.requires) {
      return step.requires.every(reqId => this.completedSteps.has(reqId));
    }
    
    return true;
  }
  
  completeStep(stepId) {
    if (this.canProceedToStep(stepId)) {
      this.completedSteps.add(stepId);
      
      // Переходим к следующему шагу если текущий завершен
      const currentStepIndex = this.sequence.findIndex(s => s.id === stepId);
      if (currentStepIndex >= this.currentStepIndex) {
        this.currentStepIndex = currentStepIndex + 1;
      }
      
      return true;
    }
    return false;
  }
  
  getProgress() {
    const total = this.sequence.length;
    const completed = this.completedSteps.size;
    return {
      percentage: Math.round((completed / total) * 100),
      completed,
      total,
      currentStep: this.getCurrentStep()
    };
  }
  
  // Проверка можно ли установить компонент на текущем шаге
  canInstallComponent(component) {
    const currentStep = this.getCurrentStep();
    if (!currentStep) return false;
    
    // Проверяем тип компонента
    if (!currentStep.componentTypes.includes(component.component_type)) {
      return {
        allowed: false,
        reason: `На шаге "${currentStep.name}" можно устанавливать только: ${currentStep.componentTypes.join(', ')}`
      };
    }
    
    return { allowed: true };
  }
}

export default InstallationSequence;