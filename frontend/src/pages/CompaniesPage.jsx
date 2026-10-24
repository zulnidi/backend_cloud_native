import { useCallback, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import Alert from '../components/Alert';
import FormField from '../components/FormField';
import { useAsyncData } from '../hooks/useAsyncData';
import { useForm } from '../hooks/useForm';
import { validateCity, validateName, validateNit, validateSector } from '../lib/validation';

const EMPTY = { name: '', nit: '', city: '', sector: '' };
const SCHEMA = { name: validateName, nit: validateNit, city: validateCity, sector: validateSector };

export default function CompaniesPage() {
  const { services } = useAuth();
  const loader = useCallback(() => services.companies.list(), [services]);
  const { data: companies, loading, error, reload } = useAsyncData(loader, []);
  const [actionError, setActionError] = useState('');

  const form = useForm({
    initialValues: EMPTY,
    schema: SCHEMA,
    resetOnSuccess: true,
    onSubmit: async (values) => {
      await services.companies.create(values);
      await reload();
    },
  });

  const handleDelete = async (company) => {
    if (!window.confirm(`¿Eliminar ${company.name}? También se borrarán sus publicaciones.`))
      return;
    try {
      await services.companies.remove(company.id);
      setActionError('');
      await reload();
    } catch (err) {
      setActionError(err.message);
    }
  };

  const { values, errors, handleChange } = form;
  return (
    <div>
      <h1>Mis empresas</h1>
      <section className="card" aria-labelledby="nueva-empresa">
        <h2 id="nueva-empresa">Registrar empresa</h2>
        <Alert>{form.formError}</Alert>
        <form onSubmit={form.handleSubmit} noValidate className="grid-form">
          <FormField
            id="name"
            label="Nombre"
            value={values.name}
            onChange={handleChange}
            error={errors.name}
          />
          <FormField
            id="nit"
            label="NIT"
            placeholder="900123456-7"
            value={values.nit}
            onChange={handleChange}
            error={errors.nit}
          />
          <FormField
            id="city"
            label="Ciudad"
            value={values.city}
            onChange={handleChange}
            error={errors.city}
          />
          <FormField
            id="sector"
            label="Sector"
            value={values.sector}
            onChange={handleChange}
            error={errors.sector}
          />
          <button type="submit" className="btn btn-primary" disabled={form.submitting}>
            {form.submitting ? 'Guardando…' : 'Registrar'}
          </button>
        </form>
      </section>

      <section aria-labelledby="listado-empresas">
        <h2 id="listado-empresas">Listado</h2>
        <Alert>{actionError}</Alert>
        {loading && companies.length === 0 && <p className="loading">Cargando empresas…</p>}
        {error && (
          <div className="alert" role="alert">
            {error}{' '}
            <button type="button" className="btn btn-small" onClick={reload}>
              Reintentar
            </button>
          </div>
        )}
        {!loading && !error && companies.length === 0 && (
          <p className="muted">
            Aún no tienes empresas. Registra la primera para poder publicar materiales.
          </p>
        )}
        <ul className="cards">
          {companies.map((c) => (
            <li key={c.id} className="card">
              <div>
                <h3>{c.name}</h3>
                <p className="muted">
                  NIT {c.nit} · {c.city} · {c.sector}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-danger"
                aria-label={`Eliminar ${c.name}`}
                onClick={() => handleDelete(c)}
              >
                Eliminar
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
