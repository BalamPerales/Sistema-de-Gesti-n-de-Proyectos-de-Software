import { useEffect, useMemo, useState } from 'react'
import { CampoBusqueda } from '../../components/CampoBusqueda.jsx'
import { TablaDatos } from '../../components/TablaDatos.jsx'
import { clienteHttp } from '../../context/servicios/clienteHttp.js'
import { formatearFechaHora } from '../../context/servicios/formateadores.js'
import { aColeccionApi } from '../../context/servicios/respuestaApi.js'
import { etiquetasRol, roles } from '../../context/servicios/roles.js'

const BitacoraAuditoria = () => {
  const [entries, setEntries] = useState([])
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true
    const loadAuditLog = async () => {
      try {
        const result = await clienteHttp.get('/admin/audit')
        if (isMounted) setEntries(aColeccionApi(result))
      } catch (requestError) {
        if (isMounted) setError(requestError.message || 'No se pudo cargar la bitácora.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadAuditLog()
    return () => {
      isMounted = false
    }
  }, [])

  const filteredEntries = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('es-MX')
    return entries.filter((entry) => {
      const matchesSearch = !normalizedSearch
        || [
          entry.user,
          entry.role,
          entry.action,
          entry.previousValue,
          entry.newValue,
          entry.project,
        ].join(' ').toLocaleLowerCase('es-MX').includes(normalizedSearch)
      const matchesRole = roleFilter === 'all' || entry.role === etiquetasRol[roleFilter]
      const date = entry.createdAt?.slice(0, 10) ?? ''
      const matchesFrom = !dateFrom || date >= dateFrom
      const matchesTo = !dateTo || date <= dateTo
      return matchesSearch && matchesRole && matchesFrom && matchesTo
    }).sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt))
  }, [entries, search, roleFilter, dateFrom, dateTo])

  const columns = [
    { key: 'user', label: 'Usuario', accessor: (entry) => entry.user },
    { key: 'role', label: 'Rol', accessor: (entry) => entry.role },
    {
      key: 'action',
      label: 'Acción',
      render: (entry) => (
        <span className="admin-audit-action">
          <i aria-hidden="true" className="fa-solid fa-shield-halved" />
          {entry.action}
        </span>
      ),
    },
    {
      key: 'previousValue',
      label: 'Valor Anterior',
      className: 'admin-audit-value',
      accessor: (entry) => entry.previousValue ?? '—',
    },
    {
      key: 'newValue',
      label: 'Valor Nuevo',
      className: 'admin-audit-value',
      accessor: (entry) => entry.newValue ?? '—',
    },
    {
      key: 'createdAt',
      label: 'Fecha / Hora',
      className: 'admin-cell-nowrap',
      accessor: (entry) => formatearFechaHora(entry.createdAt),
    },
  ]

  return (
    <section className="admin-page">
      <header className="admin-page-header">
        <div>
          <span className="admin-eyebrow">TRAZABILIDAD DEL SISTEMA</span>
          <h1>Bitácora de Auditoría</h1>
          <p>Registro inmutable de acciones y cambios realizados en la plataforma.</p>
        </div>
        <span className="admin-count-chip">
          <i aria-hidden="true" className="fa-solid fa-lock" />
          Solo lectura
        </span>
      </header>

      {error && <div className="admin-alert" role="alert">{error}</div>}

      <section className="admin-panel admin-list-panel">
        <div className="admin-list-toolbar admin-audit-toolbar">
          <CampoBusqueda
            alCambiar={setSearch}
            etiqueta="Buscar en bitácora"
            marcador="Usuario, acción o valores…"
            valor={search}
          />
          <div className="admin-filter-group">
            <label>
              <span>Rol</span>
              <select aria-label="Filtrar bitácora por rol" onChange={(event) => setRoleFilter(event.target.value)} value={roleFilter}>
                <option value="all">Todos los roles</option>
                {Object.values(roles).map((role) => (
                  <option key={role} value={role}>{etiquetasRol[role]}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Desde</span>
              <input aria-label="Fecha inicial" max={dateTo || undefined} onChange={(event) => setDateFrom(event.target.value)} type="date" value={dateFrom} />
            </label>
            <label>
              <span>Hasta</span>
              <input aria-label="Fecha final" min={dateFrom || undefined} onChange={(event) => setDateTo(event.target.value)} type="date" value={dateTo} />
            </label>
          </div>
        </div>
        <TablaDatos
          columnas={columns}
          etiquetaAria="Bitácora de auditoría"
          filas={filteredEntries}
          mensajeVacio={search || roleFilter !== 'all' || dateFrom || dateTo
            ? 'No hay eventos que coincidan con los filtros.'
            : 'Aún no hay eventos registrados.'}
        />
        <div className="admin-table-footer">
          <span>{filteredEntries.length} de {entries.length} registros</span>
          {isLoading && <span className="admin-loading-label">Cargando bitácora…</span>}
        </div>
      </section>
    </section>
  )
}

export { BitacoraAuditoria }
export default BitacoraAuditoria
