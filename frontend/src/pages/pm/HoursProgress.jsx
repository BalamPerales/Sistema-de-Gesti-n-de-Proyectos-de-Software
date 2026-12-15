import { useCallback, useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Swal from 'sweetalert2'
import { httpClient } from '../../api/httpClient.jsx'
import { DataTable } from '../../components/shared/DataTable.jsx'
import { ExportToolbar } from '../../components/shared/ExportToolbar.jsx'
import { SearchInput } from '../../components/shared/SearchInput.jsx'
import { useAuth } from '../../hooks/useAuth.jsx'
import { toApiCollection, unwrapApiResponse } from '../../utils/apiResponse.jsx'
import { formatDate } from '../../utils/formatters.jsx'
import '../../styles/pm.css'

const statusLabels = {
  pendiente: 'Pendiente',
  pending: 'Pendiente',
  aprobado: 'Aprobado',
  approved: 'Aprobado',
  rechazado: 'Rechazado',
  devuelto: 'Devuelto',
  returned: 'Devuelto',
}

const normalizeStatus = (rawStatus) => {
  const value = String(rawStatus ?? 'pendiente').toLowerCase()
  if (['aprobado', 'approved'].includes(value)) return 'approved'
  if (['rechazado', 'devuelto', 'returned'].includes(value)) return 'returned'
  return 'pending'
}

const extractHoursList = (rawResult) => {
  const unwrapped = unwrapApiResponse(rawResult)
  if (Array.isArray(unwrapped?.registros_horas)) return unwrapped.registros_horas
  if (Array.isArray(unwrapped?.registros)) return unwrapped.registros
  if (Array.isArray(unwrapped?.horas)) return unwrapped.horas
  return toApiCollection(rawResult)
}

const normalizeEntry = (entry) => ({
  ...entry,
  id: entry.id,
  memberId: entry.usuario_id ?? entry.usuario?.id ?? entry.memberId ?? '',
  memberName:
    entry.usuario?.nombre
    ?? entry.usuario?.name
    ?? entry.memberName
    ?? '',
  task:
    entry.entregable?.titulo
    ?? entry.entregable?.title
    ?? entry.descripcion
    ?? entry.task
    ?? 'Actividad de proyecto',
  hours: Number(entry.horas ?? entry.hours ?? 0) || 0,
  date: entry.fecha_trabajo ?? entry.fecha ?? entry.date ?? '',
  progress: Number(
    entry.porcentaje_avance
    ?? entry.avance
    ?? entry.entregable?.avance_validado
    ?? entry.progress
    ?? 0,
  ) || 0,
  rawStatus: entry.estado_aprobacion ?? entry.status ?? 'pendiente',
  status: normalizeStatus(entry.estado_aprobacion ?? entry.status),
  reviewNote: entry.comentarios_revision ?? entry.reviewNote ?? '',
  note: entry.descripcion ?? entry.note ?? '',
})

const HoursProgress = () => {
  const { activeProjectId, activeProject } = useOutletContext()
  const { token } = useAuth()
  const isProjectClosed = ['cerrado', 'cancelado'].includes(
    String(activeProject?.status ?? activeProject?.estado ?? '').toLowerCase(),
  )
  const [entries, setEntries] = useState([])
  const [members, setMembers] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [isLoading, setIsLoading] = useState(Boolean(activeProjectId))
  const [error, setError] = useState('')

  useEffect(() => {
    if (!activeProjectId || !token) return undefined
    let isMounted = true
    const loadData = async () => {
      setIsLoading(true)
      setError('')
      try {
        const [hoursResult, projectResult] = await Promise.all([
          httpClient.get(`/pm/proyectos/${encodeURIComponent(activeProjectId)}/registros-horas`),
          httpClient.get(`/pm/proyectos/${encodeURIComponent(activeProjectId)}`),
        ])
        if (!isMounted) return

        const rawHours = extractHoursList(hoursResult)
        const projectPayload = unwrapApiResponse(projectResult)
        const proyecto = projectPayload?.proyecto ?? projectPayload ?? {}
        const rawMembers = Array.isArray(proyecto.miembros) ? proyecto.miembros : []

        setEntries(rawHours.map(normalizeEntry))
        setMembers(rawMembers.map((member) => ({
          ...member,
          id: member.usuario_id ?? member.usuario?.id ?? member.id,
          name: member.usuario?.nombre ?? member.usuario?.name ?? member.name ?? 'Sin nombre',
        })))
      } catch (requestError) {
        if (isMounted) setError(requestError.message || 'No se pudieron cargar las horas y avances.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }
    loadData()
    return () => {
      isMounted = false
    }
  }, [activeProjectId, token])

  const resolveMemberName = useCallback((entry) => {
    if (entry.memberName) return entry.memberName
    const match = members.find((item) => String(item.id) === String(entry.memberId))
    return match?.name ?? 'Sin asignar'
  }, [members])

  const filteredEntries = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('es-MX')
    return entries.filter((entry) => {
      const member = resolveMemberName(entry)
      const matchesSearch = !normalizedSearch
        || `${member} ${entry.task} ${entry.note}`.toLocaleLowerCase('es-MX').includes(normalizedSearch)
      return matchesSearch && (statusFilter === 'all' || entry.status === statusFilter)
    })
  }, [entries, resolveMemberName, search, statusFilter])

  const handleReview = async (entry, status) => {
    if (isProjectClosed) {
      await Swal.fire({
        icon: 'warning',
        title: 'Proyecto cerrado',
        text: 'No se pueden validar ni devolver horas de un proyecto cerrado.',
        confirmButtonText: 'Entendido',
      })
      return
    }
    let reviewNote = ''
    if (status === 'returned') {
      const result = await Swal.fire({
        title: 'Devolver avance',
        input: 'textarea',
        inputLabel: 'Observaciones para el colaborador',
        inputPlaceholder: 'Describe qué debe corregirse o aclararse…',
        inputValidator: (value) => value.trim() ? undefined : 'Las observaciones son obligatorias.',
        showCancelButton: true,
        confirmButtonText: 'Devolver',
        cancelButtonText: 'Cancelar',
      })
      if (!result.isConfirmed) return
      reviewNote = result.value.trim()
    } else {
      const result = await Swal.fire({
        icon: 'question',
        title: '¿Validar este avance?',
        text: `${entry.hours} h para "${entry.task}" se sumarán al consumo aprobado.`,
        showCancelButton: true,
        confirmButtonText: 'Validar avance',
        cancelButtonText: 'Cancelar',
      })
      if (!result.isConfirmed) return
    }

    const backendStatus = status === 'approved' ? 'aprobado' : 'rechazado'

    try {
      const rawResponse = unwrapApiResponse(await httpClient.patch(
        `/pm/registros-horas/${entry.id}/revisar`,
        {
          estado_aprobacion: backendStatus,
          comentarios_revision: reviewNote || null,
        },
      ))
      const updatedRaw = rawResponse?.registro ?? rawResponse ?? {
        ...entry,
        estado_aprobacion: backendStatus,
        comentarios_revision: reviewNote,
      }
      const updatedEntry = normalizeEntry({
        ...entry,
        ...updatedRaw,
        usuario: entry.usuario ?? updatedRaw.usuario,
        entregable: entry.entregable ?? updatedRaw.entregable,
      })

      setEntries((current) => current.map((item) => (
        String(item.id) === String(updatedEntry.id) ? updatedEntry : item
      )))
      await Swal.fire({
        icon: 'success',
        title: status === 'approved' ? 'Avance validado' : 'Avance devuelto',
        timer: 1400,
        showConfirmButton: false,
      })
    } catch (requestError) {
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo actualizar',
        text: requestError.message || 'Intenta de nuevo más tarde.',
        confirmButtonText: 'Aceptar',
      })
    }
  }

  const columns = [
    {
      key: 'memberId',
      label: 'Colaborador',
      accessor: (entry) => resolveMemberName(entry),
    },
    { key: 'task', label: 'Tarea', accessor: (entry) => entry.task },
    { key: 'hours', label: 'Horas', accessor: (entry) => `${entry.hours} h` },
    {
      key: 'date',
      label: 'Fecha',
      className: 'admin-cell-nowrap',
      accessor: (entry) => formatDate(entry.date),
    },
    {
      key: 'progress',
      label: 'Avance',
      render: (entry) => (
        <div className="pm-table-progress">
          <div className="pm-progress-track"><span style={{ width: `${Math.min(100, Math.max(0, entry.progress || 0))}%` }} /></div>
          <small>{entry.progress}%</small>
        </div>
      ),
      exportValue: (entry) => `${entry.progress}%`,
    },
    {
      key: 'status',
      label: 'Validación',
      render: (entry) => <span className={`pm-status-badge pm-status-badge--${entry.status}`}>{statusLabels[entry.rawStatus] ?? statusLabels[entry.status] ?? entry.status}</span>,
      exportValue: (entry) => statusLabels[entry.rawStatus] ?? statusLabels[entry.status] ?? entry.status,
    },
    {
      key: 'actions',
      label: 'Acciones',
      className: 'pm-actions-cell',
      render: (entry) => entry.status === 'pending'
        ? (
          <div className="pm-row-actions">
            <button aria-label={`Validar avance de ${entry.task}`} className="pm-icon-button pm-icon-button--success" disabled={isProjectClosed} onClick={() => handleReview(entry, 'approved')} title="Validar avance" type="button">
              <i className="fa-solid fa-check" />
            </button>
            <button aria-label={`Devolver avance de ${entry.task}`} className="pm-icon-button pm-icon-button--danger" disabled={isProjectClosed} onClick={() => handleReview(entry, 'returned')} title="Devolver con observaciones" type="button">
              <i className="fa-solid fa-arrow-rotate-left" />
            </button>
          </div>
        )
        : <span className="pm-muted-cell">{entry.reviewNote || entry.note || '—'}</span>,
      exportValue: (entry) => entry.reviewNote || entry.note || '',
    },
  ]

  const pendingCount = entries.filter((entry) => entry.status === 'pending').length
  const approvedHours = entries
    .filter((entry) => entry.status === 'approved')
    .reduce((total, entry) => total + Number(entry.hours || 0), 0)

  return (
    <section className="pm-page">
      <header className="pm-page-header">
        <div>
          <span className="pm-eyebrow">CONTROL DE ESFUERZO</span>
          <h1>Horas y Avances</h1>
          <p>Valida el esfuerzo registrado y revisa el avance por colaborador y tarea.</p>
        </div>
        <span className="pm-count-chip"><i className="fa-solid fa-hourglass-half" /> {pendingCount} por validar</span>
      </header>

      {isProjectClosed && (
        <div className="pm-closed-notice" role="status">
          <i className="fa-solid fa-lock" /> El proyecto está cerrado; la validación de horas y avances está bloqueada.
        </div>
      )}
      {error && <div className="pm-alert" role="alert">{error}</div>}
      <div className="pm-inline-metrics">
        <div className="pm-inline-metric"><span>Horas aprobadas</span><strong>{approvedHours} h</strong></div>
        <div className="pm-inline-metric"><span>Registros de la vista</span><strong>{entries.length}</strong></div>
        <div className="pm-inline-metric"><span>Horas pendientes</span><strong>{entries.filter((entry) => entry.status === 'pending').reduce((total, entry) => total + Number(entry.hours || 0), 0)} h</strong></div>
      </div>
      <section className="pm-panel pm-list-panel">
        <div className="pm-list-toolbar">
          <SearchInput label="Buscar horas y avances" onChange={setSearch} placeholder="Colaborador, tarea o descripción…" value={search} />
          <div className="pm-toolbar-filters">
            <label className="pm-filter-control">
              <span>Validación</span>
              <select aria-label="Filtrar registros por validación" onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
                <option value="all">Todos los estados</option>
                <option value="pending">Pendiente</option>
                <option value="approved">Aprobado</option>
                <option value="returned">Devuelto / Rechazado</option>
              </select>
            </label>
            <ExportToolbar columns={columns} filename="horas-y-avances" rows={filteredEntries} />
          </div>
        </div>
        <DataTable
          ariaLabel="Registro de horas y avances"
          className="admin-print-target"
          columns={columns}
          emptyMessage={search || statusFilter !== 'all' ? 'No hay registros con esos filtros.' : 'No hay horas registradas para este proyecto.'}
          rows={filteredEntries}
        />
        <div className="admin-table-footer">
          <span>{filteredEntries.length} de {entries.length} registros</span>
          {isLoading && <span className="admin-loading-label">Cargando horas…</span>}
        </div>
      </section>
    </section>
  )
}

export { HoursProgress }