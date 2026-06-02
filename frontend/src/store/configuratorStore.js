// frontend/src/store/configuratorStore.js
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useConfiguratorStore = create(
  persist(
    (set, get) => ({
      // Текущая сборка (установка)
      currentAssembly: null,
      
      // Текущий редактируемый шкаф
      currentCabinet: null,
      
      // Прогресс мастера для текущего шкафа
      wizardState: {
        currentStep: 'cabinet_selection',
	selectedShellType: null,
        steps: [
          { id: 'cabinet_selection', label: 'Выбор шкафа', completed: false },
          { id: 'ip_roof', label: 'IP и крыша', completed: false },
          { id: 'door', label: 'Дверь', completed: false },
          { id: 'back_wall', label: 'Задняя стенка', completed: false },
          { id: 'cable_flanges', label: 'Кабельные фланцы', completed: false },
          { id: 'base', label: 'Цоколь', completed: false },
          { id: 'side_walls', label: 'Боковые стенки', completed: false },
          { id: 'lifting_lugs', label: 'Рым-болты', completed: false },
          { id: 'frame_completed', label: 'Каркас готов', completed: false }
        ],
        // Выбранные компоненты на каждом шаге
        selectedComponents: {
          base_cabinet: null,
          ip_rating: null,
          overlay_roof: null,
          canopy_roof: null,
          door: null,
          back_wall: null,
          cable_flanges: [],
          base: null,
          side_walls: null,
          lifting_lugs: []
        },
        nominalCurrent: null,
        serviceType: 'single_sided'
      },
      
      // 2D компоновка текущего шкафа
      cabinetLayout: {
        components: [], // массив {componentId, x, y, width, height}
        viewport: { width: 600, height: 2000, scale: 0.5 }
      },
      
      // Действия
      setCurrentCabinet: (cabinet) => set({ currentCabinet: cabinet }),
      
      updateWizardStep: (stepData) => set((state) => ({
        wizardState: {
          ...state.wizardState,
          ...stepData,
          // Сохраняем selectedShellType если он передан
          ...(stepData.selectedShellType && {
            selectedShellType: stepData.selectedShellType
          })
      }
    })),

       // Новая функция для обновления опций двери
      updateDoorOptions: (options) => set((state) => ({
        wizardState: {
          ...state.wizardState,
          doorOptions: {
            ...state.wizardState.doorOptions,
            ...options
          }
        }
      })),
      
      addComponentToWizard: (step, componentId) => set((state) => {
        const selectedComponents = { ...state.wizardState.selectedComponents };
        if (Array.isArray(selectedComponents[step])) {
          selectedComponents[step].push(componentId);
        } else {
          selectedComponents[step] = componentId;
        }
        return {
          wizardState: {
            ...state.wizardState,
            selectedComponents
          }
        };
      }),
      
      addToLayout: (component) => set((state) => ({
        cabinetLayout: {
          ...state.cabinetLayout,
          components: [...state.cabinetLayout.components, component]
        }
      })),
      
      clearConfigurator: () => set({
        currentCabinet: null,
        wizardState: {
          currentStep: 'cabinet_selection',
          steps: get().wizardState.steps.map(s => ({ ...s, completed: false })),
          selectedComponents: {
            base_cabinet: null,
            ip_rating: null,
            overlay_roof: null,
            canopy_roof: null,
            door: null,
            back_wall: null,
            cable_flanges: [],
            base: null,
            side_walls: null,
            lifting_lugs: []
          },
          nominalCurrent: null,
          serviceType: 'single_sided'
        },
        cabinetLayout: {
          components: [],
          viewport: { width: 600, height: 2000, scale: 0.5 }
        }
      })
    }),
    {
      name: 'cabinet-configurator-storage',
      partialize: (state) => ({ 
        currentCabinet: state.currentCabinet,
        wizardState: state.wizardState 
      })
    }
  )
);