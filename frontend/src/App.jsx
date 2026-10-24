import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import CompaniesPage from './pages/CompaniesPage';
import LoginPage from './pages/LoginPage';
import MaterialsPage from './pages/MaterialsPage';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<CompaniesPage />} />
        <Route path="/materiales" element={<MaterialsPage />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
