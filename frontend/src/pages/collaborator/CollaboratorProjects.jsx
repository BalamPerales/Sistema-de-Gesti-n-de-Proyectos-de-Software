import { useEffect, useMemo, useState } from 'react'
import { useLocation, useOutletContext } from 'react-router-dom'
import Swal from 'sweetalert2'
import { httpClient } from '../../api/httpClient.jsx'
import { DataTable } from '../../components/shared/DataTable.jsx'
import { SearchInput } from '../../components/shared/SearchInput.jsx'
import { useAuth } from '../../hooks/useAuth.jsx'
import { ActualizarEvidenciaModal } from '../../components/modals/ActualizarEvidenciaModal.jsx'
import { unwrapApiResponse } from '../../utils/apiResponse.jsx'
import { formatDate } from '../../utils/formatters.jsx'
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

const normalizeProject = (item) => ({
  id: String(item.id ?? ''),
  name: item.nombre ?? item.name ?? 'Proyecto',
  status: item.estado ?? item.status ?? 'En curso',
})

const normalizeTask = (item) => {
  const latestReview = Array.isArray(item.revisiones) && item.revisiones.length
    ? item.revisiones[item.revisiones.length - 1]
    : null
  const evidenceNote = item.notes ?? item.link ?? item.fileName ?? ''
  const evidences = evidenceNote
    ? [{
        id: item.evidenceId ?? `ev-${item.id}`,
        fileName: item.fileName ?? '',
        link: item.link ?? '',
        notes: item.notes ?? '',
      }]
    : (Array.isArray(item.evidences) ? item.evidences : [])

  return {
    id: item.id,
    projectId: String(item.proyecto_id ?? item.projectId ?? ''),
    projectName: item.proyecto?.nombre ?? '',
    title: item.titulo ?? item.title ?? 'Entregable',
    description: item.descripcion ?? item.description ?? '',
    acceptanceCriteria: item.criterios_aceptacion ?? item.acceptanceCriteria ?? 'Cumplir alcance y validación del PM.',
    dueDate: item.fecha_limite ?? item.fecha_entrega ?? item.dueDate ?? '',
    completedAt: item.fecha_entrega_real ?? item.completedAt ?? '',
    status: normalizeStatus(item.estado ?? item.status),
    progress: Number(item.avance_reportado ?? item.avance ?? item.progress ?? 0) || 0,
    reviewObservations:
      item.observaciones_revision
      ?? item.observaciones
      ?? latestReview?.observaciones
      ?? latestReview?.comentario
      ?? item.reviewObservations
      ?? '',
    evidences,
  }
}

const formatProjectDate = (value) => {
  if (!value) return 'Sin fecha'
  const dateOnlyMatch = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!dateOnlyMatch) return formatDate(value)
  const [, year, month, day] = dateOnlyMatch
  return new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })
    .format(new Date(Number(year), Number(month) - 1, Number(day)))
}

const CollaboratorProjects = () => {
  const { activeProjectId, activeProject } = useOutletContext()
  const { user } = useAuth()
  const location = useLocation()
  const requestedTaskId = location.state?.taskId ?? ''
  const [projects, setProjects] = useState([])
  const [tasks, setTasks] = useState([])
  const [projectFilter, setProjectFilter] = useState(activeProjectId ? String(activeProjectId) : 'all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedTaskId, setSelectedTaskId] = useState(requestedTaskId)
  const [isModalOpen, setIsModalOpen] = useState(Boolean(requestedTaskId))
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (activeProjectId) {
      setProjectFilter(String(activeProjectId))
    }
  }, [activeProjectId])

  useEffect(() => {
    let isMounted = true
    const loadAssignedWork = async () => {
      setIsLoading(true)
      setError('')
      try {
        const [projectRes, taskRes] = await Promise.all([
          httpClient.get('/colaborador/proyectos'),
          httpClient.get('/colaborador/entregables'),
        ])
        if (!isMounted) return

        const projPayload = unwrapApiResponse(projectRes)
        const rawProjects = Array.isArray(projPayload?.proyectos)
          ? projPayload.proyectos
          : Array.isArray(projPayload) ? projPayload : []

        const taskPayload = unwrapApiResponse(taskRes)
        const rawTasks = Array.isArray(taskPayload?.entregables)
          ? taskPayload.entregables
          : Array.isArray(taskPayload) ? taskPayload : []

        setProjects(rawProjects.map(normalizeProject))
        setTasks(rawTasks.map(normalizeTask))
      } catch (requestError) {
        if (isMounted) setError(requestError.message || 'No se pudieron cargar tus proyectos y tareas.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadAssignedWork()
    return () => {
      isMounted = false
    }
  }, [user?.id])

  const selectedTask = tasks.find((task) => String(task.id) === String(selectedTaskId))

  const filteredTasks = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('es-MX')
    return tasks.filter((task) => {
      const matchesProject = projectFilter === 'all' || String(task.projectId) === String(projectFilter)
      const matchesStatus = statusFilter === 'all' || task.status === statusFilter
      const matchesSearch = !normalizedSearch
        || `${task.title} ${task.description} ${task.acceptanceCriteria} ${task.reviewObservations}`
          .toLocaleLowerCase('es-MX')
          .includes(normalizedSearch)
      return matchesProject && matchesStatus && matchesSearch
    })
  }, [projectFilter, search, statusFilter, tasks])

  const openEvidenceModal = (task) => {
    setSelectedTaskId(task.id)
    setIsModalOpen(true)
  }

  const closeEvidenceModal = () => {
    setIsModalOpen(false)
    setSelectedTaskId('')
  }

  const handleSaveEvidence = async (evidence) => {
    if (!selectedTask) return

    setIsSaving(true)
    setError('')
    try {
      const progressValue = Number(evidence.progress ?? selectedTask.progress ?? 0)
      if (!Number.isFinite(progressValue) || progressValue < 0 || progressValue > 100) {
        throw new Error('El porcentaje de avance debe estar entre 0% y 100%.')
      }

      const rawResult = unwrapApiResponse(await httpClient.patch(
        `/colaborador/entregables/${encodeURIComponent(selectedTask.id)}/avance`,
        {
          avance_reportado: progressValue,
          enviar_a_revision: true,
        },
      ))
      const updatedEntity = rawResult?.entregable ?? rawResult
      const nextEvidence = {
        id: evidence.evidenceId || `evi-${Date.now()}`,
        fileName: evidence.fileName || '',
        link: evidence.link || '',
        notes: evidence.notes || '',
      }

      setTasks((current) => current.map((task) => {
        if (String(task.id) !== String(selectedTask.id)) return task
        const normalizedUpdated = normalizeTask({
          ...task,
          ...updatedEntity,
          avance_reportado: updatedEntity?.avance_reportado ?? progressValue,
          estado: updatedEntity?.estado ?? 'en_revision',
        })
        return {
          ...normalizedUpdated,
          evidences: (nextEvidence.fileName || nextEvidence.link || nextEvidence.notes)
            ? [nextEvidence, ...(task.evidences ?? [])]
            : task.evidences,
        }
      }))

      closeEvidenceModal()
      await Swal.fire({
        icon: 'success',
        title: 'Avance y evidencia enviados',
        text: rawResult?.message || 'La tarea quedó En revisión para validación del responsable.',
        timer: 1700,
        showConfirmButton: false,
      })
    } catch (requestError) {
      setError(requestError.message || 'No se pudo guardar el avance.')
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo enviar',
        text: requestError.message || 'Verifica los datos e intenta de nuevo.',
        confirmButtonText: 'Aceptar',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const columns = [
    {
      key: 'title',
      label: 'Actividad',
      render: (task) => (
        <div className="collab-task-title">
          <strong>{task.title}</strong>
          <small>{task.description}</small>
        </div>
      ),
      exportValue: (task) => task.title,
    },
    {
      key: 'acceptanceCriteria',
      label: 'Criterios de aceptación',
      render: (task) => <span className="collab-cell-copy">{task.acceptanceCriteria}</span>,
    },
    {
      key: 'dueDate',
      label: 'Fecha programada / real',
      className: 'admin-cell-nowrap',
      accessor: (task) => task.completedAt
        ? `${formatProjectDate(task.dueDate)} / ${formatProjectDate(task.completedAt)}`
        : formatProjectDate(task.dueDate),
    },
    {
      key: 'status',
      label: 'Estado',
      render: (task) => <span className={`collab-status collab-status--${task.status}`}>{statusLabels[task.status] ?? task.status}</span>,
      exportValue: (task) => statusLabels[task.status] ?? task.status,
    },
    {
      key: 'evidences',
      label: 'Evidencia / Avance',
      render: (task) => {
        const evidence = task.evidences?.[0]
        return (
          <div className="collab-evidence-list">
            <strong>Avance: {task.progress}%</strong>
            {evidence && (evidence.link
              ? <a href={evidence.link} rel="noreferrer" target="_blank">{evidence.fileName || evidence.link}</a>
              : <span>{evidence.fileName || evidence.notes || ''}</span>)}
          </div>
        )
      },
      exportValue: (task) => `${task.progress}%`,
    },
    {
      key: 'reviewObservations',
      label: 'Observaciones',
      render: (task) => task.status === 'returned'
        ? <span className="collab-review-note">{task.reviewObservations || 'Revisa las observaciones del responsable.'}</span>
        : <span className="pm-muted-cell">—</span>,
    },
    {
      key: 'actions',
      label: 'Acciones',
      render: (task) => (
        <button
          className="pm-primary-button pm-small-button"
          onClick={() => openEvidenceModal(task)}
          type="button"
        >
          <i className="fa-solid fa-paperclip" />
          {task.evidences?.length ? 'Actualizar evidencia' : 'Reportar avance'}
        </button>
      ),
      exportValue: () => '',
    },
  ]

  return (
    <section className="pm-page collab-page">
      <header className="pm-page-header">
        <div>
          <span className="pm-eyebrow">SEGUIMIENTO PERSONAL</span>
          <h1>Mis Proyectos y Tareas</h1>
          <p>Consulta criterios, estados y reporta avances de las actividades asignadas.</p>
        </div>
        <span className="pm-status-pill"><i /> {activeProject?.status ?? activeProject?.estado ?? 'Proyecto asignado'}</span>
      </header>

      {error && <div className="pm-alert" role="alert">{error}</div>}
      <section className="pm-panel collab-panel">
        <div className="collab-filter-row">
          <label className="collab-project-filter">
            <span>Proyecto asignado</span>
            <select onChange={(event) => setProjectFilter(event.target.value)} value={projectFilter}>
              <option value="all">Todos mis proyectos</option>
              {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
            </select>
          </label>
          <label className="collab-project-filter">
            <span>Estado</span>
            <select onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
              <option value="all">Todos los estados</option>
              {Object.entries(statusLabels).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
            </select>
          </label>
          <SearchInput
            label="Buscar mis tareas"
            onChange={setSearch}
            placeholder="Actividad, criterio u observación…"
            value={search}
          />
        </div>
        <DataTable
          ariaLabel="Proyectos y tareas asignados al colaborador"
          className="admin-print-target"
          columns={columns}
          emptyMessage={isLoading ? 'Cargando tus proyectos…' : 'No hay tareas con esos filtros.'}
          rows={filteredTasks}
        />
        <div className="admin-table-footer">
          <span>{filteredTasks.length} de {tasks.length} tareas asignadas</span>
          <span>Proyecto activo: {activeProject?.name ?? activeProject?.nombre ?? '—'}</span>
        </div>
      </section>

      <ActualizarEvidenciaModal
        initialValue={{
          ...(selectedTask?.evidences?.[0] ?? {}),
          progress: selectedTask?.progress ?? 0,
        }}
        isSaving={isSaving}
        onClose={closeEvidenceModal}
        onSubmit={handleSaveEvidence}
        open={isModalOpen && Boolean(selectedTask)}
        task={selectedTask}
      />
    </section>
  )
}

export { CollaboratorProjects }
