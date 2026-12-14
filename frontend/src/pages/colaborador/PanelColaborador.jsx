import { useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { TablaDatos as DataTable } from '../../components/TablaDatos.jsx'
import { TarjetaKpiProyecto as ProjectKpiCard } from '../../components/TarjetaKpiProyecto.jsx'
import Contexto from '../../context/Contexto.jsx'
import { clienteHttp as httpClient } from '../../context/servicios/clienteHttp.js'
import { formatearFecha as formatDate } from '../../context/servicios/formateadores.js'
import { desempaquetarRespuesta as unwrapApiResponse } from '../../context/servicios/respuestaApi.js'

const statusLabels = {
  approved: 'Aprobado',
  in_progress: 'En proceso',
  pending: 'Pendiente',
  returned: 'Devuelto',
  under_review: 'En revisión',
}

const EMPTY_TASKS = []

const formatProjectDate = (value) => {
  if (!value) return 'Sin fecha'
  const dateOnlyMatch = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!dateOnlyMatch) return formatDate(value)
  const [, year, month, day] = dateOnlyMatch
  return new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short' })
    .format(new Date(Number(year), Number(month) - 1, Number(day)))
}

const PanelColaborador = () => {
  const { proyectoActivoId: activeProjectId, proyectoActivo: activeProject } = useOutletContext()
  const { usuario: user } = useContext(Contexto)
  const navigate = useNavigate()
  const [dashboard, setDashboard] = useState(null)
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
        const userId = encodeURIComponent(user?.id ?? user?.email ?? '')
        const result = unwrapApiResponse(await httpClient.get(
          `/collaborator/dashboard?projectId=${encodeURIComponent(activeProjectId)}&userId=${userId}`,
        ))
        if (isMounted) {
          setDashboard(result)
          setLoadedProjectId(activeProjectId)
        }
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
  }, [activeProjectId, user?.email, user?.id])

  const currentDashboard = loadedProjectId === activeProjectId ? dashboard : null
  const tasks = currentDashboard?.tasks ?? EMPTY_TASKS
  const sortedTasks = useMemo(() => {
    const priorityRank = { Alta: 0, Media: 1, Baja: 2 }
    return [...tasks].sort((left, right) => (
      (priorityRank[left.priority] ?? 3) - (priorityRank[right.priority] ?? 3)
      || String(left.dueDate).localeCompare(String(right.dueDate))
    ))
  }, [tasks])
  const weeklyHours = Number(currentDashboard?.weeklyHours) || 0
  const weeklyTargetHours = Number(currentDashboard?.weeklyTargetHours) || 42
  const nextDelivery = currentDashboard?.nextDelivery
  const observations = tasks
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
      accessor: () => activeProject?.name ?? currentDashboard?.project?.name ?? '—',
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
            onClick={() => navigate('/colaborador/horas', { state: { taskId: task.id } })}
            type="button"
          >
            <i className="fa-solid fa-clock" /> Registrar horas
          </button>
          <button
            className="pm-primary-button"
            onClick={() => navigate('/colaborador/proyectos', { state: { taskId: task.id } })}
            type="button"
          >
            <i className="fa-solid fa-paperclip" /> Evidencia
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
          <p>Prioridades y avances de {activeProject?.name ?? currentDashboard?.project?.name ?? 'tu proyecto'}.</p>
        </div>
        <span className="pm-project-chip"><i className="fa-solid fa-diagram-project" /> {activeProject?.name ?? 'Proyecto activo'}</span>
      </header>

      {error && <div className="pm-alert" role="alert">{error}</div>}
      {!activeProjectId && <div className="pm-empty-state">Selecciona un proyecto asignado desde el encabezado.</div>}

      <div aria-busy={isLoading} className="pm-kpi-grid collab-kpi-grid">
        <ProjectKpiCard
          helper={`${currentDashboard?.pendingTasks ?? 0} pendientes · ${currentDashboard?.inProgressTasks ?? 0} en proceso`}
          icon="fa-list-check"
          title="Tareas Asignadas"
          tone="blue"
          value={isLoading ? '—' : currentDashboard?.tasksAssigned ?? tasks.length}
        />
        <ProjectKpiCard
          helper="Horas registradas esta semana"
          icon="fa-clock"
          progress={weeklyTargetHours ? weeklyHours / weeklyTargetHours * 100 : 0}
          title="Horas Registradas"
          tone="green"
          value={`${weeklyHours} / ${weeklyTargetHours} hrs`}
        />
        <ProjectKpiCard
          helper="A la espera de validación"
          icon="fa-hourglass-half"
          title="Entregas en Revisión"
          tone="amber"
          value={isLoading ? '—' : currentDashboard?.deliveriesInReview ?? 0}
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
            <span className="pm-count-chip"><i className="fa-solid fa-list" /> {tasks.length} tareas</span>
          </div>
          <DataTable
            ariaLabel="Tareas prioritarias del colaborador"
            className="admin-print-target"
            columns={columns}
            emptyMessage={isLoading ? 'Cargando tareas…' : 'No tienes tareas asignadas para este proyecto.'}
            rows={sortedTasks}
          />
          <div className="admin-table-footer">
            <span>{sortedTasks.length} tareas asignadas a {activeProject?.name ?? 'este proyecto'}</span>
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
                  onClick={() => navigate('/colaborador/proyectos', { state: { taskId: task.id } })}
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

export { PanelColaborador }
export default PanelColaborador
