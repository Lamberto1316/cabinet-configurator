import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import AssembliesPage from './pages/AssembliesPage';
import AssemblyWorkspace from './components/AssemblyWorkspace/AssemblyWorkspace';

function App() {
  return (
    <Router>
      <Routes>
        {/* Редирект с главной на список сборок */}
        <Route path="/" element={<Navigate to="/assemblies" replace />} />
        
        {/* Страница со списком сборок */}
        <Route path="/assemblies" element={<AssembliesPage />} />
        
        {/* Рабочая область конкретной сборки */}
        <Route path="/assembly/:id" element={<AssemblyWorkspace />} />
        
        {/* Запасной маршрут для старых ссылок */}
        <Route path="/assemblies/:id" element={<AssemblyWorkspace />} />
        
        {/* 404 страница */}
        <Route path="*" element={<div>Страница не найдена</div>} />
      </Routes>
    </Router>
  );
}

export default App;