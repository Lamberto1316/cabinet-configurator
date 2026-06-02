// frontend/src/components/InstallationWizard/InstallationWizard.jsx
import React from 'react';
import InstallationSequence from '../../utils/InstallationSequence';
import './InstallationWizard.css';

const InstallationWizard = ({ enclosureType, onStepChange }) => {
  const [sequence, setSequence] = React.useState(() => 
    new InstallationSequence(enclosureType)
  );
  const [progress, setProgress] = React.useState(sequence.getProgress());

  const handleStepClick = (step) => {
    if (sequence.canProceedToStep(step.id)) {
      sequence.completeStep(step.id);
      setProgress(sequence.getProgress());
      onStepChange?.(step);
    }
  };

  const handleReset = () => {
    const newSeq = new InstallationSequence(enclosureType);
    setSequence(newSeq);
    setProgress(newSeq.getProgress());
  };

  return (
    <div className="installation-wizard">
      <div className="wizard-header">
        <h3>Последовательность монтажа</h3>
        <div className="progress-bar">
          <div 
            className="progress-fill" 
            style={{ width: `${progress.percentage}%` }}
          />
          <span className="progress-text">
            {progress.completed}/{progress.total} шагов
          </span>
        </div>
        <button className="reset-btn" onClick={handleReset}>
          Сбросить
        </button>
      </div>

      <div className="steps-container">
        {sequence.sequence && sequence.sequence.map((step, index) => {
          const isCompleted = sequence.completedSteps && sequence.completedSteps.has(step.id);
          const isCurrent = step.id === (progress.currentStep?.id || 1);
          const isLocked = !sequence.canProceedToStep(step.id);
          
          return (
            <div 
              key={step.id || index}
              className={`step-item ${isCompleted ? 'completed' : ''} 
                          ${isCurrent ? 'current' : ''} 
                          ${isLocked ? 'locked' : ''}`}
              onClick={() => !isLocked && handleStepClick(step)}
            >
              <div className="step-indicator">
                <div className="step-number">{index + 1}</div>
                <div className="step-status">
                  {isCompleted ? '✓' : isCurrent ? '→' : '○'}
                </div>
              </div>
              
              <div className="step-content">
                <h4 className="step-title">{step.name || `Шаг ${index + 1}`}</h4>
                <p className="step-description">{step.description || 'Описание шага'}</p>
                
                {step.requires && Array.isArray(step.requires) && step.requires.length > 0 && (
                  <div className="step-requirements">
                    <small>
                      Требует завершения: шаги {step.requires.join(', ')}
                    </small>
                  </div>
                )}
                
                <div className="step-details">
                  {step.componentTypes && Array.isArray(step.componentTypes) && step.componentTypes.length > 0 && (
                    <div className="detail-item">
                      <span className="detail-label">Типы компонентов:</span>
                      <span className="detail-value">
                        {step.componentTypes.join(', ')}
                      </span>
                    </div>
                  )}
                  
                  {step.minCount && (
                    <div className="detail-item">
                      <span className="detail-label">Минимум:</span>
                      <span className="detail-value">{step.minCount} шт.</span>
                    </div>
                  )}
                </div>
              </div>
              
              {isLocked && (
                <div className="step-lock">
                  <span className="lock-icon">🔒</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
      
      {progress.currentStep && (
        <div className="current-step-hint">
          <strong>Текущий шаг:</strong> {progress.currentStep.name || 'Шаг'}
          <br />
          <small>{progress.currentStep.description || 'Описание текущего шага'}</small>
        </div>
      )}
    </div>
  );
};

export default InstallationWizard;