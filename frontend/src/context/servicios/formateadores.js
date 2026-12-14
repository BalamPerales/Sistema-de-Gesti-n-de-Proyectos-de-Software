const formatearFechaHora = (valor) => {
  const fecha = new Date(valor)
  if (!Number.isFinite(fecha.getTime())) return '—'

  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(fecha)
}

const formatearFecha = (valor) => {
  const fecha = new Date(valor)
  if (!Number.isFinite(fecha.getTime())) return '—'

  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
  }).format(fecha)
}

const formatearNumero = (valor) => new Intl.NumberFormat('es-MX').format(Number(valor) || 0)

export {
  formatearFecha,
  formatearFechaHora,
  formatearNumero,
  formatearFecha as formatDate,
  formatearFechaHora as formatDateTime,
  formatearNumero as formatNumber,
}
