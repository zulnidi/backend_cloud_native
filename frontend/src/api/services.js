function resource(request, path) {
  return {
    list: (query = '') => request(`${path}/${query}`),
    create: (data) => request(`${path}/`, { method: 'POST', body: data }),
    update: (id, data) => request(`${path}/${id}/`, { method: 'PATCH', body: data }),
    remove: (id) => request(`${path}/${id}/`, { method: 'DELETE' }),
  };
}

/** Servicios de la API. Reciben el cliente para poder probarse sin red. */
export function createServices({ request }) {
  const materials = resource(request, '/materials');
  return {
    companies: resource(request, '/companies'),
    materials: {
      ...materials,
      list: (status) => materials.list(status ? `?status=${encodeURIComponent(status)}` : ''),
    },
  };
}
