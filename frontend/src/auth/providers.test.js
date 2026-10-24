import {
  createAuthProvider,
  createDevAuth,
  createFirebaseAuth,
  friendlyAuthError,
} from './providers';

const fake = () => {
  const data = {};
  return {
    getItem: (k) => data[k] ?? null,
    setItem: (k, v) => (data[k] = v),
    removeItem: (k) => delete data[k],
  };
};

describe('modo dev', () => {
  it('inicia y cierra sesión, emite cambios y genera un token dev', async () => {
    const auth = createDevAuth(fake());
    const seen = [];
    const off = auth.subscribe((u) => seen.push(u));
    expect(await auth.getToken()).toBeNull();
    await auth.signIn(' Ana@Mail.com ');
    expect(await auth.getToken()).toBe('dev:ana-mail-com:ana@mail.com');
    await auth.signOut();
    off();
    await auth.signIn('otra@mail.com');
    expect(seen.map((u) => u?.email ?? null)).toEqual([null, 'ana@mail.com', null]);
  });
  it('tolera almacenamiento corrupto', async () => {
    const storage = fake();
    storage.setItem('ecored.dev-user', '{no json');
    expect(await createDevAuth(storage).getToken()).toBeNull();
  });
});

describe('createAuthProvider', () => {
  it('elige el proveedor según VITE_AUTH_MODE', () => {
    expect(createAuthProvider({ VITE_AUTH_MODE: 'dev' }).mode).toBe('dev');
    expect(createAuthProvider({ VITE_AUTH_MODE: 'firebase' }).mode).toBe('firebase');
  });
});

describe('friendlyAuthError', () => {
  it('traduce códigos conocidos y conserva el mensaje de otros', () => {
    expect(friendlyAuthError({ code: 'auth/invalid-credential' })).toMatch(/incorrectos/);
    expect(friendlyAuthError({ code: 'auth/email-already-in-use' })).toMatch(/registrado/);
    expect(friendlyAuthError({ message: 'boom' })).toBe('boom');
    expect(friendlyAuthError(undefined)).toBe('No se pudo autenticar');
  });
});

describe('firebase (SDK simulado)', () => {
  it('delega en el SDK y expone el token del usuario actual', async () => {
    const currentUser = { uid: 'u1', email: 'a@b.co', getIdToken: vi.fn(async () => 'id-token') };
    const auth = { currentUser: null };
    const sdk = {
      getAuth: vi.fn(() => auth),
      signInWithEmailAndPassword: vi.fn(async () => {
        auth.currentUser = currentUser;
      }),
      createUserWithEmailAndPassword: vi.fn(async () => {}),
      signOut: vi.fn(async () => {
        auth.currentUser = null;
      }),
      onAuthStateChanged: vi.fn((_a, cb) => {
        cb(currentUser);
        return () => {};
      }),
    };
    vi.resetModules();
    vi.doMock('firebase/app', () => ({ initializeApp: vi.fn(() => ({})) }));
    vi.doMock('firebase/auth', () => sdk);
    const { createFirebaseAuth: create } = await import('./providers');
    const provider = create({ apiKey: 'x' });
    expect(await provider.getToken()).toBeNull();
    await provider.signIn('a@b.co', 'secreto1');
    expect(sdk.signInWithEmailAndPassword).toHaveBeenCalledWith(auth, 'a@b.co', 'secreto1');
    expect(await provider.getToken()).toBe('id-token');
    await provider.signUp('n@b.co', 'secreto1');
    expect(sdk.createUserWithEmailAndPassword).toHaveBeenCalled();
    const users = [];
    provider.subscribe((u) => users.push(u));
    await vi.waitFor(() => expect(users).toEqual([{ uid: 'u1', email: 'a@b.co' }]));
    await provider.signOut();
    expect(await provider.getToken()).toBeNull();
    vi.doUnmock('firebase/app');
    vi.doUnmock('firebase/auth');
  });
  it('createFirebaseAuth existe y es función', () => {
    expect(typeof createFirebaseAuth).toBe('function');
  });
});
