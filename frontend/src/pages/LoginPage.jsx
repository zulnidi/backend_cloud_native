import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import Alert from '../components/Alert';
import FormField from '../components/FormField';
import { useForm } from '../hooks/useForm';
import { validateEmail, validatePassword } from '../lib/validation';

export default function LoginPage() {
  const { user, ready, mode, signIn, signUp } = useAuth();
  const [creating, setCreating] = useState(false);
  const form = useForm({
    initialValues: { email: '', password: '' },
    schema: { email: validateEmail, ...(mode === 'dev' ? {} : { password: validatePassword }) },
    onSubmit: ({ email, password }) => (creating ? signUp : signIn)(email.trim(), password),
  });
  if (ready && user) return <Navigate to="/" replace />;

  return (
    <main className="auth-card">
      <h1>🌱 EcoRed</h1>
      <p className="lead">
        {creating
          ? 'Crea tu cuenta para publicar materiales.'
          : 'Ingresa para gestionar tus empresas y materiales.'}
      </p>
      {mode === 'dev' && <p className="notice">Modo desarrollo: no se valida la contraseña.</p>}
      <Alert>{form.formError}</Alert>
      <form onSubmit={form.handleSubmit} noValidate>
        <FormField
          id="email"
          label="Correo"
          type="email"
          autoComplete="email"
          value={form.values.email}
          onChange={form.handleChange}
          error={form.errors.email}
        />
        <FormField
          id="password"
          label="Contraseña"
          type="password"
          autoComplete={creating ? 'new-password' : 'current-password'}
          value={form.values.password}
          onChange={form.handleChange}
          error={form.errors.password}
        />
        <button type="submit" className="btn btn-primary" disabled={form.submitting}>
          {form.submitting ? 'Un momento…' : creating ? 'Crear cuenta' : 'Entrar'}
        </button>
      </form>
      <p className="switch">
        <button type="button" className="link" onClick={() => setCreating((c) => !c)}>
          {creating ? '¿Ya tienes cuenta? Inicia sesión' : '¿No tienes cuenta? Regístrate'}
        </button>
      </p>
    </main>
  );
}
