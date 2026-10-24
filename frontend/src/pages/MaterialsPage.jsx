import { useCallback, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import Alert from '../components/Alert';
import FormField from '../components/FormField';
import StatusBadge from '../components/StatusBadge';
import { useAsyncData } from '../hooks/useAsyncData';
import { useForm } from '../hooks/useForm';
import { NEXT_STATUS, STATUS_LABEL, UNITS, countByStatus, formatQuantity } from '../lib/materials';
import {
  validateCompany,
  validateLocation,
  validateQuantity,
  validateType,
} from '../lib/validation';

const EMPTY = { company_id: '', material_type: '', quantity: '', unit: 'kg', location: '' };
const SCHEMA = {
  company_id: validateCompany,
  material_type: validateType,
  quantity: validateQuantity,
  location: validateLocation,
};

export default function MaterialsPage() {
  const { services } = useAuth();
  const [filter, setFilter] = useState('');
  const loader = useCallback(async () => {
    const [companies, materials] = await Promise.all([
      services.companies.list(),
      services.materials.list(filter),
    ]);
    return { companies, materials };
  }, [services, filter]);
  const { data, loading, error, reload } = useAsyncData(loader, { companies: [], materials: [] });
  const [actionError, setActionError] = useState('');

  const form = useForm({
    initialValues: EMPTY,
    schema: SCHEMA,
    resetOnSuccess: true,
    onSubmit: async (v) => {
      await services.materials.create({ ...v, quantity: Number(v.quantity) });
      await reload();
    },
  });

  const act = async (fn) => {
    try {
      await fn();
      setActionError('');
      await reload();
    } catch (err) {
      setActionError(err.message);
    }
  };
  const changeStatus = (m, to) => act(() => services.materials.update(m.id, { status: to }));
  const remove = (m) =>
    window.confirm(`¿Eliminar la publicación de ${m.material_type}?`) &&
    act(() => services.materials.remove(m.id));

  const { companies, materials } = data;
  const companyName = (id) => companies.find((c) => c.id === id)?.name ?? 'Empresa';
  const totals = countByStatus(materials);
  const { values, errors, handleChange } = form;

  if (!loading && !error && companies.length === 0) {
    return (
      <div>
        <h1>Materiales</h1>
        <p className="muted">
          Primero registra una empresa en «Mis empresas» para poder publicar materiales.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1>Materiales</h1>
      <section className="card" aria-labelledby="nueva-pub">
        <h2 id="nueva-pub">Publicar material</h2>
        <Alert>{form.formError}</Alert>
        <form onSubmit={form.handleSubmit} noValidate className="grid-form">
          <FormField
            id="company_id"
            label="Empresa"
            as="select"
            value={values.company_id}
            onChange={handleChange}
            error={errors.company_id}
          >
            <option value="">Selecciona…</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </FormField>
          <FormField
            id="material_type"
            label="Tipo de material"
            placeholder="Cartón, vidrio…"
            value={values.material_type}
            onChange={handleChange}
            error={errors.material_type}
          />
          <FormField
            id="quantity"
            label="Cantidad"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={values.quantity}
            onChange={handleChange}
            error={errors.quantity}
          />
          <FormField
            id="unit"
            label="Unidad"
            as="select"
            value={values.unit}
            onChange={handleChange}
            error={errors.unit}
          >
            {UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </FormField>
          <FormField
            id="location"
            label="Ubicación"
            value={values.location}
            onChange={handleChange}
            error={errors.location}
          />
          <button type="submit" className="btn btn-primary" disabled={form.submitting}>
            {form.submitting ? 'Publicando…' : 'Publicar'}
          </button>
        </form>
      </section>

      <section aria-labelledby="publicaciones">
        <div className="section-head">
          <h2 id="publicaciones">Publicaciones</h2>
          <div className="field inline">
            <label htmlFor="filtro">Estado</label>
            <select id="filtro" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">Todos</option>
              {Object.entries(STATUS_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p className="muted" aria-live="polite">
          {totals.available} disponibles · {totals.reserved} reservadas · {totals.delivered}{' '}
          entregadas
        </p>
        <Alert>{actionError}</Alert>
        {error && (
          <div className="alert" role="alert">
            {error}{' '}
            <button type="button" className="btn btn-small" onClick={reload}>
              Reintentar
            </button>
          </div>
        )}
        {loading && materials.length === 0 && <p className="loading">Cargando publicaciones…</p>}
        {!loading && !error && materials.length === 0 && (
          <p className="muted">No hay publicaciones para este filtro.</p>
        )}
        <ul className="cards">
          {materials.map((m) => (
            <li key={m.id} className="card">
              <div>
                <h3>
                  {m.material_type} <StatusBadge status={m.status} />
                </h3>
                <p className="muted">
                  {formatQuantity(m.quantity, m.unit)} · {m.location} · {companyName(m.company_id)}
                </p>
              </div>
              <div className="actions">
                {NEXT_STATUS[m.status].map(({ to, label }) => (
                  <button
                    key={to}
                    type="button"
                    className="btn"
                    aria-label={`${label} ${m.material_type}`}
                    onClick={() => changeStatus(m, to)}
                  >
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  className="btn btn-danger"
                  aria-label={`Eliminar ${m.material_type}`}
                  onClick={() => remove(m)}
                >
                  Eliminar
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
