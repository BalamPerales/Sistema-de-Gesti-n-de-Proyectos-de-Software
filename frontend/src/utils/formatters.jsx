const formatDateTime = (value) => {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return '—'

  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

const formatDate = (value) => {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return '—'

  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
  }).format(date)
}

const formatNumber = (value) => new Intl.NumberFormat('es-MX').format(Number(value) || 0)

export { formatDate, formatDateTime, formatNumber }
