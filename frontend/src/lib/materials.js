export const UNITS = ['kg', 'ton', 'l', 'm3', 'unidad'];

export const STATUS_LABEL = {
  available: 'Disponible',
  reserved: 'Reservado',
  delivered: 'Entregado',
};

/** Mismo ciclo de vida que el backend: disponible → reservado → entregado. */
export const NEXT_STATUS = {
  available: [{ to: 'reserved', label: 'Reservar' }],
  reserved: [
    { to: 'delivered', label: 'Marcar entregado' },
    { to: 'available', label: 'Liberar' },
  ],
  delivered: [],
};

export function formatQuantity(quantity, unit) {
  const text = Number.isInteger(quantity)
    ? String(quantity)
    : quantity.toLocaleString('es-CO', { maximumFractionDigits: 2 });
  return `${text} ${unit}`;
}

/** Totales por estado para el resumen de la página. */
export function countByStatus(items) {
  return items.reduce((acc, item) => ({ ...acc, [item.status]: (acc[item.status] || 0) + 1 }), {
    available: 0,
    reserved: 0,
    delivered: 0,
  });
}
