import { useState } from 'react';
import { validate } from '../lib/validation';

/** Formulario con validación local y errores por campo que también pueden venir del servidor. */
export function useForm({ initialValues, schema = {}, onSubmit, resetOnSuccess = false }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => (e[name] ? { ...e, [name]: '' } : e));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = validate(schema, values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setSubmitting(true);
    setFormError('');
    try {
      await onSubmit(values);
      if (resetOnSuccess) setValues(initialValues);
    } catch (err) {
      if (err.fields && Object.keys(err.fields).length > 0) setErrors(err.fields);
      setFormError(err.message || 'No se pudo completar la acción');
    } finally {
      setSubmitting(false);
    }
  };

  return { values, errors, submitting, formError, handleChange, handleSubmit };
}
