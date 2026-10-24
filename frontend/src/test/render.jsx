import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { AuthProvider } from '../auth/AuthContext';
import { createDevAuth } from '../auth/providers';

/** Renderiza la app con el modo dev; `signedIn` deja la sesión iniciada. */
export function renderApp(route, fetchImpl, { signedIn = true, provider } = {}) {
  const auth = provider || createDevAuth();
  if (signedIn && !provider)
    localStorage.setItem(
      'ecored.dev-user',
      JSON.stringify({ uid: 'ana-mail-com', email: 'ana@mail.com' }),
    );
  return {
    auth,
    ...render(
      <MemoryRouter initialEntries={[route]}>
        <AuthProvider provider={auth} fetchImpl={fetchImpl}>
          <App />
        </AuthProvider>
      </MemoryRouter>,
    ),
  };
}
