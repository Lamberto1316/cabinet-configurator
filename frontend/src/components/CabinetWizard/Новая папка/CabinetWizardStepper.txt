// frontend/src/components/CabinetWizard/CabinetWizardStepper.jsx
import React, { useState, useEffect } from 'react';
import {
  Box,
  Stepper,
  Step,
  StepLabel,
  Button,
  Typography,
  Paper,
  Container,
  CircularProgress,
  Alert
} from '@mui/material';
import { useConfiguratorStore } from '../../store/configuratorStore';

// ===== ИМПОРТ ВСЕХ КОМПОНЕНТОВ ШАГОВ =====
import WizardStepCabinetSelection from './WizardStepCabinetSelection';
import WizardStepIpRoof from './WizardStepIpRoof';
import WizardStepDoor from './WizardStepDoor';
import WizardStepBackWall from './WizardStepBackWall';
import WizardStepSideWalls from './WizardStepSideWalls';
import WizardStepCableFlanges from './WizardStepCableFlanges';
import WizardStepLiftingLugs from './WizardStepLiftingLugs';
import WizardStepBase from './WizardStepBase';
import WizardStepFrameCompleted from './WizardStepFrameCompleted';

// Массив шагов с компонентами (ВАЖНО: все должны быть определены!)
const steps = [
  {
    label: 'Тип оболочки',
    description: 'Выбор типа шкафа и модели',
    component: WizardStepCabinetSelection
  },
  {
    label: 'IP и Крыша',
    description: 'Степень защиты и тип крыши',
    component: WizardStepIpRoof
  },
  {
    label: 'Дверь',
    description: 'Выбор двери и фурнитуры',
    component: WizardStepDoor
  },
  {
    label: 'Задняя стенка',
    description: 'Тип задней стенки',
    component: WizardStepBackWall
  },
  {
    label: 'Боковые стенки',
    description: 'Настройка боковых сторон',
    component: WizardStepSideWalls
  },
  {
    label: 'Кабельные вводы',
    description: 'Фланцы и сальники',
    component: WizardStepCableFlanges
  },
  {
    label: 'Рым-болты',
    description: 'Элементы для подъема',
    component: WizardStepLiftingLugs
  },
  {
    label: 'Цоколь',
    description: 'Основание шкафа',
    component: WizardStepBase
  },
  {
    label: 'Завершение',
    description: 'Каркас готов',
    component: WizardStepFrameCompleted
  }
];

const CabinetWizardStepper = () => {
  const { currentCabinet, wizardState, initializeWizard } = useConfiguratorStore();
  const [activeStep, setActiveStep] = useState(0);
  const [skipped, setSkipped] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const isStepOptional = (step) => {
    return step === 5 || step === 6; // Шаги 6 и 7 (кабельные вводы и рым-болты) можно пропустить
  };

  const isStepSkipped = (step) => {
    return skipped.has(step);
  };

  const handleNext = () => {
    let newSkipped = skipped;
    if (isStepSkipped(activeStep)) {
      newSkipped = new Set(newSkipped.values());
      newSkipped.delete(activeStep);
    }

    setActiveStep((prevActiveStep) => prevActiveStep + 1);
    setSkipped(newSkipped);
  };

  const handleBack = () => {
    setActiveStep((prevActiveStep) => prevActiveStep - 1);
  };

  const handleSkip = () => {
    if (!isStepOptional(activeStep)) {
      throw new Error("Этот шаг нельзя пропустить");
    }

    setActiveStep((prevActiveStep) => prevActiveStep + 1);
    setSkipped((prevSkipped) => {
      const newSkipped = new Set(prevSkipped.values());
      newSkipped.add(activeStep);
      return newSkipped;
    });
  };

  const handleReset = () => {
    setActiveStep(0);
    setSkipped(new Set());
  };

  const handleStepClick = (stepIndex) => {
    const completedSteps = wizardState.completedSteps || [];
    if (stepIndex <= completedSteps.length) {
      setActiveStep(stepIndex);
    }
  };

  // ВАЖНО: Проверяем, что компонент существует
  const currentStep = steps[activeStep];
  if (!currentStep || !currentStep.component) {
    console.error(`❌ Ошибка: шаг ${activeStep} не найден или не имеет компонента`);
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 8 }}>
        <Alert severity="error">
          <Typography variant="h6">Ошибка загрузки мастера</Typography>
          <Typography>Шаг {activeStep + 1} не может быть загружен. Пожалуйста, обновите страницу.</Typography>
        </Alert>
      </Container>
    );
  }

  const CurrentStepComponent = currentStep.component;

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '400px' }}>
        <CircularProgress />
        <Typography sx={{ ml: 2 }}>Загрузка мастера конфигурации...</Typography>
      </Box>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 8 }}>
      <Paper elevation={3} sx={{ p: { xs: 2, md: 4 }, borderRadius: 2 }}>

        {/* Заголовок и прогресс */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="h4" component="h1" gutterBottom>
            Мастер конфигурации шкафа
          </Typography>
          <Typography variant="body1" color="text.secondary">
            {currentCabinet?.name || 'Новая конфигурация'} • Шаг {activeStep + 1} из {steps.length}
          </Typography>
        </Box>

        {/* Степпер (навигация) */}
        <Stepper activeStep={activeStep} sx={{ mb: 6 }}>
          {steps.map((step, index) => {
            const stepProps = {};
            const labelProps = {};

            if (isStepOptional(index)) {
              labelProps.optional = (
                <Typography variant="caption">Опционально</Typography>
              );
            }
            if (isStepSkipped(index)) {
              stepProps.completed = false;
            }

            const isCompleted = (wizardState.completedSteps || []).includes(index);

            return (
              <Step 
                key={step.label} 
                {...stepProps}
                onClick={() => handleStepClick(index)}
                sx={{ 
                  cursor: isCompleted || index === activeStep ? 'pointer' : 'default'
                }}
              >
                <StepLabel {...labelProps}>
                  {step.label}
                  <Typography variant="caption" display="block" color="text.secondary">
                    {step.description}
                  </Typography>
                </StepLabel>
              </Step>
            );
          })}
        </Stepper>

        {/* Контент текущего шага */}
        <Box sx={{ mb: 4 }}>
          <CurrentStepComponent 
            onNext={handleNext}
            onBack={handleBack}
            onComplete={handleReset} // Для завершающего шага
          />
        </Box>

        {/* Кнопки навигации (опционально - можно убрать, если кнопки в компонентах) */}
        {activeStep < steps.length - 1 && (
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Button
              disabled={activeStep === 0}
              onClick={handleBack}
              sx={{ mr: 1 }}
            >
              Назад
            </Button>
            
            <Box>
              {isStepOptional(activeStep) && (
                <Button
                  variant="outlined"
                  onClick={handleSkip}
                  sx={{ mr: 1 }}
                >
                  Пропустить
                </Button>
              )}
              
              <Button
                variant="contained"
                onClick={handleNext}
              >
                {activeStep === steps.length - 1 ? 'Завершить' : 'Далее'}
              </Button>
            </Box>
          </Box>
        )}

        {/* Сброс после завершения */}
        {activeStep === steps.length && (
          <Box sx={{ textAlign: 'center' }}>
            <Typography sx={{ mt: 2, mb: 1 }}>
              Конфигурация завершена!
            </Typography>
            <Button onClick={handleReset}>
              Начать новую конфигурацию
            </Button>
          </Box>
        )}
      </Paper>
    </Container>
  );
};

export default CabinetWizardStepper;