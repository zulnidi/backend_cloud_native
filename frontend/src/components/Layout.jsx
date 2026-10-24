import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function Layout() {
  const { user, signOut } = useAuth();
  return (
    <>
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>
      <header className="topbar">
        <span className="brand">🌱 EcoRed</span>
        <nav aria-label="Principal">
          <NavLink to="/" end>
            Mis empresas
          </NavLink>
          <NavLink to="/materiales">Materiales</NavLink>
        </nav>
        <div className="who">
          <span>{user.email}</span>
          <button type="button" className="btn btn-ghost" onClick={signOut}>
            Salir
          </button>
        </div>
      </header>
      <main id="contenido" className="container">
        <Outlet />
      </main>
    </>
  );
}
