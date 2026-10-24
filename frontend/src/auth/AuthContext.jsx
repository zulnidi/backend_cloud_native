import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createClient } from '../api/client';
import { createServices } from '../api/services';
import { friendlyAuthError } from './providers';

const AuthContext = createContext(null);

/** Sesión + servicios de API. Recibe el proveedor de autenticación (y un fetch opcional para pruebas). */
export function AuthProvider({ provider, fetchImpl, children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(
    () =>
      provider.subscribe((u) => {
        setUser(u);
        setReady(true);
      }),
    [provider],
  );

  const services = useMemo(
    () =>
      createServices(
        createClient({
          getToken: provider.getToken,
          onUnauthorized: () => provider.signOut(),
          fetchImpl,
        }),
      ),
    [provider, fetchImpl],
  );

  const value = useMemo(() => {
    const wrap =
      (fn) =>
      async (...args) => {
        try {
          await fn(...args);
        } catch (err) {
          throw new Error(friendlyAuthError(err));
        }
      };
    return {
      user,
      ready,
      services,
      mode: provider.mode,
      signIn: wrap(provider.signIn),
      signUp: wrap(provider.signUp),
      signOut: provider.signOut,
    };
  }, [user, ready, services, provider]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
