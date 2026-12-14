import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Swal from 'sweetalert2'
import { BarraExportacion as ExportToolbar } from '../../components/BarraExportacion.jsx'
import { CampoBusqueda as SearchInput } from '../../components/CampoBusqueda.jsx'
import { TablaDatos as DataTable } from '../../components/TablaDatos.jsx'
import { clienteHttp as httpClient } from '../../context/servicios/clienteHttp.js'
import { formatearFecha as formatDate } from '../../context/servicios/formateadores.js'
import { aColeccionApi as toApiCollection, desempaquetarRespuesta as unwrapApiResponse } from '../../context/servicios/respuestaApi.js'

const statusLabels = {
  pending: 'Pendiente',
  approved: 'Aprobado',
  returned: 'Devuelto',
}

const HorasAvances = () => {
  const { proyectoActivoId: activeProjectId, proyectoActivo: activeProject } = useOutletContext()
  const isProjectClosed = activeProject?.status === 'Cerrado'
  const [entries, setEntries] = useState([])
  const [members, setMembers] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [isLoading, setIsLoading] = useState(Boolean(activeProjectId))
  const [error, setError] = useState('')

  useEffect(() => {
    if (!activeProjectId) return undefined
    let isMounted = true
    const loadData = async () => {
      setIsLoading(true)
      setError('')
      try {
        const query = `?projectId=${encodeURIComponent(activeProjectId)}`
        const [hoursResult, teamResult] = await Promise.all([
          httpClient.get(`/pm/hours${query}`),
          httpClient.get(`/pm/team${query}`),
        ])
        if (isMounted) {
          setEntries(toApiCollection(hoursResult))
          setMembers(toApiCollection(teamResult))
        }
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
  }, [activeProjectId])

  const filteredEntries = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('es-MX')
    return entries.filter((entry) => {
      const member = members.find((item) => item.id === entry.memberId)?.name ?? ''
      const matchesSearch = !normalizedSearch
        || `${member} ${entry.task} ${entry.note}`.toLocaleLowerCase('es-MX').includes(normalizedSearch)
      return matchesSearch && (statusFilter === 'all' || entry.status === statusFilter)
    })
  }, [entries, members, search, statusFilter])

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

    try {
      const updatedEntry = unwrapApiResponse(await httpClient.patch(
        `/pm/hours/${entry.id}?projectId=${encodeURIComponent(activeProjectId)}`,
        { projectId: activeProjectId, status, reviewNote },
      ))
      setEntries((current) => current.map((item) => (
        item.id === updatedEntry.id ? updatedEntry : item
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
      accessor: (entry) => members.find((member) => member.id === entry.memberId)?.name ?? 'Sin asignar',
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
      render: (entry) => <span className={`pm-status-badge pm-status-badge--${entry.status}`}>{statusLabels[entry.status] ?? entry.status}</span>,
      exportValue: (entry) => statusLabels[entry.status] ?? entry.status,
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
                {Object.entries(statusLabels).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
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

export { HorasAvances }
export default HorasAvances
