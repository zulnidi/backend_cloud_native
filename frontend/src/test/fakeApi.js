/** API falsa en memoria con las mismas reglas básicas del backend. */
export function createFakeApi({ companies = [], materials = [] } = {}) {
  const state = { companies, materials, calls: [] };
  const json = (status, body) =>
    Promise.resolve({ status, ok: status < 400, json: () => Promise.resolve(body) });
  const gone = () => Promise.resolve({ status: 204, ok: true });
  let seq = 100;

  async function fetchImpl(url, { method = 'GET', body, headers } = {}) {
    const u = new URL(url);
    const path = u.pathname.replace('/api', '');
    const data = body ? JSON.parse(body) : undefined;
    state.calls.push({ method, path, data, auth: headers?.Authorization });
    if (path === '/companies/' && method === 'GET') return json(200, state.companies);
    if (path === '/companies/' && method === 'POST') {
      if (data.name === 'Duplicada')
        return json(400, {
          error: 'Datos inválidos',
          fields: { name: 'Ya existe una empresa con ese nombre' },
        });
      const c = { id: `c${seq++}`, owner_uid: 'u', ...data };
      state.companies.push(c);
      return json(201, c);
    }
    const company = path.match(/^\/companies\/(\w+)\/$/);
    if (company && method === 'DELETE') {
      state.companies = state.companies.filter((c) => c.id !== company[1]);
      return gone();
    }
    if (path === '/materials/' && method === 'GET') {
      const status = u.searchParams.get('status');
      return json(
        200,
        state.materials.filter((m) => !status || m.status === status),
      );
    }
    if (path === '/materials/' && method === 'POST') {
      const m = { id: `m${seq++}`, status: 'available', ...data };
      state.materials.push(m);
      return json(201, m);
    }
    const material = path.match(/^\/materials\/(\w+)\/$/);
    if (material) {
      const i = state.materials.findIndex((m) => m.id === material[1]);
      if (method === 'PATCH') {
        state.materials[i] = { ...state.materials[i], ...data };
        return json(200, state.materials[i]);
      }
      if (method === 'DELETE') {
        state.materials.splice(i, 1);
        return gone();
      }
    }
    return json(404, { error: 'No encontrado' });
  }
  return { fetchImpl, state };
}

export const company = (extra = {}) => ({
  id: 'c1',
  owner_uid: 'u',
  name: 'EcoRed Demo',
  nit: '900000001',
  city: 'Bogotá',
  sector: 'Manufactura',
  ...extra,
});
export const material = (extra = {}) => ({
  id: 'm1',
  company_id: 'c1',
  material_type: 'Cartón',
  quantity: 80,
  unit: 'kg',
  location: 'Bogotá',
  status: 'available',
  ...extra,
});
