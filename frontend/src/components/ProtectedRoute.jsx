import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import Layout from './Layout';

export default function ProtectedRoute() {
  const { user, ready } = useAuth();
  if (!ready) return <p className="loading">Cargando…</p>;
  return user ? <Layout /> : <Navigate to="/login" replace />;
}
