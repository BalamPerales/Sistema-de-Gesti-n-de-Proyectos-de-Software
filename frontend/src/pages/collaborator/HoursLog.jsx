import { useEffect, useMemo, useState } from 'react'
import { useLocation, useOutletContext } from 'react-router-dom'
import Swal from 'sweetalert2'
import { httpClient } from '../../api/httpClient.jsx'
import { DataTable } from '../../components/shared/DataTable.jsx'
import { ExportToolbar } from '../../components/shared/ExportToolbar.jsx'
import { SearchInput } from '../../components/shared/SearchInput.jsx'
import { useAuth } from '../../hooks/useAuth.jsx'
import { useForm } from '../../hooks/useForm.jsx'
import { unwrapApiResponse } from '../../utils/apiResponse.jsx'
import { formatDate, formatNumber } from '../../utils/formatters.jsx'
import '../../styles/pm.css'
import '../../styles/collaborator.css'

const emptyHourForm = {
  projectId: '',
  taskId: '',
  workDate: '',
  hours: '',
  progress: 0,
  description: '',
}

const hourFormRules = {
  projectId: { required: true },
  taskId: { required: true },
  hours: { required: true },
  description: { required: true, minLength: 3 },
}

const statusLabels = {
  approved: 'Aprobado',
  aprobado: 'Aprobado',
  pending: 'Pendiente',
  pendiente: 'Pendiente',
  returned: 'Devuelto',
  rechazado: 'Rechazado',
  devuelto: 'Devuelto',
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

const normalizeStatus = (raw) => {
  const key = String(raw ?? 'pending').toLowerCase()
  const map = {
    aprobado: 'approved',
    approved: 'approved',
    pendiente: 'pending',
    pending: 'pending',
    rechazado: 'returned',
    devuelto: 'returned',
    returned: 'returned',
    borrador: 'draft',
    draft: 'draft',
  }
  return map[key] ?? key
}

const normalizeProject = (item) => ({
  id: String(item.id ?? ''),
  name: item.nombre ?? item.name ?? 'Proyecto',
})

const normalizeTask = (item) => ({
  id: String(item.id ?? ''),
  projectId: String(item.proyecto_id ?? item.projectId ?? ''),
  title: item.titulo ?? item.title ?? 'Entregable',
  progress: Number(item.avance_reportado ?? item.progress ?? 0) || 0,
})

const normalizeHourEntry = (item, projectsMap, tasksMap) => {
  const projectId = String(item.proyecto_id ?? item.projectId ?? '')
  const taskId = String(item.entregable_id ?? item.taskId ?? '')
  return {
    id: item.id,
    projectId,
    projectName: item.proyecto?.nombre ?? projectsMap.get(projectId) ?? 'Proyecto asignado',
    taskId,
    task: item.entregable?.titulo ?? tasksMap.get(taskId) ?? 'Entregable',
    date: String(item.fecha_trabajo ?? item.date ?? '').slice(0, 10),
    hours: Number(item.horas ?? item.hours ?? 0) || 0,
    progress: Number(item.avance_reportado ?? item.progress ?? 0) || 0,
    status: normalizeStatus(item.estado_aprobacion ?? item.status),
    description: item.descripcion_actividad ?? item.description ?? '',
    reviewNote: item.observaciones_revision ?? item.reviewNote ?? '',
  }
}

const formatProjectDate = (value) => {
  if (!value) return '—'
  const dateOnlyMatch = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!dateOnlyMatch) return formatDate(value)
  const [, year, month, day] = dateOnlyMatch
  return new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })
    .format(new Date(Number(year), Number(month) - 1, Number(day)))
}

const HoursLog = () => {
  const { activeProjectId, activeProject, selectActiveProject } = useOutletContext()
  const { user } = useAuth()
  const location = useLocation()
  const [todayDate] = useState(() => localDateValue(new Date()))
  const initialValues = {
    ...emptyHourForm,
    projectId: activeProjectId ? String(activeProjectId) : '',
    taskId: location.state?.taskId ? String(location.state.taskId) : '',
    workDate: todayDate,
  }
  const { values, errors, handleChange, reset, validate } = useForm(initialValues, hourFormRules)
  const [projects, setProjects] = useState([])
  const [allTasks, setAllTasks] = useState([])
  const [allEntries, setAllEntries] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [weekRange] = useState(getWeekRange)
  const [isLoadingProjects, setIsLoadingProjects] = useState(true)
  const [isLoadingHistory, setIsLoadingHistory] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  const selectedProjectId = String(values.projectId || activeProjectId || '')

  useEffect(() => {
    let isMounted = true
    const loadProjects = async () => {
      try {
        const res = await httpClient.get('/colaborador/proyectos')
        if (!isMounted) return
        const payload = unwrapApiResponse(res)
        const raw = Array.isArray(payload?.proyectos) ? payload.proyectos : Array.isArray(payload) ? payload : []
        setProjects(raw.map(normalizeProject))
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
  }, [user?.id])

  useEffect(() => {
    let isMounted = true
    const loadTasksAndHours = async () => {
      setIsLoadingHistory(true)
      setError('')
      try {
        const [taskRes, hourRes] = await Promise.all([
          httpClient.get('/colaborador/entregables'),
          httpClient.get('/colaborador/horas'),
        ])
        if (!isMounted) return

        const taskPayload = unwrapApiResponse(taskRes)
        const rawTasks = Array.isArray(taskPayload?.entregables)
          ? taskPayload.entregables
          : Array.isArray(taskPayload) ? taskPayload : []
        const normalizedTasks = rawTasks.map(normalizeTask)

        const hourPayload = unwrapApiResponse(hourRes)
        const rawHours = Array.isArray(hourPayload?.data)
          ? hourPayload.data
          : Array.isArray(hourPayload?.horas)
            ? hourPayload.horas
            : Array.isArray(hourPayload) ? hourPayload : []

        const projectsMap = new Map(projects.map((p) => [String(p.id), p.name]))
        const tasksMap = new Map(normalizedTasks.map((t) => [String(t.id), t.title]))

        setAllTasks(normalizedTasks)
        setAllEntries(rawHours.map((entry) => normalizeHourEntry(entry, projectsMap, tasksMap)))
      } catch (requestError) {
        if (isMounted) setError(requestError.message || 'No se pudo cargar el historial de horas.')
      } finally {
        if (isMounted) setIsLoadingHistory(false)
      }
    }

    loadTasksAndHours()
    return () => {
      isMounted = false
    }
  }, [projects, user?.id])

  const projectTasks = useMemo(() => (
    selectedProjectId
      ? allTasks.filter((task) => String(task.projectId) === selectedProjectId)
      : allTasks
  ), [allTasks, selectedProjectId])

  const entries = useMemo(() => (
    selectedProjectId
      ? allEntries.filter((entry) => String(entry.projectId) === selectedProjectId)
      : allEntries
  ), [allEntries, selectedProjectId])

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
    reset({
      ...emptyHourForm,
      projectId,
      workDate: values.workDate || localDateValue(new Date()),
    })
    if (projectId && projectId !== String(activeProjectId ?? '')) {
      selectActiveProject(projectId)
    }
  }

  const submitRecord = async (event) => {
    event.preventDefault()
    if (!validate()) {
      await Swal.fire({
        icon: 'warning',
        title: 'Revisa el registro',
        text: 'Completa el proyecto, la tarea, las horas y una descripción de la actividad.',
        confirmButtonText: 'Entendido',
      })
      return
    }

    const hoursValue = Number(values.hours)
    if (!Number.isFinite(hoursValue) || hoursValue < 0.25 || hoursValue > 24) {
      await Swal.fire({
        icon: 'warning',
        title: 'Horas fuera de rango',
        text: 'Registra entre 0.25 y 24 horas por entrada.',
        confirmButtonText: 'Entendido',
      })
      return
    }

    const workDate = values.workDate || localDateValue(new Date())
    const taskTitle = projectTasks.find((t) => String(t.id) === String(values.taskId))?.title ?? 'la tarea seleccionada'

    const confirmation = await Swal.fire({
      icon: 'question',
      title: 'Enviar horas a validación',
      text: `${hoursValue} horas quedarán asociadas a ${taskTitle}.`,
      showCancelButton: true,
      confirmButtonText: 'Enviar registro',
      cancelButtonText: 'Seguir editando',
    })
    if (!confirmation.isConfirmed) return

    setIsSaving(true)
    setError('')
    try {
      const rawRes = unwrapApiResponse(await httpClient.post(
        `/colaborador/entregables/${encodeURIComponent(values.taskId)}/horas`,
        {
          fecha_trabajo: workDate,
          horas: hoursValue,
          descripcion_actividad: values.description.trim(),
        },
      ))
      const created = rawRes?.registro ?? rawRes
      const projectsMap = new Map(projects.map((p) => [String(p.id), p.name]))
      const tasksMap = new Map(allTasks.map((t) => [String(t.id), t.title]))
      const normalizedEntry = normalizeHourEntry(
        {
          ...created,
          proyecto_id: created?.proyecto_id ?? selectedProjectId,
          entregable_id: created?.entregable_id ?? values.taskId,
          fecha_trabajo: created?.fecha_trabajo ?? workDate,
          horas: created?.horas ?? hoursValue,
          descripcion_actividad: created?.descripcion_actividad ?? values.description.trim(),
          estado_aprobacion: created?.estado_aprobacion ?? 'pendiente',
        },
        projectsMap,
        tasksMap,
      )

      setAllEntries((current) => [normalizedEntry, ...current])
      reset({
        ...emptyHourForm,
        projectId: selectedProjectId,
        workDate: localDateValue(new Date()),
      })
      await Swal.fire({
        icon: 'success',
        title: 'Registro enviado',
        text: rawRes?.message || 'Horas registradas y pendientes de aprobación.',
        timer: 1800,
        showConfirmButton: false,
      })
    } catch (requestError) {
      setError(requestError.message || 'No se pudo registrar las horas.')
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
      label: 'Fecha',
      className: 'admin-cell-nowrap',
      accessor: (entry) => formatProjectDate(entry.date),
    },
    {
      key: 'projectId',
      label: 'Proyecto',
      accessor: (entry) => entry.projectName || projects.find((project) => String(project.id) === String(entry.projectId))?.name || 'Proyecto asignado',
    },
    { key: 'task', label: 'Tarea', accessor: (entry) => entry.task },
    { key: 'hours', label: 'Horas', accessor: (entry) => `${formatNumber(entry.hours)} h` },
    {
      key: 'status',
      label: 'Estado',
      render: (entry) => <span className={`collab-status collab-status--${entry.status}`}>{statusLabels[entry.status] ?? entry.status}</span>,
      exportValue: (entry) => statusLabels[entry.status] ?? entry.status,
    },
    {
      key: 'reviewNote',
      label: 'Descripción / Observaciones',
      render: (entry) => entry.reviewNote
        ? <span className="collab-review-note">{entry.reviewNote}</span>
        : <span className="pm-muted-cell">{entry.description}</span>,
    },
  ]

  return (
    <section className="pm-page collab-page">
      <header className="pm-page-header">
        <div>
          <span className="pm-eyebrow">REGISTRO DE TIEMPO Y AVANCES</span>
          <h1>Registro de Horas y Avances</h1>
          <p>Documenta el trabajo realizado y envía tus horas a validación.</p>
        </div>
        <span className="pm-status-pill"><i /> {activeProject?.name ?? activeProject?.nombre ?? 'Proyecto activo'}</span>
      </header>

      {error && <div className="pm-alert" role="alert">{error}</div>}
      <div className="collab-hours-layout">
        <section className="pm-panel collab-hours-form">
          <div className="collab-panel-heading">
            <div><span className="pm-eyebrow">NUEVO REGISTRO</span><h2>Horas registradas</h2></div>
            <span className="pm-count-chip"><i className="fa-solid fa-calendar-week" /> Semana actual</span>
          </div>
          <form onSubmit={submitRecord}>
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
                  {projectTasks.map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}
                </select>
                {errors.taskId && <small className="collab-form-error">{errors.taskId}</small>}
              </label>
              <label className="pm-form-field">
                <span>Fecha de trabajo</span>
                <input
                  name="workDate"
                  onChange={handleChange}
                  type="date"
                  value={values.workDate || todayDate}
                />
              </label>
              <label className="pm-form-field">
                <span>Total de horas</span>
                <input
                  aria-invalid={Boolean(errors.hours)}
                  max="24"
                  min="0.25"
                  name="hours"
                  onChange={handleChange}
                  placeholder="Ej. 4.5"
                  step="0.25"
                  type="number"
                  value={values.hours}
                />
                {errors.hours && <small className="collab-form-error">{errors.hours}</small>}
                <small className="collab-form-help">Entre 0.25 y 24 horas por registro.</small>
              </label>
              <label className="pm-form-field collab-hours-description">
                <span>Descripción técnica del trabajo realizado</span>
                <textarea
                  aria-invalid={Boolean(errors.description)}
                  maxLength="1000"
                  name="description"
                  onChange={handleChange}
                  placeholder="Describe actividades, resultados y bloqueos…"
                  rows="3"
                  value={values.description}
                />
                {errors.description && <small className="collab-form-error">{errors.description}</small>}
              </label>
            </div>
            <div className="collab-form-actions">
              <button className="pm-primary-button" disabled={isSaving || isLoadingProjects || !projects.length} type="submit">
                <i className={`fa-solid ${isSaving ? 'fa-spinner fa-spin' : 'fa-paper-plane'}`} />
                {isSaving ? 'Enviando…' : 'Enviar a validación'}
              </button>
            </div>
          </form>
        </section>

        <section className="pm-panel collab-panel">
          <div className="collab-panel-heading">
            <div><span className="pm-eyebrow">HISTORIAL</span><h2>Registros de horas</h2></div>
            <span className="collab-week-label">
              <strong>{formatProjectDate(weekRange.start)}</strong> – <strong>{formatProjectDate(weekRange.end)}</strong>
            </span>
          </div>
          <div className="collab-hours-table-toolbar">
            <SearchInput
              label="Buscar registros de horas"
              onChange={setSearch}
              placeholder="Tarea, descripción u observación…"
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
            ariaLabel="Historial de horas del colaborador"
            className="admin-print-target"
            columns={columns}
            emptyMessage={isLoadingHistory ? 'Cargando registros…' : 'No hay registros para mostrar.'}
            rows={filteredEntries}
          />
          <div className="admin-table-footer">
            <span>{filteredEntries.length} de {entries.length} registros</span>
            {isLoadingHistory && <span className="admin-loading-label">Actualizando historial…</span>}
          </div>
        </section>
      </div>
    </section>
  )
}

export { HoursLog }
