import { useEffect, useMemo, useState } from 'react'
import Swal from 'sweetalert2'
import { httpClient } from '../../api/httpClient.jsx'
import { DataTable } from '../../components/shared/DataTable.jsx'
import { SearchInput } from '../../components/shared/SearchInput.jsx'
import { toApiCollection, unwrapApiResponse } from '../../utils/apiResponse.jsx'
import { formatDateTime } from '../../utils/formatters.jsx'

const decisionLabels = {
  approved: 'Aprobada',
  rejected: 'Rechazada',
  pending: 'Pendiente',
}

const normalizeCancellationRequest = (item) => {
  const rawStatus = String(item.status ?? item.estado ?? 'pending').toLowerCase()
  const status = ['approved', 'cancelado', 'aprobada'].includes(rawStatus)
    ? 'approved'
    : ['rejected', 'rechazada', 'en_ejecucion'].includes(rawStatus)
      ? 'rejected'
      : 'pending'

  return {
    ...item,
    id: item.id ?? item.projectId,
    projectCode: item.projectCode ?? item.codigo ?? `#${item.id}`,
    projectName: item.projectName ?? item.nombre ?? `Proyecto #${item.id}`,
    requestedBy: item.requestedBy ?? item.project_manager?.nombre ?? item.projectManager?.nombre ?? 'Project Manager',
    reason: item.reason ?? item.motivo_cancelacion ?? 'Sin motivo registrado',
    requestedAt: item.requestedAt ?? item.updated_at ?? null,
    status,
  }
}

const CancellationRequests = () => {
  const [requests, setRequests] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('pending')
  const [isLoading, setIsLoading] = useState(true)
  const [savingRequestId, setSavingRequestId] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true
    const loadRequests = async () => {
      try {
        const result = await httpClient.get('/admin/solicitudes-cancelacion')
        const rawList = Array.isArray(result?.solicitudes) ? result.solicitudes : toApiCollection(result)
        if (isMounted) setRequests(rawList.map(normalizeCancellationRequest))
      } catch (requestError) {
        if (isMounted) setError(requestError.message || 'No se pudieron cargar las solicitudes.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadRequests()
    return () => {
      isMounted = false
    }
  }, [])

  const filteredRequests = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('es-MX')
    return requests.filter((request) => {
      const matchesSearch = !normalizedSearch
        || `${request.projectName} ${request.requestedBy} ${request.reason}`
          .toLocaleLowerCase('es-MX')
          .includes(normalizedSearch)
      const matchesStatus = statusFilter === 'all' || request.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [requests, search, statusFilter])

  const handleDecision = async (request, status) => {
    const result = await Swal.fire({
      icon: status === 'approved' ? 'question' : 'warning',
      title: status === 'approved' ? 'Aprobar cancelación' : 'Rechazar cancelación',
      text: `Confirma la decisión para el proyecto ${request.projectName}.`,
      input: 'textarea',
      inputLabel: 'Motivo de la decisión',
      inputPlaceholder: 'Describe el motivo para dejarlo en la bitácora…',
      inputAttributes: { 'aria-label': 'Motivo de la decisión' },
      inputValidator: (value) => (value?.trim() ? undefined : 'El motivo es obligatorio.'),
      showCancelButton: true,
      confirmButtonText: status === 'approved' ? 'Aprobar solicitud' : 'Rechazar solicitud',
      cancelButtonText: 'Volver',
      confirmButtonColor: status === 'approved' ? '#2563eb' : '#e11d48',
      focusCancel: true,
    })

    if (!result.isConfirmed) return

    setSavingRequestId(request.id)
    setError('')
    try {
      const response = await httpClient.patch(`/admin/proyectos/${request.id}/cancelacion`, {
        decision: status === 'approved' ? 'aprobar' : 'rechazar',
        comentarios_admin: result.value.trim(),
      })
      const payload = unwrapApiResponse(response)
      const updatedRequest = normalizeCancellationRequest({
        ...request,
        ...(payload?.proyecto ?? payload ?? {}),
        status,
      })
      setRequests((currentRequests) => currentRequests.map((item) => (
        String(item.id) === String(updatedRequest.id) ? updatedRequest : item
      )))
      await Swal.fire({
        icon: 'success',
        title: `Solicitud ${decisionLabels[status].toLowerCase()}`,
        text: 'La decisión se guardó y se agregó a la bitácora.',
        timer: 1700,
        showConfirmButton: false,
      })
    } catch (requestError) {
      setError(requestError.message || 'No se pudo guardar la decisión.')
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo guardar la decisión',
        text: requestError.message || 'Intenta de nuevo más tarde.',
        confirmButtonText: 'Aceptar',
      })
    } finally {
      setSavingRequestId('')
    }
  }

  const showRequestDetails = async (request) => {
    await Swal.fire({
      title: request.projectName,
      text: `Solicitó: ${request.requestedBy}\n\nMotivo: ${request.reason}`,
      footer: `Fecha de solicitud: ${formatDateTime(request.requestedAt)}`,
      confirmButtonText: 'Cerrar',
    })
  }

  const columns = [
    {
      key: 'projectName',
      label: 'Proyecto',
      render: (request) => (
        <div className="admin-project-cell">
          <span className="admin-project-icon"><i aria-hidden="true" className="fa-solid fa-folder-minus" /></span>
          <span>
            <strong>{request.projectName}</strong>
            <small>{request.projectCode ?? request.id}</small>
          </span>
        </div>
      ),
      exportValue: (request) => request.projectName,
    },
    { key: 'requestedBy', label: 'Solicitante', accessor: (request) => request.requestedBy },
    {
      key: 'reason',
      label: 'Motivo',
      className: 'admin-multiline-cell',
      render: (request) => <span className="admin-reason-preview">{request.reason}</span>,
      exportValue: (request) => request.reason,
    },
    {
      key: 'requestedAt',
      label: 'Fecha / Hora',
      className: 'admin-cell-nowrap',
      accessor: (request) => formatDateTime(request.requestedAt),
    },
    {
      key: 'status',
      label: 'Estado',
      render: (request) => (
        <span className={`admin-status-badge admin-status-badge--${request.status}`}>
          <i />
          {decisionLabels[request.status] ?? request.status}
        </span>
      ),
      exportValue: (request) => decisionLabels[request.status] ?? request.status,
    },
    {
      key: 'actions',
      label: 'Acciones',
      className: 'admin-actions-cell',
      render: (request) => (
        <div className="admin-row-actions">
          <button
            aria-label={`Ver motivo de ${request.projectName}`}
            className="admin-icon-button"
            onClick={() => showRequestDetails(request)}
            title="Ver detalle"
            type="button"
          >
            <i aria-hidden="true" className="fa-solid fa-eye" />
          </button>
          {request.status === 'pending' && (
            <>
              <button
                aria-label={`Aprobar cancelación de ${request.projectName}`}
                className="admin-decision-button admin-decision-button--approve"
                disabled={savingRequestId === request.id}
                onClick={() => handleDecision(request, 'approved')}
                title="Aprobar solicitud"
                type="button"
              >
                <i aria-hidden="true" className="fa-solid fa-check" />
                <span>Aprobar</span>
              </button>
              <button
                aria-label={`Rechazar cancelación de ${request.projectName}`}
                className="admin-decision-button admin-decision-button--reject"
                disabled={savingRequestId === request.id}
                onClick={() => handleDecision(request, 'rejected')}
                title="Rechazar solicitud"
                type="button"
              >
                <i aria-hidden="true" className="fa-solid fa-xmark" />
                <span>Rechazar</span>
              </button>
            </>
          )}
        </div>
      ),
      exportValue: () => '',
    },
  ]

  const pendingCount = requests.filter((request) => request.status === 'pending').length

  return (
    <section className="admin-page">
      <header className="admin-page-header">
        <div>
          <span className="admin-eyebrow">REVISIÓN Y CONTROL</span>
          <h1>Solicitudes de Cancelación</h1>
          <p>Evalúa cada solicitud y registra el motivo de la decisión.</p>
        </div>
        <span className="admin-count-chip admin-count-chip--warning">
          <i aria-hidden="true" className="fa-solid fa-hourglass-half" />
          {pendingCount} pendientes
        </span>
      </header>

      {error && <div className="admin-alert" role="alert">{error}</div>}

      <section className="admin-panel admin-list-panel">
        <div className="admin-list-toolbar">
          <SearchInput
            label="Buscar solicitudes"
            onChange={setSearch}
            placeholder="Proyecto, solicitante o motivo…"
            value={search}
          />
          <label className="admin-filter-control">
            <span>Estado</span>
            <select aria-label="Filtrar solicitudes por estado" onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
              <option value="pending">Pendientes</option>
              <option value="all">Todos los estados</option>
              <option value="approved">Aprobadas</option>
              <option value="rejected">Rechazadas</option>
            </select>
          </label>
        </div>
        <DataTable
          ariaLabel="Solicitudes de cancelación"
          columns={columns}
          emptyMessage={search || statusFilter !== 'all'
            ? 'No hay solicitudes que coincidan con los filtros.'
            : 'No hay solicitudes de cancelación.'}
          rows={filteredRequests}
        />
        <div className="admin-table-footer">
          <span>{filteredRequests.length} solicitudes</span>
          {isLoading && <span className="admin-loading-label">Cargando solicitudes…</span>}
        </div>
      </section>
    </section>
  )
}

export { CancellationRequests }
