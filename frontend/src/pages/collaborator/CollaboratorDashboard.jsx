import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { httpClient } from '../../api/httpClient.jsx'
import { ProjectKpiCard } from '../../components/pm/ProjectKpiCard.jsx'
import { DataTable } from '../../components/shared/DataTable.jsx'
import { useAuth } from '../../hooks/useAuth.jsx'
import { formatDate } from '../../utils/formatters.jsx'
import { unwrapApiResponse } from '../../utils/apiResponse.jsx'
import '../../styles/pm.css'
import '../../styles/collaborator.css'

const statusLabels = {
  approved: 'Aprobado',
  aprobado: 'Aprobado',
  in_progress: 'En proceso',
  en_progreso: 'En proceso',
  pending: 'Pendiente',
  pendiente: 'Pendiente',
  returned: 'Devuelto',
  devuelto: 'Devuelto',
  under_review: 'En revisión',
  en_revision: 'En revisión',
}

const EMPTY_TASKS = []
const EMPTY_HOURS = []

const normalizeStatus = (raw) => {
  const key = String(raw ?? 'pending').toLowerCase()
  const map = {
    aprobado: 'approved',
    approved: 'approved',
    en_progreso: 'in_progress',
    in_progress: 'in_progress',
    pendiente: 'pending',
    pending: 'pending',
    devuelto: 'returned',
    returned: 'returned',
    en_revision: 'under_review',
    under_review: 'under_review',
  }
  return map[key] ?? key
}

const normalizePriority = (raw) => {
  const val = String(raw ?? 'Media').toLowerCase()
  if (val === 'alta' || val === 'high' || val === 'urgente') return 'Alta'
  if (val === 'baja' || val === 'low') return 'Baja'
  return 'Media'
}

const normalizeTask = (item) => {
  const latestReview = Array.isArray(item.revisiones) && item.revisiones.length
    ? item.revisiones[item.revisiones.length - 1]
    : null
  return {
    id: item.id,
    projectId: String(item.proyecto_id ?? item.project_id ?? ''),
    projectName: item.proyecto?.nombre ?? item.proyecto?.name ?? '',
    title: item.titulo ?? item.title ?? 'Entregable',
    description: item.descripcion ?? item.criterios_aceptacion ?? item.description ?? '',
    dueDate: item.fecha_limite ?? item.fecha_entrega ?? item.fecha_programada ?? item.dueDate ?? '',
    priority: normalizePriority(item.prioridad ?? item.priority),
    status: normalizeStatus(item.estado ?? item.status),
    progress: Number(item.avance_reportado ?? item.avance ?? item.progress ?? 0) || 0,
    reviewObservations:
      item.observaciones_revision
      ?? item.observaciones
      ?? latestReview?.observaciones
      ?? latestReview?.comentario
      ?? item.reviewObservations
      ?? '',
  }
}

const normalizeHourEntry = (item) => ({
  id: item.id,
  projectId: String(item.proyecto_id ?? item.project_id ?? ''),
  taskId: String(item.entregable_id ?? item.task_id ?? ''),
  date: String(item.fecha_trabajo ?? item.fecha ?? item.date ?? '').slice(0, 10),
  hours: Number(item.horas ?? item.hours ?? 0) || 0,
  status: normalizeStatus(item.estado_aprobacion ?? item.estado ?? item.status),
})

const getWeekBounds = () => {
  const today = new Date()
  const start = new Date(today)
  start.setDate(today.getDate() - ((today.getDay() + 6) % 7))
  const pad = (n) => String(n).padStart(2, '0')
  const startStr = `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  const endStr = `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}`
  return { startStr, endStr }
}

const formatProjectDate = (value) => {
  if (!value) return 'Sin fecha'
  const dateOnlyMatch = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!dateOnlyMatch) return formatDate(value)
  const [, year, month, day] = dateOnlyMatch
  return new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short' })
    .format(new Date(Number(year), Number(month) - 1, Number(day)))
}

const CollaboratorDashboard = () => {
  const { activeProjectId, activeProject } = useOutletContext()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [tasks, setTasks] = useState(EMPTY_TASKS)
  const [hoursList, setHoursList] = useState(EMPTY_HOURS)
  const [loadedProjectId, setLoadedProjectId] = useState('')
  const [isLoading, setIsLoading] = useState(Boolean(activeProjectId))
  const [error, setError] = useState('')

  useEffect(() => {
    if (!activeProjectId) return undefined

    let isMounted = true
    const loadDashboard = async () => {
      setIsLoading(true)
      setError('')
      try {
        const [delivRes, hoursRes] = await Promise.all([
          httpClient.get('/colaborador/entregables'),
          httpClient.get('/colaborador/horas'),
        ])
        if (!isMounted) return

        const delivPayload = unwrapApiResponse(delivRes)
        const rawDeliverables = Array.isArray(delivPayload?.entregables)
          ? delivPayload.entregables
          : Array.isArray(delivPayload) ? delivPayload : []

        const hoursPayload = unwrapApiResponse(hoursRes)
        const rawHours = Array.isArray(hoursPayload?.data)
          ? hoursPayload.data
          : Array.isArray(hoursPayload?.horas)
            ? hoursPayload.horas
            : Array.isArray(hoursPayload) ? hoursPayload : []

        const projectFilterId = String(activeProjectId)
        const projectTasks = rawDeliverables
          .map(normalizeTask)
          .filter((task) => !task.projectId || task.projectId === projectFilterId)
        const projectHours = rawHours
          .map(normalizeHourEntry)
          .filter((entry) => !entry.projectId || entry.projectId === projectFilterId)

        setTasks(projectTasks)
        setHoursList(projectHours)
        setLoadedProjectId(String(activeProjectId))
      } catch (requestError) {
        if (isMounted) setError(requestError.message || 'No se pudo cargar el resumen de tareas.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadDashboard()
    return () => {
      isMounted = false
    }
  }, [activeProjectId, user?.id])

  const currentTasks = loadedProjectId === String(activeProjectId) ? tasks : EMPTY_TASKS
  const currentHours = loadedProjectId === String(activeProjectId) ? hoursList : EMPTY_HOURS

  const sortedTasks = useMemo(() => {
    const priorityRank = { Alta: 0, Media: 1, Baja: 2 }
    return [...currentTasks].sort((left, right) => (
      (priorityRank[left.priority] ?? 3) - (priorityRank[right.priority] ?? 3)
      || String(left.dueDate).localeCompare(String(right.dueDate))
    ))
  }, [currentTasks])

  const weeklyHours = useMemo(() => {
    const { startStr, endStr } = getWeekBounds()
    const total = currentHours
      .filter((entry) => (!entry.date || (entry.date >= startStr && entry.date <= endStr)))
      .reduce((sum, entry) => sum + entry.hours, 0)
    return Number(total.toFixed(2))
  }, [currentHours])

  const weeklyTargetHours = 42
  const pendingTasksCount = currentTasks.filter((t) => ['pending', 'returned'].includes(t.status)).length
  const inProgressTasksCount = currentTasks.filter((t) => ['in_progress', 'under_review'].includes(t.status)).length
  const deliveriesInReviewCount = currentTasks.filter((t) => t.status === 'under_review').length
  const nextDelivery = useMemo(() => (
    currentTasks
      .filter((t) => t.status !== 'approved' && t.dueDate)
      .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))[0] ?? null
  ), [currentTasks])

  const observations = currentTasks
    .filter((task) => task.status === 'returned' || task.reviewObservations)
    .slice(0, 3)

  const columns = [
    {
      key: 'title',
      label: 'Tarea / Entregable',
      render: (task) => (
        <div className="collab-task-title">
          <strong>{task.title}</strong>
          <small>{task.description}</small>
        </div>
      ),
      exportValue: (task) => task.title,
    },
    {
      key: 'project',
      label: 'Proyecto',
      accessor: (task) => activeProject?.name ?? activeProject?.nombre ?? task.projectName ?? '—',
    },
    {
      key: 'dueDate',
      label: 'Fecha límite',
      className: 'admin-cell-nowrap',
      accessor: (task) => formatProjectDate(task.dueDate),
    },
    {
      key: 'priority',
      label: 'Prioridad',
      render: (task) => <span className={`collab-priority collab-priority--${String(task.priority).toLowerCase()}`}>{task.priority}</span>,
    },
    {
      key: 'status',
      label: 'Estado',
      render: (task) => <span className={`collab-status collab-status--${task.status}`}>{statusLabels[task.status] ?? task.status}</span>,
      exportValue: (task) => statusLabels[task.status] ?? task.status,
    },
    {
      key: 'actions',
      label: 'Acciones',
      render: (task) => (
        <div className="collab-row-actions">
          <button
            className="pm-secondary-button"
            onClick={() => navigate('/collaborator/hours', { state: { taskId: task.id } })}
            type="button"
          >
            <i className="fa-solid fa-clock" /> Registrar horas
          </button>
          <button
            className="pm-primary-button"
            onClick={() => navigate('/collaborator/projects', { state: { taskId: task.id } })}
            type="button"
          >
            <i className="fa-solid fa-paperclip" /> Evidencia / Avance
          </button>
        </div>
      ),
      exportValue: () => '',
    },
  ]

  return (
    <section className="pm-page collab-page">
      <header className="pm-page-header">
        <div>
          <span className="pm-eyebrow">ESPACIO DE TRABAJO · COLABORADOR</span>
          <h1>Menú Principal</h1>
          <p>Prioridades y avances de {activeProject?.name ?? activeProject?.nombre ?? 'tu proyecto'}.</p>
        </div>
        <span className="pm-project-chip"><i className="fa-solid fa-diagram-project" /> {activeProject?.name ?? activeProject?.nombre ?? 'Proyecto activo'}</span>
      </header>

      {error && <div className="pm-alert" role="alert">{error}</div>}
      {!activeProjectId && <div className="pm-empty-state">Selecciona un proyecto asignado desde el encabezado.</div>}

      <div aria-busy={isLoading} className="pm-kpi-grid collab-kpi-grid">
        <ProjectKpiCard
          helper={`${pendingTasksCount} pendientes · ${inProgressTasksCount} en proceso`}
          icon="fa-list-check"
          title="Tareas Asignadas"
          tone="blue"
          value={isLoading ? '—' : currentTasks.length}
        />
        <ProjectKpiCard
          helper="Horas registradas esta semana"
          icon="fa-clock"
          progress={weeklyTargetHours ? (weeklyHours / weeklyTargetHours) * 100 : 0}
          title="Horas Registradas"
          tone="green"
          value={`${weeklyHours} / ${weeklyTargetHours} hrs`}
        />
        <ProjectKpiCard
          helper="A la espera de validación"
          icon="fa-hourglass-half"
          title="Entregas en Revisión"
          tone="amber"
          value={isLoading ? '—' : deliveriesInReviewCount}
        />
        <ProjectKpiCard
          helper={nextDelivery?.title ?? 'No hay entregas próximas'}
          icon="fa-calendar-day"
          title="Próxima Entrega"
          tone="violet"
          value={isLoading ? '—' : formatProjectDate(nextDelivery?.dueDate)}
        />
      </div>

      <div className="collab-dashboard-grid">
        <section className="pm-panel collab-panel">
          <div className="collab-panel-heading">
            <div><span className="pm-eyebrow">SEGUIMIENTO PERSONAL</span><h2>Mis tareas prioritarias</h2></div>
            <span className="pm-count-chip"><i className="fa-solid fa-list" /> {currentTasks.length} tareas</span>
          </div>
          <DataTable
            ariaLabel="Tareas prioritarias del colaborador"
            className="admin-print-target"
            columns={columns}
            emptyMessage={isLoading ? 'Cargando tareas…' : 'No tienes tareas asignadas para este proyecto.'}
            rows={sortedTasks}
          />
          <div className="admin-table-footer">
            <span>{sortedTasks.length} tareas asignadas a {activeProject?.name ?? activeProject?.nombre ?? 'este proyecto'}</span>
            {isLoading && <span className="admin-loading-label">Actualizando…</span>}
          </div>
        </section>

        <aside className="pm-panel collab-panel">
          <div className="collab-panel-heading">
            <div><span className="pm-eyebrow">RETROALIMENTACIÓN</span><h2>Observaciones</h2></div>
            <span className="pm-panel-heading-icon"><i className="fa-solid fa-message" /></span>
          </div>
          <div className="collab-observation-list">
            {observations.map((task) => (
              <article className="collab-observation" key={task.id}>
                <div className="collab-observation-copy">
                  <strong>{task.title}</strong>
                  <small>{task.reviewObservations || 'El entregable fue devuelto para realizar correcciones.'}</small>
                  <span className={`collab-status collab-status--${task.status}`}>{statusLabels[task.status] ?? task.status}</span>
                </div>
                <button
                  className="pm-secondary-button"
                  onClick={() => navigate('/collaborator/projects', { state: { taskId: task.id } })}
                  type="button"
                >
                  Ver
                </button>
              </article>
            ))}
            {!observations.length && (
              <div className="pm-empty-state">No tienes observaciones pendientes.</div>
            )}
          </div>
        </aside>
      </div>
    </section>
  )
}

export { CollaboratorDashboard }