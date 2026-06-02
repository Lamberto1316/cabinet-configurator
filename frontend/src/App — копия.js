import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import AssembliesPage from './pages/AssembliesPage';
import AssemblyWorkspace from './components/AssemblyWorkspace/AssemblyWorkspace';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<AssembliesPage />} />
        <Route path="/assemblies" element={<AssembliesPage />} />
        <Route path="/assembly/:id" element={<AssemblyWorkspace />} />
      </Routes>
    </Router>
  );
}

export default App;