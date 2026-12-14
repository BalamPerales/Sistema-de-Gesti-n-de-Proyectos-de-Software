import { useContext, useEffect, useMemo, useState } from 'react'
import Swal from 'sweetalert2'
import { CampoBusqueda } from '../../components/CampoBusqueda.jsx'
import { TablaDatos } from '../../components/TablaDatos.jsx'
import Contexto from '../../context/Contexto.jsx'
import { clienteHttp } from '../../context/servicios/clienteHttp.js'
import { formatearFechaHora } from '../../context/servicios/formateadores.js'
import { aColeccionApi, desempaquetarRespuesta } from '../../context/servicios/respuestaApi.js'
import { etiquetasRol, roles } from '../../context/servicios/roles.js'

const decisionLabels = {
  approved: 'Aprobada',
  rejected: 'Rechazada',
  pending: 'Pendiente',
}

const SolicitudesCancelacion = () => {
  const { usuario: user } = useContext(Contexto)
  const [requests, setRequests] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('pending')
  const [isLoading, setIsLoading] = useState(true)
  const [savingRequestId, setSavingRequestId] = useState('')
  const [error, setError] = useState('')

  const auditActor = {
    name: user?.name ?? 'Administrador',
    role: etiquetasRol[user?.role] ?? etiquetasRol[roles.admin],
  }

  useEffect(() => {
    let isMounted = true
    const loadRequests = async () => {
      try {
        const result = await clienteHttp.get('/admin/cancellations')
        if (isMounted) setRequests(aColeccionApi(result))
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
      confirmButtonColor: status === 'approved' ? '#073B27' : '#e11d48',
      focusCancel: true,
    })

    if (!result.isConfirmed) return

    setSavingRequestId(request.id)
    setError('')
    try {
      const updatedRequest = desempaquetarRespuesta(await clienteHttp.patch(`/admin/cancellations/${request.id}`, {
        status,
        decisionReason: result.value.trim(),
        auditActor,
      }))
      setRequests((currentRequests) => currentRequests.map((item) => (
        item.id === updatedRequest.id ? updatedRequest : item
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
      footer: `Fecha de solicitud: ${formatearFechaHora(request.requestedAt)}`,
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
            <small>{request.id}</small>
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
      accessor: (request) => formatearFechaHora(request.requestedAt),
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
          <CampoBusqueda
            alCambiar={setSearch}
            etiqueta="Buscar solicitudes"
            marcador="Proyecto, solicitante o motivo…"
            valor={search}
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
        <TablaDatos
          columnas={columns}
          etiquetaAria="Solicitudes de cancelación"
          filas={filteredRequests}
          mensajeVacio={search || statusFilter !== 'all'
            ? 'No hay solicitudes que coincidan con los filtros.'
            : 'No hay solicitudes de cancelación.'}
        />
        <div className="admin-table-footer">
          <span>{filteredRequests.length} solicitudes</span>
          {isLoading && <span className="admin-loading-label">Cargando solicitudes…</span>}
        </div>
      </section>
    </section>
  )
}

export { SolicitudesCancelacion }
export default SolicitudesCancelacion
