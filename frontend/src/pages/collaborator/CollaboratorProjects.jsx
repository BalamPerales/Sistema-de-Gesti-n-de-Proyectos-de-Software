import { useEffect, useMemo, useState } from 'react'
import { useLocation, useOutletContext } from 'react-router-dom'
import Swal from 'sweetalert2'
import { httpClient } from '../../api/httpClient.js'
import { DataTable } from '../../components/shared/DataTable.jsx'
import { SearchInput } from '../../components/shared/SearchInput.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useForm } from '../../hooks/useForm.js'
import { toApiCollection, unwrapApiResponse } from '../../utils/apiResponse.js'
import { formatDate } from '../../utils/formatters.js'
import '../../styles/pm.css'
import '../../styles/collaborator.css'

const emptyEvidenceForm = {
  file: null,
  link: '',
  notes: '',
  evidenceId: '',
}

const statusLabels = {
  approved: 'Aprobado',
  in_progress: 'En proceso',
  pending: 'Pendiente',
  returned: 'Devuelto',
  under_review: 'En revisión',
}

const formatProjectDate = (value) => {
  if (!value) return 'Sin fecha'
  const dateOnlyMatch = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!dateOnlyMatch) return formatDate(value)
  const [, year, month, day] = dateOnlyMatch
  return new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })
    .format(new Date(Number(year), Number(month) - 1, Number(day)))
}

const isValidHttpUrl = (value) => {
  if (!value) return true
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol)
  } catch {
    return false
  }
}

const CollaboratorProjects = () => {
  const { activeProjectId, activeProject } = useOutletContext()
  const { user } = useAuth()
  const location = useLocation()
  const requestedTaskId = location.state?.taskId ?? ''
  const { values, handleChange, reset } = useForm(emptyEvidenceForm)
  const [projects, setProjects] = useState([])
  const [tasks, setTasks] = useState([])
  const [projectFilter, setProjectFilter] = useState(activeProjectId || 'all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedTaskId, setSelectedTaskId] = useState(requestedTaskId)
  const [isModalOpen, setIsModalOpen] = useState(Boolean(requestedTaskId))
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true
    const loadAssignedWork = async () => {
      setIsLoading(true)
      setError('')
      try {
        const userId = encodeURIComponent(user?.id ?? user?.email ?? '')
        const [projectResult, taskResult] = await Promise.all([
          httpClient.get(`/collaborator/projects?userId=${userId}`),
          httpClient.get(`/collaborator/deliverables?userId=${userId}`),
        ])
        if (!isMounted) return
        setProjects(toApiCollection(projectResult))
        setTasks(toApiCollection(taskResult))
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
  }, [user?.email, user?.id])

  const selectedTask = tasks.find((task) => task.id === selectedTaskId)
  const filteredTasks = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('es-MX')
    return tasks.filter((task) => {
      const matchesProject = projectFilter === 'all' || task.projectId === projectFilter
      const matchesStatus = statusFilter === 'all' || task.status === statusFilter
      const matchesSearch = !normalizedSearch
        || `${task.title} ${task.description} ${task.acceptanceCriteria} ${task.reviewObservations}`
          .toLocaleLowerCase('es-MX')
          .includes(normalizedSearch)
      return matchesProject && matchesStatus && matchesSearch
    })
  }, [projectFilter, search, statusFilter, tasks])

  const openEvidenceModal = (task) => {
    const latestEvidence = task.evidences?.[0]
    setSelectedTaskId(task.id)
    reset({
      file: null,
      link: latestEvidence?.link ?? '',
      notes: latestEvidence?.notes ?? '',
      evidenceId: latestEvidence?.id ?? '',
    })
    setIsModalOpen(true)
  }

  const closeEvidenceModal = () => {
    setIsModalOpen(false)
    setSelectedTaskId('')
    reset({ ...emptyEvidenceForm })
  }

  const handleSaveEvidence = async (event) => {
    event.preventDefault()
    if (!selectedTask) return

    const link = values.link.trim()
    const notes = values.notes.trim()
    if (!values.file && !link && !notes) {
      await Swal.fire({
        icon: 'warning',
        title: 'Agrega una evidencia',
        text: 'Adjunta un archivo, pega un enlace o escribe una nota antes de continuar.',
        confirmButtonText: 'Entendido',
      })
      return
    }
    if (!isValidHttpUrl(link)) {
      await Swal.fire({
        icon: 'warning',
        title: 'Enlace inválido',
        text: 'Usa un enlace completo que comience con http:// o https://.',
        confirmButtonText: 'Entendido',
      })
      return
    }
    if (values.file && values.file.size > 10 * 1024 * 1024) {
      await Swal.fire({
        icon: 'warning',
        title: 'Archivo demasiado grande',
        text: 'El archivo de evidencia no puede superar 10 MB.',
        confirmButtonText: 'Entendido',
      })
      return
    }

    const confirmation = await Swal.fire({
      icon: 'question',
      title: 'Enviar evidencia a revisión',
      text: `La evidencia se asociará a "${selectedTask.title}" y cambiará su estado a En revisión.`,
      showCancelButton: true,
      confirmButtonText: 'Enviar evidencia',
      cancelButtonText: 'Seguir editando',
    })
    if (!confirmation.isConfirmed) return

    setIsSaving(true)
    setError('')
    try {
      const payload = new FormData()
      payload.append('projectId', selectedTask.projectId)
      payload.append('userId', String(user?.id ?? user?.email ?? ''))
      payload.append('fileName', values.file?.name ?? '')
      payload.append('link', link)
      payload.append('notes', notes)
      payload.append('evidenceId', values.evidenceId)
      if (values.file) payload.append('file', values.file)

      const result = unwrapApiResponse(await httpClient.post(
        `/collaborator/deliverables/${encodeURIComponent(selectedTask.id)}/evidence?projectId=${encodeURIComponent(selectedTask.projectId)}&userId=${encodeURIComponent(user?.id ?? user?.email ?? '')}`,
        payload,
      ))
      const savedTask = result?.task ?? result
      setTasks((current) => current.map((task) => (
        task.id === savedTask.id ? savedTask : task
      )))
      closeEvidenceModal()
      await Swal.fire({
        icon: 'success',
        title: 'Evidencia enviada',
        text: 'La tarea quedó En revisión para validación del responsable.',
        timer: 1700,
        showConfirmButton: false,
      })
    } catch (requestError) {
      setError(requestError.message || 'No se pudo guardar la evidencia.')
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo enviar',
        text: requestError.message || 'Verifica la evidencia e intenta de nuevo.',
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
      label: 'Evidencia',
      render: (task) => {
        const evidence = task.evidences?.[0]
        return evidence
          ? (
            <div className="collab-evidence-list">
              {evidence.link
                ? <a href={evidence.link} rel="noreferrer" target="_blank">{evidence.fileName || evidence.link}</a>
                : <strong>{evidence.fileName || 'Nota adjunta'}</strong>}
              {evidence.notes && <small>{evidence.notes}</small>}
            </div>
          )
          : <span className="pm-muted-cell">Sin evidencia</span>
      },
      exportValue: (task) => task.evidences?.[0]?.fileName ?? task.evidences?.[0]?.link ?? '',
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
          {task.evidences?.length ? 'Actualizar evidencia' : 'Subir evidencia'}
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
          <p>Consulta criterios, estados y evidencias de las actividades que tienes asignadas.</p>
        </div>
        <span className="pm-status-pill"><i /> {activeProject?.status ?? 'Proyecto asignado'}</span>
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
          <span>Proyecto activo: {activeProject?.name ?? '—'}</span>
        </div>
      </section>

      {isModalOpen && selectedTask && (
        <div className="pm-modal-backdrop">
          <section aria-labelledby="collab-evidence-title" aria-modal="true" className="pm-modal" role="dialog">
            <div className="pm-modal-heading">
              <div>
                <span className="pm-eyebrow">EVIDENCIA DE ENTREGA</span>
                <h2 id="collab-evidence-title">{selectedTask.title}</h2>
              </div>
              <button aria-label="Cerrar modal" className="pm-icon-button" onClick={closeEvidenceModal} type="button">
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            <form className="pm-form" onSubmit={handleSaveEvidence}>
              <label className="pm-form-field">
                <span>Archivo de evidencia</span>
                <input accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx,.zip" name="file" onChange={handleChange} type="file" />
                <small className="collab-form-help">Opcional · máximo 10 MB. También puedes compartir un enlace o una nota.</small>
                {values.file && <span className="collab-file-name"><i className="fa-solid fa-paperclip" /> {values.file.name}</span>}
              </label>
              <label className="pm-form-field">
                <span>Enlace de referencia</span>
                <input name="link" onChange={handleChange} placeholder="https://…" type="url" value={values.link} />
              </label>
              <label className="pm-form-field">
                <span>Notas de entrega</span>
                <textarea name="notes" onChange={handleChange} placeholder="Describe qué contiene la evidencia o qué se debe revisar…" rows="4" value={values.notes} />
              </label>
              <div className="pm-change-notice">
                <i className="fa-solid fa-circle-info" />
                Al enviar, la actividad cambiará a En revisión.
              </div>
              <div className="pm-modal-actions">
                <button className="pm-secondary-button" onClick={closeEvidenceModal} type="button">Cancelar</button>
                <button className="pm-primary-button" disabled={isSaving} type="submit">
                  <i className={`fa-solid ${isSaving ? 'fa-spinner fa-spin' : 'fa-paper-plane'}`} />
                  {isSaving ? 'Enviando…' : 'Enviar a revisión'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  )
}

export { CollaboratorProjects }
