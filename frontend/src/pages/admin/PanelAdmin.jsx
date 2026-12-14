import { useEffect, useMemo, useState } from 'react'
import { BarraExportacion } from '../../components/BarraExportacion.jsx'
import { CampoBusqueda } from '../../components/CampoBusqueda.jsx'
import { GraficasAdmin } from '../../components/GraficasAdmin.jsx'
import { TablaDatos } from '../../components/TablaDatos.jsx'
import { TarjetaKpiAdmin } from '../../components/TarjetaKpiAdmin.jsx'
import { clienteHttp } from '../../context/servicios/clienteHttp.js'
import { formatearFechaHora, formatearNumero } from '../../context/servicios/formateadores.js'
import { desempaquetarRespuesta } from '../../context/servicios/respuestaApi.js'

const emptyDashboard = {
  summary: {},
  weeklyActivity: [],
  roleDistribution: [],
  recentActivity: [],
}

const PanelAdmin = () => {
  const [dashboard, setDashboard] = useState(emptyDashboard)
  const [search, setSearch] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true
    const loadDashboard = async () => {
      try {
        const result = desempaquetarRespuesta(await clienteHttp.get('/admin/dashboard'))
        if (isMounted) {
          setDashboard({
            ...emptyDashboard,
            ...result,
            weeklyActivity: Array.isArray(result?.weeklyActivity) ? result.weeklyActivity : [],
            roleDistribution: Array.isArray(result?.roleDistribution) ? result.roleDistribution : [],
            recentActivity: Array.isArray(result?.recentActivity) ? result.recentActivity : [],
          })
        }
      } catch (requestError) {
        if (isMounted) setError(requestError.message || 'No se pudo cargar el panel administrativo.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadDashboard()
    return () => {
      isMounted = false
    }
  }, [])

  const filteredActivity = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('es-MX')
    if (!normalizedSearch) return dashboard.recentActivity

    return dashboard.recentActivity.filter((entry) => (
      [entry.user, entry.role, entry.action, entry.project, entry.createdAt]
        .join(' ')
        .toLocaleLowerCase('es-MX')
        .includes(normalizedSearch)
    ))
  }, [dashboard.recentActivity, search])

  const columns = [
    { key: 'user', label: 'Usuario', accessor: (entry) => entry.user },
    { key: 'role', label: 'Rol', accessor: (entry) => entry.role },
    { key: 'action', label: 'Acción', accessor: (entry) => entry.action },
    { key: 'project', label: 'Proyecto', accessor: (entry) => entry.project },
    {
      key: 'createdAt',
      label: 'Fecha / Hora',
      className: 'admin-cell-nowrap',
      accessor: (entry) => formatearFechaHora(entry.createdAt),
    },
  ]

  const summary = dashboard.summary ?? {}
  const apiKpis = Array.isArray(dashboard.kpis) ? dashboard.kpis : null
  const totalProjectsVal = summary.totalProjects ?? apiKpis?.[1]?.value ?? 0
  const activeUsersVal = summary.activeUsers ?? apiKpis?.[0]?.value ?? 0
  const pendingCancellationsVal = summary.pendingCancellations ?? apiKpis?.[2]?.value ?? 0
  const auditEntriesVal = summary.auditEntries ?? apiKpis?.[3]?.value ?? 0

  return (
    <section className="admin-page">
      <header className="admin-page-header">
        <div>
          <span className="admin-eyebrow">CENTRO DE CONTROL</span>
          <h1>Menú Principal</h1>
          <p>Resumen operativo y actividad reciente de la plataforma.</p>
        </div>
        <span className="admin-live-indicator"><i /> Sistema activo</span>
      </header>

      {error && <div className="admin-alert" role="alert">{error}</div>}

      <div aria-busy={isLoading} className="admin-kpi-grid">
        <TarjetaKpiAdmin
          detalle="En todos los estados"
          icono="fa-diagram-project"
          titulo="Total de Proyectos"
          tono="bosque"
          valor={isLoading ? '—' : formatearNumero(totalProjectsVal)}
        />
        <TarjetaKpiAdmin
          detalle="Cuentas habilitadas"
          icono="fa-user-check"
          titulo="Usuarios Activos"
          tono="lima"
          valor={isLoading ? '—' : formatearNumero(activeUsersVal)}
        />
        <TarjetaKpiAdmin
          detalle="Requieren revisión"
          icono="fa-circle-exclamation"
          titulo="Cancelaciones Pendientes"
          tono="ambar"
          valor={isLoading ? '—' : formatearNumero(pendingCancellationsVal)}
        />
        <TarjetaKpiAdmin
          detalle="Eventos registrados"
          icono="fa-shield-halved"
          titulo="Registros Bitácora"
          tono="violeta"
          valor={isLoading ? '—' : formatearNumero(auditEntriesVal)}
        />
      </div>

      <GraficasAdmin
        actividadSemanal={dashboard.weeklyActivity ?? []}
        distribucionRoles={dashboard.roleDistribution ?? []}
      />

      <section aria-labelledby="recent-activity-title" className="admin-panel admin-recent-panel admin-print-target">
        <div className="admin-panel-heading admin-activity-heading">
          <div>
            <span className="admin-eyebrow">SEGUIMIENTO DEL SISTEMA</span>
            <h2 id="recent-activity-title">Actividad Reciente</h2>
          </div>
          <div className="admin-activity-tools">
            <CampoBusqueda
              alCambiar={setSearch}
              etiqueta="Buscar en actividad reciente"
              marcador="Buscar usuario, acción o proyecto…"
              valor={search}
            />
            <BarraExportacion columnas={columns} filas={filteredActivity} nombreArchivo="actividad-reciente" />
          </div>
        </div>
        <TablaDatos
          columnas={columns}
          etiquetaAria="Actividad reciente"
          filas={filteredActivity}
          mensajeVacio={search ? 'No se encontraron registros con esos criterios.' : 'Aún no hay actividad registrada.'}
        />
        <div className="admin-table-footer">
          <span>{filteredActivity.length} de {dashboard.recentActivity?.length ?? 0} registros</span>
          {isLoading && <span className="admin-loading-label">Cargando actividad…</span>}
        </div>
      </section>
    </section>
  )
}

export { PanelAdmin }
export default PanelAdmin
