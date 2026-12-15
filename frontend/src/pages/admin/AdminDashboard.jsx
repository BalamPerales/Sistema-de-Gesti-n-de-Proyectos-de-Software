import { useEffect, useMemo, useState } from 'react'
import { httpClient } from '../../api/httpClient.jsx'
import { AdminCharts } from '../../components/admin/AdminCharts.jsx'
import { AdminKpiCard } from '../../components/admin/AdminKpiCard.jsx'
import { DataTable } from '../../components/shared/DataTable.jsx'
import { ExportToolbar } from '../../components/shared/ExportToolbar.jsx'
import { SearchInput } from '../../components/shared/SearchInput.jsx'
import { unwrapApiResponse } from '../../utils/apiResponse.jsx'
import { formatDateTime, formatNumber } from '../../utils/formatters.jsx'
import '../../styles/admin.css'

const emptyDashboard = {
  summary: {},
  weeklyActivity: [],
  roleDistribution: [],
  recentActivity: [],
}

const AdminDashboard = () => {
  const [dashboard, setDashboard] = useState(emptyDashboard)
  const [search, setSearch] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true
    const loadDashboard = async () => {
      try {
        const result = unwrapApiResponse(await httpClient.get('/admin/dashboard'))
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
      accessor: (entry) => formatDateTime(entry.createdAt),
    },
  ]

  const summary = useMemo(() => {
    const raw = dashboard.summary ?? {}
    const kpis = Array.isArray(dashboard.kpis) ? dashboard.kpis : []
    return {
      totalProjects: raw.totalProjects ?? kpis.find((k) => /proyecto/i.test(k.title))?.value ?? 0,
      activeUsers: raw.activeUsers ?? kpis.find((k) => /usuario/i.test(k.title))?.value ?? 0,
      pendingCancellations: raw.pendingCancellations ?? kpis.find((k) => /cancelaci/i.test(k.title))?.value ?? 0,
      auditEntries: raw.auditEntries ?? kpis.find((k) => /bit[aá]cora|auditor/i.test(k.title))?.value ?? 0,
    }
  }, [dashboard.summary, dashboard.kpis])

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
        <AdminKpiCard
          helper="En curso actualmente"
          icon="fa-diagram-project"
          title="Proyectos Activos"
          tone="blue"
          value={isLoading ? '—' : formatNumber(summary.totalProjects)}
        />
        <AdminKpiCard
          helper="Cuentas habilitadas"
          icon="fa-user-check"
          title="Usuarios Activos"
          tone="green"
          value={isLoading ? '—' : formatNumber(summary.activeUsers)}
        />
        <AdminKpiCard
          helper="Requieren revisión"
          icon="fa-circle-exclamation"
          title="Cancelaciones Pendientes"
          tone="amber"
          value={isLoading ? '—' : formatNumber(summary.pendingCancellations)}
        />
        <AdminKpiCard
          helper="Eventos registrados"
          icon="fa-shield-halved"
          title="Registros Bitácora"
          tone="violet"
          value={isLoading ? '—' : formatNumber(summary.auditEntries)}
        />
      </div>

      <AdminCharts
        roleDistribution={dashboard.roleDistribution ?? []}
        weeklyActivity={dashboard.weeklyActivity ?? []}
      />

      <section aria-labelledby="recent-activity-title" className="admin-panel admin-recent-panel admin-print-target">
        <div className="admin-panel-heading admin-activity-heading">
          <div>
            <span className="admin-eyebrow">SEGUIMIENTO DEL SISTEMA</span>
            <h2 id="recent-activity-title">Actividad Reciente</h2>
          </div>
          <div className="admin-activity-tools">
            <SearchInput
              label="Buscar en actividad reciente"
              onChange={setSearch}
              placeholder="Buscar usuario, acción o proyecto…"
              value={search}
            />
            <ExportToolbar columns={columns} filename="actividad-reciente" rows={filteredActivity} />
          </div>
        </div>
        <DataTable
          ariaLabel="Actividad reciente"
          columns={columns}
          emptyMessage={search ? 'No se encontraron registros con esos criterios.' : 'Aún no hay actividad registrada.'}
          rows={filteredActivity}
        />
        <div className="admin-table-footer">
          <span>{filteredActivity.length} de {dashboard.recentActivity?.length ?? 0} registros</span>
          {isLoading && <span className="admin-loading-label">Cargando actividad…</span>}
        </div>
      </section>
    </section>
  )
}

export { AdminDashboard }
