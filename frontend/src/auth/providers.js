/**
 * Proveedores de autenticación con la misma interfaz:
 *   { signIn, signUp, signOut, getToken, subscribe(cb) -> unsubscribe }
 * El resto de la app no sabe si usa Firebase o el modo de desarrollo.
 */

const DEV_KEY = 'ecored.dev-user';

/** Modo desarrollo: sin Firebase. El backend debe correr con ECORED_AUTH=dev y DEBUG=True. */
export function createDevAuth(storage = globalThis.localStorage) {
  const listeners = new Set();
  const read = () => {
    try {
      return JSON.parse(storage.getItem(DEV_KEY));
    } catch {
      return null;
    }
  };
  const emit = () => listeners.forEach((cb) => cb(read()));
  const enter = async (email) => {
    const clean = email.trim().toLowerCase();
    storage.setItem(
      DEV_KEY,
      JSON.stringify({ uid: clean.replace(/[^a-z0-9]/g, '-'), email: clean }),
    );
    emit();
  };
  return {
    mode: 'dev',
    signIn: (email) => enter(email),
    signUp: (email) => enter(email),
    signOut: async () => {
      storage.removeItem(DEV_KEY);
      emit();
    },
    getToken: async () => {
      const user = read();
      return user ? `dev:${user.uid}:${user.email}` : null;
    },
    subscribe(cb) {
      listeners.add(cb);
      cb(read());
      return () => listeners.delete(cb);
    },
  };
}

/** Firebase Authentication (correo y contraseña). El SDK se carga solo si se usa este modo. */
export function createFirebaseAuth(config) {
  let ready;
  const load = () => {
    ready ||= (async () => {
      const [{ initializeApp }, fb] = await Promise.all([
        import('firebase/app'),
        import('firebase/auth'),
      ]);
      return { auth: fb.getAuth(initializeApp(config)), fb };
    })();
    return ready;
  };
  const toUser = (u) => (u ? { uid: u.uid, email: u.email } : null);
  return {
    mode: 'firebase',
    signIn: async (email, password) => {
      const { auth, fb } = await load();
      await fb.signInWithEmailAndPassword(auth, email, password);
    },
    signUp: async (email, password) => {
      const { auth, fb } = await load();
      await fb.createUserWithEmailAndPassword(auth, email, password);
    },
    signOut: async () => {
      const { auth, fb } = await load();
      await fb.signOut(auth);
    },
    getToken: async () => {
      const { auth } = await load();
      return auth.currentUser ? auth.currentUser.getIdToken() : null;
    },
    subscribe(cb) {
      let off = () => {};
      load().then(({ auth, fb }) => {
        off = fb.onAuthStateChanged(auth, (u) => cb(toUser(u)));
      });
      return () => off();
    },
  };
}

/** Traduce los códigos de error de Firebase a mensajes en español. */
export function friendlyAuthError(error) {
  const map = {
    'auth/invalid-credential': 'Correo o contraseña incorrectos',
    'auth/user-not-found': 'Correo o contraseña incorrectos',
    'auth/wrong-password': 'Correo o contraseña incorrectos',
    'auth/email-already-in-use': 'Ese correo ya está registrado',
    'auth/weak-password': 'La contraseña es demasiado débil',
    'auth/too-many-requests': 'Demasiados intentos. Intenta más tarde',
    'auth/network-request-failed': 'No hay conexión con Firebase',
  };
  return map[error?.code] || error?.message || 'No se pudo autenticar';
}

export function createAuthProvider(env = import.meta.env) {
  if (env.VITE_AUTH_MODE === 'dev') return createDevAuth();
  return createFirebaseAuth({
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  });
}
