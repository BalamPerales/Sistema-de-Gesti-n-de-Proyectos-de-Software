import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Swal from 'sweetalert2'
import { httpClient } from '../../api/httpClient.jsx'
import { DataTable } from '../../components/shared/DataTable.jsx'
import { ExportToolbar } from '../../components/shared/ExportToolbar.jsx'
import { SearchInput } from '../../components/shared/SearchInput.jsx'
import { SolicitudCambioModal } from '../../components/modals/SolicitudCambioModal.jsx'
import { useAuth } from '../../hooks/useAuth.jsx'
import { useCurrency } from '../../hooks/useCurrency.jsx'
import { unwrapApiResponse } from '../../utils/apiResponse.jsx'
import { formatDate } from '../../utils/formatters.jsx'
import '../../styles/pm.css'

const statusLabels = {
  pendiente_cliente: 'Pendiente de aprobación',
  pendiente_pm: 'Pendiente PM',
  pending: 'Pendiente de aprobación',
  aprobada: 'Aprobada',
  approved: 'Aprobada',
  rechazada: 'Rechazada',
  rejected: 'Rechazada',
}

const normalizeStatus = (rawStatus) => {
  const value = String(rawStatus ?? 'pendiente_cliente').toLowerCase()
  if (['aprobada', 'approved'].includes(value)) return 'approved'
  if (['rechazada', 'rejected'].includes(value)) return 'rejected'
  return 'pending'
}

const normalizeRequest = (item) => ({
  ...item,
  id: item.id,
  folio: item.folio ?? `MOD-${item.id}`,
  requestedAt: item.created_at ?? item.fecha_solicitud ?? item.requestedAt ?? '',
  type: item.tipo_cambio ?? item.type ?? 'alcance',
  requester:
    item.solicitante?.nombre
    ?? item.solicitante?.name
    ?? item.requester
    ?? 'Project Manager',
  responsibleId: item.responsable_id ?? item.responsable?.id ?? '',
  summary: item.titulo ?? item.descripcion ?? item.summary ?? '',
  description: item.descripcion ?? item.titulo ?? '',
  justification: item.justificacion ?? item.justification ?? '',
  impactDays: Number(item.impacto_dias_calendario ?? item.impactDays ?? 0) || 0,
  budgetImpactMxn: Number(item.impacto_economico ?? item.budgetImpactMxn ?? 0) || 0,
  rawStatus: item.estado ?? item.status ?? 'pendiente_cliente',
  status: normalizeStatus(item.estado ?? item.status),
})

const localDateValue = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const getCurrentWeekRange = () => {
  const today = new Date()
  const monday = new Date(today)
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7))
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  return { start: localDateValue(monday), end: localDateValue(sunday) }
}

const Modifications = () => {
  const { activeProjectId, activeProject } = useOutletContext()
  const isProjectClosed = ['cerrado', 'cancelado'].includes(
    String(activeProject?.status ?? activeProject?.estado ?? '').toLowerCase(),
  )
  const { token, user } = useAuth()
  const { formatCurrency } = useCurrency()
  const [requests, setRequests] = useState([])
  const [members, setMembers] = useState([])
  const [search, setSearch] = useState('')
  const [week, setWeek] = useState({ start: '', end: '' })
  const [isLoading, setIsLoading] = useState(Boolean(activeProjectId))
  const [isSaving, setIsSaving] = useState(false)
  const [editingRequest, setEditingRequest] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!activeProjectId || !token) return undefined
    let isMounted = true
    const loadRequests = async () => {
      setIsLoading(true)
      setError('')
      try {
        const [modResult, projResult] = await Promise.all([
          httpClient.get(`/pm/proyectos/${encodeURIComponent(activeProjectId)}/modificaciones`),
          httpClient.get(`/pm/proyectos/${encodeURIComponent(activeProjectId)}`),
        ])
        if (!isMounted) return

        const modPayload = unwrapApiResponse(modResult)
        const rawSolicitudes = Array.isArray(modPayload?.solicitudes)
          ? modPayload.solicitudes
          : Array.isArray(modPayload) ? modPayload : []

        const projPayload = unwrapApiResponse(projResult)
        const proyecto = projPayload?.proyecto ?? projPayload ?? {}
        const rawMembers = Array.isArray(proyecto.miembros) ? proyecto.miembros : []

        setRequests(rawSolicitudes.map(normalizeRequest))
        setMembers(rawMembers)
      } catch (requestError) {
        if (isMounted) setError(requestError.message || 'No se pudieron cargar las solicitudes de modificación.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }
    loadRequests()
    return () => {
      isMounted = false
    }
  }, [activeProjectId, token])

  const filteredRequests = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('es-MX')
    return requests.filter((request) => {
      const requestDate = String(request.requestedAt ?? '').slice(0, 10)
      const inWeek = (!week.start || !requestDate || requestDate >= week.start)
        && (!week.end || !requestDate || requestDate <= week.end)
      const label = statusLabels[request.rawStatus] ?? statusLabels[request.status] ?? request.status
      const matchesSearch = !normalizedSearch
        || `${request.folio} ${request.id} ${request.type} ${request.requester} ${request.summary} ${label}`
          .toLocaleLowerCase('es-MX')
          .includes(normalizedSearch)
      return inWeek && matchesSearch
    })
  }, [requests, search, week])

  const openCreateModal = () => {
    setEditingRequest(null)
    setIsModalOpen(true)
  }

  const openEditModal = (request) => {
    setEditingRequest(request)
    setIsModalOpen(true)
  }

  const handleSave = async (formValues) => {
    if (isProjectClosed) {
      await Swal.fire({
        icon: 'warning',
        title: 'Proyecto cerrado',
        text: 'No se pueden registrar ni editar modificaciones de un proyecto cerrado.',
        confirmButtonText: 'Entendido',
      })
      return
    }
    const impactDays = Math.trunc(Number(formValues.impactDays ?? 0))
    const budgetImpactMxn = Number(formValues.budgetImpactMxn ?? 0)
    if (!Number.isFinite(impactDays) || !Number.isFinite(budgetImpactMxn)) {
      await Swal.fire({
        icon: 'warning',
        title: 'Impacto inválido',
        text: 'Los días deben ser un número entero válido y el impacto presupuestal debe ser numérico.',
        confirmButtonText: 'Entendido',
      })
      return
    }

    const responsibleId =
      formValues.responsable_id
      ?? formValues.responsibleId
      ?? members[0]?.usuario_id
      ?? members[0]?.usuario?.id
      ?? user?.id

    const typeMap = {
      alcance: 'alcance',
      scope: 'alcance',
      calendario: 'calendario',
      schedule: 'calendario',
      presupuesto: 'presupuesto',
      budget: 'presupuesto',
      mixto: 'mixto',
    }
    const mappedType = typeMap[String(formValues.type ?? formValues.tipo_cambio ?? 'alcance').toLowerCase()] ?? 'alcance'
    const titulo = String(formValues.summary ?? formValues.titulo ?? 'Solicitud de modificación').trim()
    const descripcion = String(formValues.description ?? formValues.descripcion ?? titulo).trim()
    const justificacion = String(formValues.justification ?? formValues.justificacion ?? descripcion).trim()
    const folio = String(
      formValues.folio
      || editingRequest?.folio
      || `MOD-${activeProjectId}-${Date.now().toString().slice(-5)}`,
    ).trim()

    setIsSaving(true)
    try {
      const rawResponse = unwrapApiResponse(await httpClient.post(
        `/pm/proyectos/${encodeURIComponent(activeProjectId)}/modificaciones`,
        {
          folio,
          tipo_cambio: mappedType,
          titulo,
          descripcion,
          justificacion,
          impacto_dias_calendario: impactDays,
          impacto_economico: budgetImpactMxn,
          responsable_id: responsibleId,
          requiere_aprobacion_cliente: true,
        },
      ))
      const savedRequest = normalizeRequest(rawResponse?.solicitud ?? rawResponse)

      setRequests((current) => editingRequest
        ? current.map((request) => (String(request.id) === String(editingRequest.id) ? savedRequest : request))
        : [savedRequest, ...current])
      setIsModalOpen(false)
      await Swal.fire({
        icon: 'success',
        title: editingRequest ? 'Solicitud actualizada' : 'Solicitud registrada',
        text: 'El estado de aprobación se actualizará conforme responda el cliente.',
        timer: 1800,
        showConfirmButton: false,
      })
    } catch (requestError) {
      setError(requestError.message || 'No se pudo guardar la solicitud.')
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
    { key: 'folio', label: 'Folio', accessor: (request) => request.folio },
    {
      key: 'requestedAt',
      label: 'Fecha de solicitud',
      className: 'admin-cell-nowrap',
      accessor: (request) => formatDate(request.requestedAt),
    },
    { key: 'type', label: 'Tipo', accessor: (request) => request.type },
    { key: 'requester', label: 'Solicitante', accessor: (request) => request.requester },
    {
      key: 'summary',
      label: 'Resumen del cambio',
      render: (request) => (
        <span className="pm-change-summary">
          <strong>{request.summary}</strong>
          {request.justification && <small>{request.justification}</small>}
        </span>
      ),
    },
    {
      key: 'impact',
      label: 'Impacto estimado',
      render: (request) => {
        const budgetImpact = Number(request.budgetImpactMxn) || 0
        const impactSign = budgetImpact < 0 ? '−' : budgetImpact > 0 ? '+' : ''
        return (
          <span className="pm-impact-cell">
            <strong>{request.impactDays} días</strong>
            <small>{impactSign}{formatCurrency(Math.abs(budgetImpact), 'MXN')}</small>
          </span>
        )
      },
      exportValue: (request) => `${request.impactDays} días · ${request.budgetImpactMxn}`,
    },
    {
      key: 'status',
      label: 'Estado',
      render: (request) => (
        <span className={`pm-status-badge pm-status-badge--${request.status}`}>
          {statusLabels[request.rawStatus] ?? statusLabels[request.status] ?? request.status}
        </span>
      ),
      exportValue: (request) => statusLabels[request.rawStatus] ?? statusLabels[request.status] ?? request.status,
    },
    {
      key: 'actions',
      label: 'Acciones',
      className: 'pm-actions-cell',
      render: (request) => request.status === 'pending'
        ? (
          <button aria-label={`Editar solicitud ${request.folio}`} className="pm-icon-button" disabled={isProjectClosed} onClick={() => openEditModal(request)} title="Editar solicitud" type="button">
            <i className="fa-solid fa-pen" />
          </button>
        )
        : <span className="pm-muted-cell">—</span>,
      exportValue: () => '',
    },
  ]

  return (
    <section className="pm-page">
      <header className="pm-page-header">
        <div>
          <span className="pm-eyebrow">CONTROL DE CAMBIOS</span>
          <h1>Modificaciones</h1>
          <p>Registra cambios de alcance, tiempo o costo y da seguimiento a su aprobación.</p>
        </div>
        <button className="pm-primary-button" disabled={!activeProjectId || isProjectClosed} onClick={openCreateModal} type="button">
          <i className="fa-solid fa-plus" />
          Agregar solicitud de cambio
        </button>
      </header>

      <div className="pm-change-project-bar">
        <span><i className="fa-solid fa-diagram-project" /> Proyecto: <strong>{activeProject?.name ?? activeProject?.nombre ?? 'Selecciona un proyecto'}</strong></span>
        <span className="pm-status-pill"><i /> {activeProject?.status ?? activeProject?.estado ?? 'En Curso'}</span>
      </div>
      {isProjectClosed && (
        <div className="pm-closed-notice" role="status">
          <i className="fa-solid fa-lock" /> El proyecto está cerrado; no se pueden registrar ni editar solicitudes.
        </div>
      )}
      {error && <div className="pm-alert" role="alert">{error}</div>}

      <section className="pm-panel pm-list-panel">
        <div className="pm-change-toolbar">
          <div className="pm-week-filter">
            <span>Desde</span>
            <input aria-label="Fecha inicial" onChange={(event) => setWeek((current) => ({ ...current, start: event.target.value }))} type="date" value={week.start} />
            <span>hasta</span>
            <input aria-label="Fecha final" onChange={(event) => setWeek((current) => ({ ...current, end: event.target.value }))} type="date" value={week.end} />
            {(week.start || week.end) && (
              <button className="pm-secondary-button pm-small-button" onClick={() => setWeek({ start: '', end: '' })} type="button">
                Limpiar
              </button>
            )}
            <button className="pm-secondary-button pm-small-button" onClick={() => setWeek(getCurrentWeekRange())} type="button">
              Semana actual
            </button>
          </div>
          <SearchInput label="Buscar solicitudes" onChange={setSearch} placeholder="Folio, tipo, solicitante o resumen…" value={search} />
          <ExportToolbar columns={columns} filename="modificaciones" rows={filteredRequests} />
        </div>
        <DataTable
          ariaLabel="Solicitudes de modificación"
          className="admin-print-target"
          columns={columns}
          emptyMessage={search ? 'No hay solicitudes que coincidan con la búsqueda.' : 'No hay solicitudes registradas para este proyecto.'}
          rows={filteredRequests}
        />
        <div className="admin-table-footer">
          <span>{filteredRequests.length} de {requests.length} solicitudes</span>
          {isLoading && <span className="admin-loading-label">Cargando solicitudes…</span>}
        </div>
      </section>

      <SolicitudCambioModal
        initialValue={editingRequest}
        isSaving={isSaving}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSave}
        open={isModalOpen}
        projectName={activeProject?.name ?? activeProject?.nombre}
      />
    </section>
  )
}

export { Modifications }