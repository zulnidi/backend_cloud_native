const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

export class ApiError extends Error {
  constructor(message, status, fields = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

const DEFAULT_MESSAGES = {
  401: 'Tu sesión no es válida. Inicia sesión de nuevo.',
  403: 'No tienes permiso para hacer esto.',
  404: 'No se encontró el recurso.',
  429: 'Demasiadas peticiones. Espera un momento.',
};

/** Cliente HTTP mínimo: añade el token de Firebase, serializa JSON y normaliza errores. */
export function createClient({
  getToken = async () => null,
  onUnauthorized = () => {},
  baseUrl = API_URL,
  fetchImpl,
} = {}) {
  async function request(path, { method = 'GET', body } = {}) {
    const headers = { Accept: 'application/json' };
    const token = await getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    let response;
    try {
      response = await (fetchImpl || globalThis.fetch)(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError('No se pudo conectar con el servidor', 0);
    }
    if (response.status === 204) return null;
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      if (response.status === 401 && token) onUnauthorized();
      throw new ApiError(
        data?.error || DEFAULT_MESSAGES[response.status] || 'Error del servidor',
        response.status,
        data?.fields || {},
      );
    }
    return data;
  }
  return { request };
}
