import { useContext, useEffect, useMemo, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { TablaDatos as DataTable } from '../../components/TablaDatos.jsx'
import { TarjetaKpiProyecto as ProjectKpiCard } from '../../components/TarjetaKpiProyecto.jsx'
import Contexto from '../../context/Contexto.jsx'
import { clienteHttp as httpClient } from '../../context/servicios/clienteHttp.js'
import { formatearFecha as formatDate, formatearNumero as formatNumber } from '../../context/servicios/formateadores.js'
import { desempaquetarRespuesta as unwrapApiResponse } from '../../context/servicios/respuestaApi.js'

const milestoneLabels = {
  completed: 'Completado',
  in_progress: 'En Curso',
  pending: 'Pendiente',
}

const EMPTY_DELIVERABLE_COUNTS = { approved: 0, pending: 0, inProgress: 0 }

const localDateFormat = (value) => {
  if (!value) return 'Sin fecha'
  const dateOnlyMatch = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!dateOnlyMatch) return formatDate(value)
  const [, year, month, day] = dateOnlyMatch
  return new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })
    .format(new Date(Number(year), Number(month) - 1, Number(day)))
}

const PanelCliente = () => {
  const { proyectoActivoId: activeProjectId, proyectoActivo: activeProject } = useOutletContext()
  const { usuario: user, formatearMoneda: formatCurrency } = useContext(Contexto)
  const [dashboard, setDashboard] = useState(null)
  const [isLoading, setIsLoading] = useState(Boolean(activeProjectId))
  const [error, setError] = useState('')

  useEffect(() => {
    if (!activeProjectId) return undefined

    let isMounted = true
    const loadDashboard = async () => {
      setIsLoading(true)
      setError('')
      try {
        const userId = encodeURIComponent(user?.id ?? user?.email ?? '')
        const data = unwrapApiResponse(await httpClient.get(
          `/client/dashboard?projectId=${encodeURIComponent(activeProjectId)}&userId=${userId}`,
        ))
        if (isMounted) setDashboard(data)
      } catch (requestError) {
        if (isMounted) setError(requestError.message || 'No se pudo cargar el panel del proyecto.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadDashboard()
    return () => {
      isMounted = false
    }
  }, [activeProjectId, user?.email, user?.id])

  const project = dashboard?.project ?? activeProject
  const pendingActions = dashboard?.pendingActions ?? []
  const milestones = dashboard?.milestones ?? []
  const nextDelivery = dashboard?.nextDelivery
  const budgetPercent = project?.budgetAuthorizedMxn
    ? Math.min(100, Number(project.budgetConsumedMxn) / Number(project.budgetAuthorizedMxn) * 100)
    : 0
  const deliverableCounts = dashboard?.deliverableCounts ?? EMPTY_DELIVERABLE_COUNTS
  const totalDeliverables = deliverableCounts.approved + deliverableCounts.pending + deliverableCounts.inProgress
  const donutSegments = useMemo(() => {
    const radius = 37
    const circumference = 2 * Math.PI * radius
    const values = [
      { key: 'approved', label: 'Aprobados', count: deliverableCounts.approved, color: '#073B27' },
      { key: 'pending', label: 'Por revisar', count: deliverableCounts.pending, color: '#F59E0B' },
      { key: 'inProgress', label: 'En curso', count: deliverableCounts.inProgress, color: '#8AD82B' },
    ]
    let offset = 0
    return values.map((segment) => {
      const length = totalDeliverables ? circumference * segment.count / totalDeliverables : 0
      const result = { ...segment, circumference, length, offset }
      offset += length
      return result
    })
  }, [deliverableCounts, totalDeliverables])

  const milestoneColumns = [
    { key: 'title', label: 'Hito clave' },
    {
      key: 'date',
      label: 'Fecha comprometida',
      className: 'admin-cell-nowrap',
      accessor: (milestone) => localDateFormat(milestone.date),
    },
    {
      key: 'progress',
      label: 'Avance',
      render: (milestone) => (
        <div className="client-progress-cell">
          <div className="pm-progress-track"><span style={{ width: `${Math.min(100, Math.max(0, milestone.progress || 0))}%` }} /></div>
          <small>{Number(milestone.progress) || 0}%</small>
        </div>
      ),
      exportValue: (milestone) => `${Number(milestone.progress) || 0}%`,
    },
    {
      key: 'status',
      label: 'Estado',
      render: (milestone) => (
        <span className={`client-status client-status--${milestone.status}`}>
          {milestoneLabels[milestone.status] ?? milestone.status}
        </span>
      ),
      exportValue: (milestone) => milestoneLabels[milestone.status] ?? milestone.status,
    },
  ]

  return (
    <section className="pm-page client-page">
      <header className="pm-page-header">
        <div>
          <span className="pm-eyebrow">SEGUIMIENTO PARA CLIENTES</span>
          <h1>Panel General</h1>
          <p>Consulta avances, entregables, presupuesto y próximos hitos de {project?.name ?? 'tu proyecto'}.</p>
        </div>
        <span className="pm-status-pill"><i /> {project?.status ?? 'Proyecto activo'}</span>
      </header>

      {error && <div className="pm-alert" role="alert">{error}</div>}
      {!activeProjectId && <div className="pm-empty-state">Selecciona un proyecto disponible desde el encabezado.</div>}

      <div aria-busy={isLoading} className="pm-kpi-grid client-kpi-grid">
        <ProjectKpiCard
          helper="Avance reportado del proyecto"
          icon="fa-chart-pie"
          progress={Number(project?.progress) || 0}
          title="Avance General"
          tone="blue"
          value={isLoading ? '—' : `${Number(project?.progress) || 0}%`}
        />
        <ProjectKpiCard
          helper="Requieren tu aprobación"
          icon="fa-file-circle-check"
          title="Entregables por Revisar"
          tone="amber"
          value={isLoading ? '—' : formatNumber(dashboard?.pendingDeliverables ?? 0)}
        />
        <ProjectKpiCard
          helper="Consumo frente al monto autorizado"
          icon="fa-wallet"
          progress={budgetPercent}
          title="Presupuesto Consumido"
          tone="green"
          value={isLoading
            ? '—'
            : `${formatCurrency(project?.budgetConsumedMxn ?? 0, 'MXN')} / ${formatCurrency(project?.budgetAuthorizedMxn ?? 0, 'MXN')}`}
        />
        <ProjectKpiCard
          helper={nextDelivery?.title ?? 'No hay entregas próximas'}
          icon="fa-calendar-day"
          title="Próxima Entrega"
          tone="violet"
          value={isLoading ? '—' : localDateFormat(nextDelivery?.date)}
        />
      </div>

      <div className="client-dashboard-grid">
        <section className="pm-panel client-panel client-deliverable-panel">
          <div className="pm-panel-heading">
            <div><span className="pm-eyebrow">AVANCE DE ENTREGABLES</span><h2>Estado de entregas</h2></div>
            <span className="pm-count-chip"><i className="fa-solid fa-layer-group" /> {totalDeliverables} entregables</span>
          </div>
          <div className="client-deliverable-chart">
            <svg aria-label="Distribución de estados de entregables" className="client-donut" role="img" viewBox="0 0 100 100">
              <circle className="client-donut-track" cx="50" cy="50" r="37" />
              {donutSegments.map((segment) => (
                <circle
                  className="client-donut-segment"
                  cx="50"
                  cy="50"
                  key={segment.key}
                  r="37"
                  stroke={segment.color}
                  strokeDasharray={`${segment.length} ${segment.circumference - segment.length}`}
                  strokeDashoffset={-segment.offset}
                />
              ))}
            </svg>
            <div aria-label={`${totalDeliverables} entregables`} className="client-donut-center">
              <strong>{totalDeliverables}</strong><span>entregables</span>
            </div>
            <div className="client-donut-legend">
              {donutSegments.map((segment) => (
                <div key={segment.key}>
                  <i style={{ backgroundColor: segment.color }} />
                  <span>{segment.label}</span>
                  <strong>{segment.count}</strong>
                </div>
              ))}
            </div>
          </div>
          <Link className="client-text-link" to="/cliente/validaciones">
            Ver entregables y aprobaciones <i className="fa-solid fa-arrow-right" />
          </Link>
        </section>

        <section className="pm-panel client-panel client-actions-panel">
          <div className="pm-panel-heading">
            <div><span className="pm-eyebrow">REQUIEREN TU ATENCIÓN</span><h2>Acciones Pendientes</h2></div>
            <span className="pm-panel-heading-icon"><i className="fa-solid fa-bell" /></span>
          </div>
          <div className="client-action-list">
            {pendingActions.map((action) => (
              <article className="client-action-item" key={`${action.type}-${action.id}`}>
                <span className={`client-action-icon client-action-icon--${action.type}`}>
                  <i className={`fa-solid ${action.type === 'deliverable' ? 'fa-file-circle-check' : 'fa-arrows-rotate'}`} />
                </span>
                <div className="client-action-copy">
                  <strong>{action.title}</strong>
                  <small>{action.description}</small>
                </div>
                <Link
                  aria-label={`${action.type === 'deliverable' ? 'Validar' : 'Revisar'} ${action.title}`}
                  className="pm-secondary-button client-action-button"
                  state={{ tab: action.type === 'deliverable' ? 'deliverables' : 'changes', itemId: action.id }}
                  to="/cliente/validaciones"
                >
                  {action.type === 'deliverable' ? 'Validar' : 'Revisar'}
                </Link>
              </article>
            ))}
            {!pendingActions.length && (
              <div className="client-empty-actions">
                <i className="fa-solid fa-circle-check" />
                <strong>Estás al día</strong>
                <span>No hay entregables ni cambios pendientes de tu respuesta.</span>
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="pm-panel client-panel client-timeline-panel">
        <div className="pm-panel-heading">
          <div><span className="pm-eyebrow">CRONOGRAMA</span><h2>Hitos Clave</h2></div>
          <span className="pm-count-chip"><i className="fa-solid fa-calendar-check" /> Fechas comprometidas</span>
        </div>
        <DataTable
          ariaLabel="Cronograma de hitos del proyecto"
          columns={milestoneColumns}
          emptyMessage={isLoading ? 'Cargando cronograma…' : 'No hay hitos registrados.'}
          rows={milestones}
        />
      </section>
    </section>
  )
}

export { PanelCliente }
export default PanelCliente
