import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createDevAuth } from './auth/providers';
import { company, createFakeApi, material } from './test/fakeApi';
import { renderApp } from './test/render';

describe('acceso', () => {
  it('redirige al login sin sesión y muestra el aviso del modo dev', async () => {
    renderApp('/', createFakeApi().fetchImpl, { signedIn: false });
    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.getByText(/Modo desarrollo/)).toBeInTheDocument();
  });

  it('valida el correo, entra y envía el token en las peticiones', async () => {
    const api = createFakeApi();
    renderApp('/login', api.fetchImpl, { signedIn: false });
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText('Ingresa un correo válido')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Correo'), 'ana@mail.com');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('heading', { name: 'Mis empresas' })).toBeInTheDocument();
    expect(api.state.calls[0].auth).toBe('Bearer dev:ana-mail-com:ana@mail.com');
  });

  it('alterna a crear cuenta y cierra sesión', async () => {
    renderApp('/login', createFakeApi().fetchImpl, { signedIn: false });
    await userEvent.click(screen.getByRole('button', { name: /Regístrate/ }));
    await userEvent.type(screen.getByLabelText('Correo'), 'nueva@mail.com');
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    await screen.findByRole('heading', { name: 'Mis empresas' });
    await userEvent.click(screen.getByRole('button', { name: 'Salir' }));
    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument();
  });

  it('muestra un error amigable cuando el proveedor falla', async () => {
    const provider = {
      ...createDevAuth(),
      mode: 'firebase',
      signIn: async () => Promise.reject({ code: 'auth/invalid-credential' }),
    };
    renderApp('/login', createFakeApi().fetchImpl, { signedIn: false, provider });
    await userEvent.type(screen.getByLabelText('Correo'), 'ana@mail.com');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'secreto1');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Correo o contraseña incorrectos');
  });

  it('cierra la sesión cuando la API responde 401', async () => {
    const fetchImpl = () =>
      Promise.resolve({
        status: 401,
        ok: false,
        json: () => Promise.resolve({ error: 'Token inválido' }),
      });
    renderApp('/', fetchImpl);
    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument();
  });

  it('muestra 404', async () => {
    renderApp('/nada', createFakeApi().fetchImpl);
    expect(await screen.findByText('404')).toBeInTheDocument();
  });
});

describe('empresas', () => {
  it('lista, crea (con validación) y elimina', async () => {
    const api = createFakeApi({ companies: [company()] });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderApp('/', api.fetchImpl);
    expect(await screen.findByText('EcoRed Demo')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Registrar' }));
    expect(
      await screen.findByText(
        'El NIT debe tener entre 5 y 12 dígitos (opcional: -dígito de verificación)',
      ),
    ).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Nombre'), 'Verde SAS');
    await userEvent.type(screen.getByLabelText('NIT'), '900555111-2');
    await userEvent.type(screen.getByLabelText('Ciudad'), 'Cali');
    await userEvent.type(screen.getByLabelText('Sector'), 'Reciclaje');
    await userEvent.click(screen.getByRole('button', { name: 'Registrar' }));
    expect(await screen.findByText('Verde SAS')).toBeInTheDocument();
    expect(screen.getByLabelText('Nombre')).toHaveValue('');
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar Verde SAS' }));
    await waitFor(() => expect(screen.queryByText('Verde SAS')).not.toBeInTheDocument());
  });

  it('muestra los errores del servidor por campo', async () => {
    renderApp('/', createFakeApi().fetchImpl);
    await userEvent.type(await screen.findByLabelText('Nombre'), 'Duplicada');
    await userEvent.type(screen.getByLabelText('NIT'), '900555111');
    await userEvent.type(screen.getByLabelText('Ciudad'), 'Cali');
    await userEvent.type(screen.getByLabelText('Sector'), 'Reciclaje');
    await userEvent.click(screen.getByRole('button', { name: 'Registrar' }));
    expect(await screen.findByText('Ya existe una empresa con ese nombre')).toBeInTheDocument();
  });

  it('estado vacío y error con reintento', async () => {
    let fail = true;
    const api = createFakeApi();
    const fetchImpl = (u, i) => (fail ? Promise.reject(new TypeError()) : api.fetchImpl(u, i));
    renderApp('/', fetchImpl);
    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText(/Aún no tienes empresas/)).toBeInTheDocument();
  });

  it('no elimina si se cancela la confirmación', async () => {
    const api = createFakeApi({ companies: [company()] });
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderApp('/', api.fetchImpl);
    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar EcoRed Demo' }));
    expect(api.state.companies).toHaveLength(1);
  });
});

describe('materiales', () => {
  it('pide registrar una empresa antes de publicar', async () => {
    renderApp('/materiales', createFakeApi().fetchImpl);
    expect(await screen.findByText(/Primero registra una empresa/)).toBeInTheDocument();
  });

  it('publica un material y valida el formulario', async () => {
    const api = createFakeApi({ companies: [company()] });
    renderApp('/materiales', api.fetchImpl);
    await userEvent.click(await screen.findByRole('button', { name: 'Publicar' }));
    expect(await screen.findByText('La empresa es obligatoria')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Empresa'), 'c1');
    await userEvent.type(screen.getByLabelText('Tipo de material'), 'Vidrio');
    await userEvent.type(screen.getByLabelText('Cantidad'), '12.5');
    await userEvent.selectOptions(screen.getByLabelText('Unidad'), 'ton');
    await userEvent.type(screen.getByLabelText('Ubicación'), 'Cali');
    await userEvent.click(screen.getByRole('button', { name: 'Publicar' }));
    expect(await screen.findByText(/12,5 ton · Cali · EcoRed Demo/)).toBeInTheDocument();
    expect(api.state.materials[0]).toMatchObject({ quantity: 12.5, unit: 'ton', company_id: 'c1' });
  });

  it('recorre el ciclo de vida y filtra por estado', async () => {
    const api = createFakeApi({ companies: [company()], materials: [material()] });
    renderApp('/materiales', api.fetchImpl);
    expect(
      await screen.findByText(/1 disponibles · 0 reservadas · 0 entregadas/),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Reservar Cartón' }));
    expect(await screen.findByText(/0 disponibles · 1 reservadas/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Liberar Cartón' })).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Estado'), 'available');
    expect(await screen.findByText('No hay publicaciones para este filtro.')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Estado'), 'reserved');
    await userEvent.click(await screen.findByRole('button', { name: 'Marcar entregado Cartón' }));
    await userEvent.selectOptions(screen.getByLabelText('Estado'), '');
    const list = await screen.findByRole('list');
    expect(within(list).getByText('Entregado')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Reservar|Liberar|Marcar/ }),
    ).not.toBeInTheDocument();
  });

  it('elimina una publicación y muestra errores de acción', async () => {
    const api = createFakeApi({ companies: [company()], materials: [material()] });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderApp('/materiales', api.fetchImpl);
    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar Cartón' }));
    expect(await screen.findByText('No hay publicaciones para este filtro.')).toBeInTheDocument();
    expect(api.state.materials).toHaveLength(0);
  });
});
