import { useEffect, useMemo, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { httpClient } from '../../api/httpClient.jsx'
import { ProjectKpiCard } from '../../components/pm/ProjectKpiCard.jsx'
import { DataTable } from '../../components/shared/DataTable.jsx'
import { useCurrency } from '../../hooks/useCurrency.jsx'
import { unwrapApiResponse } from '../../utils/apiResponse.jsx'
import { formatDate, formatNumber } from '../../utils/formatters.jsx'
import '../../styles/pm.css'
import '../../styles/client.css'

const milestoneLabels = {
  completed: 'Completado',
  in_progress: 'En Curso',
  pending: 'Pendiente',
}

const projectStatusLabels = {
  planeacion: 'Planeación',
  en_ejecucion: 'En Ejecución',
  en_proceso: 'En Proceso',
  en_revision: 'En Revisión',
  en_pausa: 'En Pausa',
  cerrado: 'Cerrado',
  cancelado: 'Cancelado',
}

const localDateFormat = (value) => {
  if (!value) return 'Sin fecha'
  const dateOnlyMatch = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!dateOnlyMatch) return formatDate(value)
  const [, year, month, day] = dateOnlyMatch
  return new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })
    .format(new Date(Number(year), Number(month) - 1, Number(day)))
}

const resolveDeliverableBucket = (deliverable) => {
  const clientStatus = String(deliverable.estado_aprobacion_cliente ?? '').toLowerCase()
  const internalStatus = String(deliverable.estado ?? '').toLowerCase()
  if (['aprobada', 'aprobado'].includes(clientStatus) || internalStatus === 'aprobado_cliente') return 'approved'
  if (
    clientStatus === 'pendiente'
    || (!clientStatus && ['en_revision_cliente', 'enviado_cliente', 'listo_cliente', 'aprobado_pm'].includes(internalStatus))
  ) {
    return 'pending'
  }
  return 'inProgress'
}

const resolveMilestoneStatus = (deliverable) => {
  const bucket = resolveDeliverableBucket(deliverable)
  if (bucket === 'approved') return 'completed'
  const progress = Number(deliverable.avance_validado ?? deliverable.avance_reportado ?? 0)
  return progress > 0 || bucket === 'pending' ? 'in_progress' : 'pending'
}

const ClientDashboard = () => {
  const { activeProjectId, activeProject } = useOutletContext()
  const { formatCurrency } = useCurrency()
  const [projectPayload, setProjectPayload] = useState(null)
  const [isLoading, setIsLoading] = useState(Boolean(activeProjectId))
  const [error, setError] = useState('')

  useEffect(() => {
    if (!activeProjectId) return undefined

    let isMounted = true
    const loadDashboard = async () => {
      setIsLoading(true)
      setError('')
      try {
        const data = unwrapApiResponse(await httpClient.get(
          `/cliente/proyectos/${encodeURIComponent(activeProjectId)}`,
        ))
        if (isMounted) setProjectPayload(data)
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
  }, [activeProjectId])

  const rawProyecto = projectPayload?.proyecto ?? {}
  const deliverables = useMemo(
    () => (Array.isArray(rawProyecto.entregables) ? rawProyecto.entregables : []),
    [rawProyecto.entregables],
  )
  const modifications = useMemo(
    () => (Array.isArray(rawProyecto.solicitudes_modificacion) ? rawProyecto.solicitudes_modificacion : []),
    [rawProyecto.solicitudes_modificacion],
  )
  const presupuestoVigente = useMemo(
    () => rawProyecto.presupuesto_vigente ?? rawProyecto.presupuestoVigente ?? {},
    [rawProyecto.presupuestoVigente, rawProyecto.presupuesto_vigente],
  )
  const condicionesPago = useMemo(
    () => (Array.isArray(presupuestoVigente.condiciones_pago)
      ? presupuestoVigente.condiciones_pago
      : Array.isArray(presupuestoVigente.condicionesPago) ? presupuestoVigente.condicionesPago : []),
    [presupuestoVigente],
  )

  const authorizedBudget = Number(
    presupuestoVigente.precio_total_propuesta
    ?? presupuestoVigente.subtotal_antes_impuestos
    ?? activeProject?.budgetAuthorizedMxn
    ?? 0,
  ) || 0

  const paidOrConsumedBudget = useMemo(() => {
    if (condicionesPago.length > 0) {
      return condicionesPago
        .filter((c) => ['pagado', 'paid', 'liquidado'].includes(String(c.estado ?? '').toLowerCase()))
        .reduce((acc, c) => acc + (Number(c.monto ?? c.importe ?? 0) || 0), 0)
    }
    return Number(activeProject?.budgetConsumedMxn ?? 0) || 0
  }, [activeProject?.budgetConsumedMxn, condicionesPago])

  const deliverableCounts = useMemo(() => {
    return deliverables.reduce(
      (acc, item) => {
        const bucket = resolveDeliverableBucket(item)
        acc[bucket] += 1
        return acc
      },
      { approved: 0, pending: 0, inProgress: 0 },
    )
  }, [deliverables])

  const pendingActions = useMemo(() => {
    const deliverableActions = deliverables
      .filter((item) => resolveDeliverableBucket(item) === 'pending')
      .map((item) => ({
        id: item.id,
        type: 'deliverable',
        title: item.titulo ?? item.nombre ?? `Entregable #${item.id}`,
        description: `Entrega comprometida: ${localDateFormat(item.fecha_compromiso ?? item.fecha_entrega_programada)}`,
      }))

    const modificationActions = modifications
      .filter((mod) => String(mod.estado ?? '').toLowerCase() === 'pendiente_cliente')
      .map((mod) => ({
        id: mod.id,
        type: 'change',
        title: mod.titulo ?? mod.codigo ?? `Solicitud #${mod.id}`,
        description: mod.descripcion ?? mod.justificacion ?? 'Solicitud de cambio pendiente de tu aprobación.',
      }))

    return [...deliverableActions, ...modificationActions]
  }, [deliverables, modifications])

  const milestones = useMemo(() => {
    return deliverables.map((item) => ({
      id: item.id,
      title: item.titulo ?? item.nombre ?? `Entregable #${item.id}`,
      date: item.fecha_compromiso ?? item.fecha_entrega_programada ?? item.fecha_fin_programada,
      progress: Number(item.avance_validado ?? item.avance_reportado ?? 0) || 0,
      status: resolveMilestoneStatus(item),
    }))
  }, [deliverables])

  const nextDelivery = useMemo(() => {
    const upcoming = milestones
      .filter((m) => m.status !== 'completed' && m.date)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    return upcoming[0] ?? milestones[0] ?? null
  }, [milestones])

  const progress = Math.round(Number(
    projectPayload?.avance_general
    ?? rawProyecto.avance_general_validado
    ?? activeProject?.avance_general_validado
    ?? activeProject?.progress
    ?? 0,
  ) || 0)

  const budgetPercent = authorizedBudget > 0
    ? Math.min(100, (paidOrConsumedBudget / authorizedBudget) * 100)
    : 0

  const totalDeliverables = deliverableCounts.approved + deliverableCounts.pending + deliverableCounts.inProgress

  const donutSegments = useMemo(() => {
    const radius = 37
    const circumference = 2 * Math.PI * radius
    const values = [
      { key: 'approved', label: 'Aprobados', count: deliverableCounts.approved, color: '#34d399' },
      { key: 'pending', label: 'Por revisar', count: deliverableCounts.pending, color: '#fbbf24' },
      { key: 'inProgress', label: 'En curso', count: deliverableCounts.inProgress, color: '#60a5fa' },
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

  const projectName = rawProyecto.nombre ?? activeProject?.name ?? 'tu proyecto'
  const rawProjectStatus = String(rawProyecto.estado ?? activeProject?.status ?? '').toLowerCase()
  const projectStatusLabel = projectStatusLabels[rawProjectStatus] ?? rawProyecto.estado ?? activeProject?.status ?? 'Proyecto activo'

  return (
    <section className="pm-page client-page">
      <header className="pm-page-header">
        <div>
          <span className="pm-eyebrow">SEGUIMIENTO PARA CLIENTES</span>
          <h1>Panel General</h1>
          <p>Consulta avances, entregables, presupuesto y próximos hitos de {projectName}.</p>
        </div>
        <span className="pm-status-pill"><i /> {projectStatusLabel}</span>
      </header>

      {error && <div className="pm-alert" role="alert">{error}</div>}
      {!activeProjectId && <div className="pm-empty-state">Selecciona un proyecto disponible desde el encabezado.</div>}

      <div aria-busy={isLoading} className="pm-kpi-grid client-kpi-grid">
        <ProjectKpiCard
          helper="Avance validado del proyecto"
          icon="fa-chart-pie"
          progress={progress}
          title="Avance General"
          tone="blue"
          value={isLoading ? '—' : `${progress}%`}
        />
        <ProjectKpiCard
          helper="Requieren tu aprobación"
          icon="fa-file-circle-check"
          title="Entregables por Revisar"
          tone="amber"
          value={isLoading ? '—' : formatNumber(deliverableCounts.pending)}
        />
        <ProjectKpiCard
          helper="Pagado / monto autorizado"
          icon="fa-wallet"
          progress={budgetPercent}
          title="Presupuesto Ejercido"
          tone="green"
          value={isLoading
            ? '—'
            : `${formatCurrency(paidOrConsumedBudget, 'MXN')} / ${formatCurrency(authorizedBudget, 'MXN')}`}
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
          <Link className="client-text-link" to="/client/approvals">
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
                  to="/client/approvals"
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

export { ClientDashboard }
