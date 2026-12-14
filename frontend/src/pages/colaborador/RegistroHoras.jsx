import { useContext, useEffect, useMemo, useState } from 'react'
import { useLocation, useOutletContext } from 'react-router-dom'
import Swal from 'sweetalert2'
import { BarraExportacion as ExportToolbar } from '../../components/BarraExportacion.jsx'
import { CampoBusqueda as SearchInput } from '../../components/CampoBusqueda.jsx'
import { TablaDatos as DataTable } from '../../components/TablaDatos.jsx'
import { ActualizarEvidenciaModal } from '../../components/modales/ActualizarEvidenciaModal.jsx'
import Contexto from '../../context/Contexto.jsx'
import { clienteHttp as httpClient } from '../../context/servicios/clienteHttp.js'
import { formatearFecha as formatDate, formatearNumero as formatNumber } from '../../context/servicios/formateadores.js'
import { aColeccionApi as toApiCollection, desempaquetarRespuesta as unwrapApiResponse } from '../../context/servicios/respuestaApi.js'
import { useFormulario as useForm } from '../../context/servicios/useFormulario.js'

const emptyHourForm = {
  projectId: '',
  taskId: '',
  hours: '',
  progress: 0,
  description: '',
  evidenceFile: null,
  evidenceFileName: '',
  evidenceLink: '',
  evidenceNotes: '',
}

const hourFormRules = {
  projectId: { required: true },
  taskId: { required: true },
  hours: { required: true },
  progress: { required: true },
  description: { required: true, minLength: 8 },
}

const statusLabels = {
  approved: 'Aprobado',
  pending: 'Pendiente',
  returned: 'Devuelto',
  draft: 'Borrador',
}

const localDateValue = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const getWeekRange = () => {
  const today = new Date()
  const start = new Date(today)
  start.setDate(today.getDate() - ((today.getDay() + 6) % 7))
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  return { start: localDateValue(start), end: localDateValue(end) }
}

const formatProjectDate = (value) => {
  if (!value) return '—'
  const dateOnlyMatch = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!dateOnlyMatch) return formatDate(value)
  const [, year, month, day] = dateOnlyMatch
  return new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })
    .format(new Date(Number(year), Number(month) - 1, Number(day)))
}

const RegistroHoras = () => {
  const {
    proyectoActivoId: activeProjectId,
    proyectoActivo: activeProject,
    seleccionarProyectoActivo: selectActiveProject,
  } = useOutletContext()
  const { usuario: user } = useContext(Contexto)
  const location = useLocation()
  const initialValues = {
    ...emptyHourForm,
    projectId: activeProjectId ?? '',
    taskId: location.state?.taskId ?? '',
  }
  const { values, errors, handleChange, reset, setFieldValue, validate } = useForm(initialValues, hourFormRules)
  const [projects, setProjects] = useState([])
  const [tasks, setTasks] = useState([])
  const [entries, setEntries] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [weekRange] = useState(getWeekRange)
  const [isLoadingProjects, setIsLoadingProjects] = useState(true)
  const [isLoadingHistory, setIsLoadingHistory] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isEvidenceModalOpen, setIsEvidenceModalOpen] = useState(false)
  const [error, setError] = useState('')
  const selectedProjectId = values.projectId || activeProjectId || ''
  const selectedTask = tasks.find((task) => task.id === values.taskId)

  const handleAttachEvidence = async (evidence) => {
    setFieldValue('evidenceFile', evidence.file)
    setFieldValue('evidenceFileName', evidence.fileName)
    setFieldValue('evidenceLink', evidence.link)
    setFieldValue('evidenceNotes', evidence.notes)
    setFieldValue('progress', String(evidence.progress))
    setIsEvidenceModalOpen(false)
    await Swal.fire({
      icon: 'success',
      title: 'Evidencia adjuntada',
      text: 'Se enviará junto con el registro de horas.',
      timer: 1400,
      showConfirmButton: false,
    })
  }

  useEffect(() => {
    let isMounted = true
    const loadProjects = async () => {
      try {
        const userId = encodeURIComponent(user?.id ?? user?.email ?? '')
        const result = await httpClient.get(`/collaborator/projects?userId=${userId}`)
        if (isMounted) setProjects(toApiCollection(result))
      } catch (requestError) {
        if (isMounted) setError(requestError.message || 'No se pudieron cargar los proyectos asignados.')
      } finally {
        if (isMounted) setIsLoadingProjects(false)
      }
    }

    loadProjects()
    return () => {
      isMounted = false
    }
  }, [user?.email, user?.id])

  useEffect(() => {
    if (!selectedProjectId) return undefined

    let isMounted = true
    const loadProjectData = async () => {
      setIsLoadingHistory(true)
      setError('')
      try {
        const userId = encodeURIComponent(user?.id ?? user?.email ?? '')
        const projectQuery = `projectId=${encodeURIComponent(selectedProjectId)}&userId=${userId}`
        const historyQuery = `${projectQuery}&startDate=${weekRange.start}&endDate=${weekRange.end}`
        const [taskResult, hourResult] = await Promise.all([
          httpClient.get(`/collaborator/deliverables?${projectQuery}`),
          httpClient.get(`/collaborator/hours?${historyQuery}`),
        ])
        if (isMounted) {
          setTasks(toApiCollection(taskResult))
          setEntries(toApiCollection(hourResult))
        }
      } catch (requestError) {
        if (isMounted) setError(requestError.message || 'No se pudo cargar el historial semanal.')
      } finally {
        if (isMounted) setIsLoadingHistory(false)
      }
    }

    loadProjectData()
    return () => {
      isMounted = false
    }
  }, [selectedProjectId, user?.email, user?.id, weekRange.end, weekRange.start])

  const filteredEntries = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('es-MX')
    return entries.filter((entry) => {
      const matchesSearch = !normalizedSearch
        || `${entry.task} ${entry.description} ${entry.reviewNote ?? ''}`
          .toLocaleLowerCase('es-MX')
          .includes(normalizedSearch)
      const matchesStatus = statusFilter === 'all' || entry.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [entries, search, statusFilter])

  const handleProjectChange = (event) => {
    const projectId = event.target.value
    reset({ ...emptyHourForm, projectId })
    if (!projectId) {
      setTasks([])
      setEntries([])
      setIsLoadingHistory(false)
    }
    if (projectId !== activeProjectId) selectActiveProject(projectId)
  }

  const submitRecord = async (event, status) => {
    event.preventDefault()
    if (!validate()) {
      await Swal.fire({
        icon: 'warning',
        title: 'Revisa el registro',
        text: 'Completa el proyecto, la tarea, las horas, el avance y una descripción del trabajo.',
        confirmButtonText: 'Entendido',
      })
      return
    }

    const hoursValue = Number(values.hours)
    const progressValue = Number(values.progress)
    if (!Number.isFinite(hoursValue) || hoursValue <= 0 || hoursValue > 24) {
      await Swal.fire({
        icon: 'warning',
        title: 'Horas fuera de rango',
        text: 'Registra más de 0 y hasta 24 horas por entrada.',
        confirmButtonText: 'Entendido',
      })
      return
    }
    if (!Number.isFinite(progressValue) || progressValue < 0 || progressValue > 100) {
      await Swal.fire({
        icon: 'warning',
        title: 'Avance fuera de rango',
        text: 'El porcentaje de avance debe estar entre 0% y 100%.',
        confirmButtonText: 'Entendido',
      })
      return
    }
    if (values.evidenceFile && values.evidenceFile.size > 10 * 1024 * 1024) {
      await Swal.fire({
        icon: 'warning',
        title: 'Archivo demasiado grande',
        text: 'El archivo opcional no puede superar 10 MB.',
        confirmButtonText: 'Entendido',
      })
      return
    }

    if (status === 'pending') {
      const confirmation = await Swal.fire({
        icon: 'question',
        title: 'Enviar horas a validación',
        text: `${hoursValue} horas quedarán asociadas a ${tasks.find((task) => task.id === values.taskId)?.title ?? 'la tarea seleccionada'}.`,
        showCancelButton: true,
        confirmButtonText: 'Enviar registro',
        cancelButtonText: 'Seguir editando',
      })
      if (!confirmation.isConfirmed) return
    }

    setIsSaving(true)
    setError('')
    try {
      const payload = new FormData()
      payload.append('projectId', selectedProjectId)
      payload.append('userId', String(user?.id ?? user?.email ?? ''))
      payload.append('taskId', values.taskId)
      payload.append('hours', String(hoursValue))
      payload.append('progress', String(progressValue))
      payload.append('description', values.description.trim())
      payload.append('status', status)
      payload.append('fileName', values.evidenceFile?.name ?? values.evidenceFileName)
      payload.append('evidenceLink', values.evidenceLink)
      payload.append('evidenceNotes', values.evidenceNotes)
      if (values.evidenceFile) payload.append('file', values.evidenceFile)

      const entry = unwrapApiResponse(await httpClient.post('/collaborator/hours', payload))
      setEntries((current) => [entry, ...current])
      reset({ ...emptyHourForm, projectId: selectedProjectId })
      await Swal.fire({
        icon: 'success',
        title: status === 'draft' ? 'Borrador guardado' : 'Registro enviado',
        text: status === 'draft'
          ? 'Puedes continuar editando este registro desde el historial.'
          : 'El registro quedó pendiente de validación.',
        timer: 1800,
        showConfirmButton: false,
      })
    } catch (requestError) {
      setError(requestError.message || 'No se pudo registrar el avance.')
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo guardar',
        text: requestError.message || 'Verifica los datos e intenta de nuevo.',
        confirmButtonText: 'Aceptar',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const columns = [
    {
      key: 'date',
      label: 'Semana / Fecha',
      className: 'admin-cell-nowrap',
      accessor: (entry) => formatProjectDate(entry.date),
    },
    {
      key: 'projectId',
      label: 'Proyecto',
      accessor: (entry) => projects.find((project) => project.id === entry.projectId)?.name ?? 'Proyecto asignado',
    },
    { key: 'task', label: 'Tarea', accessor: (entry) => entry.task },
    { key: 'hours', label: 'Horas', accessor: (entry) => `${formatNumber(entry.hours)} h` },
    {
      key: 'progress',
      label: 'Avance',
      render: (entry) => (
        <div className="collab-progress-cell">
          <div className="pm-progress-track"><span style={{ width: `${Math.min(100, Math.max(0, Number(entry.progress) || 0))}%` }} /></div>
          <small>{Number(entry.progress) || 0}%</small>
        </div>
      ),
      exportValue: (entry) => `${Number(entry.progress) || 0}%`,
    },
    {
      key: 'status',
      label: 'Estado',
      render: (entry) => <span className={`collab-status collab-status--${entry.status}`}>{statusLabels[entry.status] ?? entry.status}</span>,
      exportValue: (entry) => statusLabels[entry.status] ?? entry.status,
    },
    {
      key: 'reviewNote',
      label: 'Observaciones',
      render: (entry) => entry.reviewNote
        ? <span className="collab-review-note">{entry.reviewNote}</span>
        : <span className="pm-muted-cell">{entry.description}</span>,
    },
    {
      key: 'evidence',
      label: 'Evidencia',
      render: (entry) => entry.evidenceLink
        ? <a href={entry.evidenceLink} rel="noreferrer" target="_blank">{entry.evidenceFileName || 'Abrir evidencia'}</a>
        : <span>{entry.evidenceFileName || '—'}</span>,
      exportValue: (entry) => entry.evidenceFileName || entry.evidenceLink || '',
    },
  ]

  return (
    <section className="pm-page collab-page">
      <header className="pm-page-header">
        <div>
          <span className="pm-eyebrow">REGISTRO DE TIEMPO Y AVANCES</span>
          <h1>Registro de Horas y Avances</h1>
          <p>Documenta el trabajo realizado y envía tus avances a validación.</p>
        </div>
        <span className="pm-status-pill"><i /> {activeProject?.name ?? 'Proyecto activo'}</span>
      </header>

      {error && <div className="pm-alert" role="alert">{error}</div>}
      <div className="collab-hours-layout">
        <section className="pm-panel collab-hours-form">
          <div className="collab-panel-heading">
            <div><span className="pm-eyebrow">NUEVO REGISTRO</span><h2>Horas y avance</h2></div>
            <span className="pm-count-chip"><i className="fa-solid fa-calendar-week" /> Semana actual</span>
          </div>
          <form onSubmit={(event) => submitRecord(event, 'pending')}>
            <div className="collab-hours-fields">
              <label className="pm-form-field">
                <span>Proyecto asignado</span>
                <select
                  aria-invalid={Boolean(errors.projectId)}
                  name="projectId"
                  onChange={handleProjectChange}
                  value={selectedProjectId}
                >
                  <option value="">Selecciona un proyecto</option>
                  {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
                </select>
                {errors.projectId && <small className="collab-form-error">{errors.projectId}</small>}
              </label>
              <label className="pm-form-field">
                <span>Tarea / entregable</span>
                <select aria-invalid={Boolean(errors.taskId)} name="taskId" onChange={handleChange} value={values.taskId}>
                  <option value="">Selecciona una tarea</option>
                  {tasks.map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}
                </select>
                {errors.taskId && <small className="collab-form-error">{errors.taskId}</small>}
              </label>
              <label className="pm-form-field">
                <span>Total de horas</span>
                <input
                  aria-invalid={Boolean(errors.hours)}
                  max="24"
                  name="hours"
                  onChange={handleChange}
                  placeholder="Ej. 4.5"
                  step="any"
                  type="number"
                  value={values.hours}
                />
                {errors.hours && <small className="collab-form-error">{errors.hours}</small>}
                <small className="collab-form-help">Mayor que 0 y máximo 24 horas por registro.</small>
              </label>
              <label className="pm-form-field">
                <span>Porcentaje de avance</span>
                <input
                  aria-invalid={Boolean(errors.progress)}
                  max="100"
                  min="0"
                  name="progress"
                  onChange={handleChange}
                  type="number"
                  value={values.progress}
                />
                {errors.progress && <small className="collab-form-error">{errors.progress}</small>}
              </label>
              <label className="pm-form-field collab-hours-description">
                <span>Descripción técnica del trabajo realizado</span>
                <textarea
                  aria-invalid={Boolean(errors.description)}
                  name="description"
                  onChange={handleChange}
                  placeholder="Describe actividades, resultados y bloqueos…"
                  rows="3"
                  value={values.description}
                />
                {errors.description && <small className="collab-form-error">{errors.description}</small>}
              </label>
              <div className="pm-form-field collab-hours-evidence">
                <span>Evidencia opcional</span>
                <button
                  className="pm-secondary-button"
                  disabled={!selectedTask}
                  onClick={() => setIsEvidenceModalOpen(true)}
                  type="button"
                >
                  <i className="fa-solid fa-paperclip" /> {values.evidenceFileName || values.evidenceLink || values.evidenceNotes ? 'Actualizar evidencia' : 'Adjuntar evidencia'}
                </button>
                <small className="collab-form-help">La evidencia se incluirá al enviar este registro.</small>
              </div>
            </div>
            <div className="collab-form-actions">
              <button
                className="pm-secondary-button"
                disabled={isSaving || isLoadingProjects || !projects.length}
                onClick={(event) => submitRecord(event, 'draft')}
                type="button"
              >
                <i className="fa-solid fa-floppy-disk" /> Guardar borrador
              </button>
              <button className="pm-primary-button" disabled={isSaving || isLoadingProjects || !projects.length} type="submit">
                <i className={`fa-solid ${isSaving ? 'fa-spinner fa-spin' : 'fa-paper-plane'}`} />
                {isSaving ? 'Enviando…' : 'Enviar a validación'}
              </button>
            </div>
          </form>
        </section>

        <section className="pm-panel collab-panel">
          <div className="collab-panel-heading">
            <div><span className="pm-eyebrow">HISTORIAL SEMANAL</span><h2>Registros de horas</h2></div>
            <span className="collab-week-label">
              <strong>{formatProjectDate(weekRange.start)}</strong> – <strong>{formatProjectDate(weekRange.end)}</strong>
            </span>
          </div>
          <div className="collab-hours-table-toolbar">
            <SearchInput
              label="Buscar registros de horas"
              onChange={setSearch}
              placeholder="Proyecto, tarea u observación…"
              value={search}
            />
            <div className="pm-toolbar-filters">
              <label className="pm-filter-control">
                <span>Estado</span>
                <select aria-label="Filtrar horas por estado" onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
                  <option value="all">Todos</option>
                  {Object.entries(statusLabels).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
                </select>
              </label>
              <ExportToolbar columns={columns} filename="historial-horas-colaborador" rows={filteredEntries} />
            </div>
          </div>
          <DataTable
            ariaLabel="Historial semanal de horas del colaborador"
            className="admin-print-target"
            columns={columns}
            emptyMessage={isLoadingHistory ? 'Cargando registros…' : 'No hay registros para esta semana.'}
            rows={filteredEntries}
          />
          <div className="admin-table-footer">
            <span>{filteredEntries.length} de {entries.length} registros de esta semana</span>
            {isLoadingHistory && <span className="admin-loading-label">Actualizando historial…</span>}
          </div>
          <ActualizarEvidenciaModal
            initialValue={{
              fileName: values.evidenceFileName,
              link: values.evidenceLink,
              notes: values.evidenceNotes,
              progress: values.progress,
            }}
            onClose={() => setIsEvidenceModalOpen(false)}
            onSubmit={handleAttachEvidence}
            open={isEvidenceModalOpen}
            task={selectedTask}
          />
        </section>
      </div>
    </section>
  )
}

export { RegistroHoras }
export default RegistroHoras
