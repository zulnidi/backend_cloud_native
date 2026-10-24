import { ApiError, createClient } from './client';
import { createServices } from './services';

const response = (status, body) =>
  Promise.resolve({
    status,
    ok: status < 400,
    json: () => (body === undefined ? Promise.reject(new Error('x')) : Promise.resolve(body)),
  });

describe('client', () => {
  it('envía el token y el cuerpo', async () => {
    const fetchImpl = vi.fn(() => response(200, { ok: 1 }));
    const { request } = createClient({
      getToken: async () => 'tk',
      baseUrl: 'http://x',
      fetchImpl,
    });
    await request('/a/', { method: 'POST', body: { n: 1 } });
    expect(fetchImpl.mock.calls[0][1].headers).toMatchObject({
      Authorization: 'Bearer tk',
      'Content-Type': 'application/json',
    });
  });
  it('errores con campos, por defecto y de red', async () => {
    const mk = (s, b) =>
      createClient({ baseUrl: 'http://x', fetchImpl: () => response(s, b) }).request('/a/');
    await expect(
      mk(400, { error: 'Datos inválidos', fields: { name: 'mal' } }),
    ).rejects.toMatchObject({ fields: { name: 'mal' }, status: 400 });
    await expect(mk(429, {})).rejects.toThrow(/Demasiadas/);
    await expect(mk(500, undefined)).rejects.toThrow('Error del servidor');
    await expect(
      createClient({
        baseUrl: 'http://x',
        fetchImpl: () => Promise.reject(new TypeError()),
      }).request('/a/'),
    ).rejects.toBeInstanceOf(ApiError);
  });
  it('204 devuelve null y 401 con token llama onUnauthorized', async () => {
    expect(
      await createClient({
        baseUrl: 'http://x',
        fetchImpl: () => Promise.resolve({ status: 204, ok: true }),
      }).request('/a/'),
    ).toBeNull();
    const onUnauthorized = vi.fn();
    const { request } = createClient({
      getToken: async () => 't',
      onUnauthorized,
      baseUrl: 'http://x',
      fetchImpl: () => response(401, { error: 'x' }),
    });
    await expect(request('/a/')).rejects.toThrow();
    expect(onUnauthorized).toHaveBeenCalled();
  });
});

describe('services', () => {
  it('arma las rutas y el filtro por estado', async () => {
    const request = vi.fn(async () => []);
    const s = createServices({ request });
    await s.companies.list();
    await s.materials.list('reserved');
    await s.materials.update('m1', { status: 'reserved' });
    await s.companies.remove('c1');
    expect(request.mock.calls.map((c) => c[0])).toEqual([
      '/companies/',
      '/materials/?status=reserved',
      '/materials/m1/',
      '/companies/c1/',
    ]);
  });
});
