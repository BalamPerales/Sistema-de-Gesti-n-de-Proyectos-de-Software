import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Swal from 'sweetalert2'
import { httpClient } from '../../api/httpClient.js'
import { DataTable } from '../../components/shared/DataTable.jsx'
import { ExportToolbar } from '../../components/shared/ExportToolbar.jsx'
import { SearchInput } from '../../components/shared/SearchInput.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useCurrency } from '../../hooks/useCurrency.js'
import { useForm } from '../../hooks/useForm.js'
import { toApiCollection, unwrapApiResponse } from '../../utils/apiResponse.js'
import { formatDate } from '../../utils/formatters.js'
import '../../styles/pm.css'

const emptyModificationForm = {
  type: 'Alcance',
  summary: '',
  impactDays: 0,
  budgetImpactMxn: 0,
}

const statusLabels = {
  pending: 'Pendiente de aprobación',
  approved: 'Aprobada',
  rejected: 'Rechazada',
}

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
  const isProjectClosed = activeProject?.status === 'Cerrado'
  const { user } = useAuth()
  const { formatCurrency } = useCurrency()
  const { values, errors, handleChange, reset, validate } = useForm(emptyModificationForm, {
    type: { required: true },
    summary: { required: true, minLength: 8 },
  })
  const [requests, setRequests] = useState([])
  const [search, setSearch] = useState('')
  const [week, setWeek] = useState(getCurrentWeekRange)
  const [isLoading, setIsLoading] = useState(Boolean(activeProjectId))
  const [isSaving, setIsSaving] = useState(false)
  const [editingRequest, setEditingRequest] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!activeProjectId) return undefined
    let isMounted = true
    const loadRequests = async () => {
      setIsLoading(true)
      setError('')
      try {
        const result = await httpClient.get(`/pm/modifications?projectId=${encodeURIComponent(activeProjectId)}`)
        if (isMounted) setRequests(toApiCollection(result))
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
  }, [activeProjectId])

  const filteredRequests = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('es-MX')
    return requests.filter((request) => {
      const requestDate = String(request.requestedAt ?? '').slice(0, 10)
      const inWeek = (!week.start || requestDate >= week.start) && (!week.end || requestDate <= week.end)
      const matchesSearch = !normalizedSearch
        || `${request.id} ${request.type} ${request.requester} ${request.summary} ${statusLabels[request.status] ?? request.status}`
          .toLocaleLowerCase('es-MX')
          .includes(normalizedSearch)
      return inWeek && matchesSearch
    })
  }, [requests, search, week])

  const openCreateModal = () => {
    setEditingRequest(null)
    reset({ ...emptyModificationForm })
    setIsModalOpen(true)
  }

  const openEditModal = (request) => {
    setEditingRequest(request)
    reset({
      type: request.type,
      summary: request.summary,
      impactDays: String(request.impactDays ?? 0),
      budgetImpactMxn: String(request.budgetImpactMxn ?? 0),
    })
    setIsModalOpen(true)
  }

  const handleSave = async (event) => {
    event.preventDefault()
    if (isProjectClosed) {
      await Swal.fire({
        icon: 'warning',
        title: 'Proyecto cerrado',
        text: 'No se pueden registrar ni editar modificaciones de un proyecto cerrado.',
        confirmButtonText: 'Entendido',
      })
      return
    }
    if (!validate()) return
    const impactDays = Number(values.impactDays)
    const budgetImpactMxn = Number(values.budgetImpactMxn)
    if (!Number.isFinite(impactDays) || impactDays < 0 || !Number.isFinite(budgetImpactMxn)) {
      await Swal.fire({
        icon: 'warning',
        title: 'Impacto inválido',
        text: 'Los días deben ser un número no negativo y el impacto presupuestal debe ser válido.',
        confirmButtonText: 'Entendido',
      })
      return
    }

    setIsSaving(true)
    try {
      const payload = {
        ...values,
        projectId: activeProjectId,
        requester: user?.name ?? 'Project Manager',
        impactDays,
        budgetImpactMxn,
      }
      const savedRequest = unwrapApiResponse(editingRequest
        ? await httpClient.put(`/pm/modifications/${editingRequest.id}?projectId=${encodeURIComponent(activeProjectId)}`, payload)
        : await httpClient.post('/pm/modifications', payload))
      setRequests((current) => editingRequest
        ? current.map((request) => (request.id === savedRequest.id ? savedRequest : request))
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
    { key: 'id', label: 'ID', accessor: (request) => request.id },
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
      render: (request) => <span className="pm-change-summary">{request.summary}</span>,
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
      render: (request) => <span className={`pm-status-badge pm-status-badge--${request.status}`}>{statusLabels[request.status] ?? request.status}</span>,
      exportValue: (request) => statusLabels[request.status] ?? request.status,
    },
    {
      key: 'actions',
      label: 'Acciones',
      className: 'pm-actions-cell',
      render: (request) => request.status === 'pending'
        ? (
          <button aria-label={`Editar solicitud ${request.id}`} className="pm-icon-button" disabled={isProjectClosed} onClick={() => openEditModal(request)} title="Editar solicitud pendiente" type="button">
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
        <span><i className="fa-solid fa-diagram-project" /> Proyecto: <strong>{activeProject?.name ?? 'Selecciona un proyecto'}</strong></span>
        <span className="pm-status-pill"><i /> {activeProject?.status ?? 'En Curso'}</span>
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
            <span>Semana de</span>
            <input aria-label="Fecha inicial de la semana" onChange={(event) => setWeek((current) => ({ ...current, start: event.target.value }))} type="date" value={week.start} />
            <span>a</span>
            <input aria-label="Fecha final de la semana" onChange={(event) => setWeek((current) => ({ ...current, end: event.target.value }))} type="date" value={week.end} />
          </div>
          <SearchInput label="Buscar solicitudes" onChange={setSearch} placeholder="ID, tipo, solicitante o resumen…" value={search} />
          <ExportToolbar columns={columns} filename="modificaciones" rows={filteredRequests} />
        </div>
        <DataTable
          ariaLabel="Solicitudes de modificación"
          className="admin-print-target"
          columns={columns}
          emptyMessage={search ? 'No hay solicitudes que coincidan con la búsqueda.' : 'No hay solicitudes para esta semana.'}
          rows={filteredRequests}
        />
        <div className="admin-table-footer">
          <span>{filteredRequests.length} de {requests.length} solicitudes</span>
          {isLoading && <span className="admin-loading-label">Cargando solicitudes…</span>}
        </div>
      </section>

      {isModalOpen && (
        <div className="pm-modal-backdrop">
          <section aria-labelledby="change-modal-title" aria-modal="true" className="pm-modal pm-modal--wide" role="dialog">
            <div className="pm-modal-heading">
              <div>
                <span className="pm-eyebrow">SOLICITUD DE CAMBIO</span>
                <h2 id="change-modal-title">{editingRequest ? 'Editar solicitud pendiente' : 'Agregar solicitud'}</h2>
              </div>
              <button aria-label="Cerrar modal" className="pm-icon-button" onClick={() => setIsModalOpen(false)} type="button">
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            <form className="pm-form" noValidate onSubmit={handleSave}>
              <label className="pm-form-field">
                <span>Tipo de cambio</span>
                <select name="type" onChange={handleChange} value={values.type}>
                  <option value="Alcance">Alcance</option>
                  <option value="Tiempo">Tiempo</option>
                  <option value="Costo">Costo</option>
                  <option value="Alcance, tiempo y costo">Alcance, tiempo y costo</option>
                </select>
                {errors.type && <small className="pm-field-error">{errors.type}</small>}
              </label>
              <label className="pm-form-field">
                <span>Resumen y justificación del cambio</span>
                <textarea aria-invalid={Boolean(errors.summary)} name="summary" onChange={handleChange} rows="4" value={values.summary} />
                {errors.summary && <small className="pm-field-error">{errors.summary}</small>}
              </label>
              <div className="pm-form-grid">
                <label className="pm-form-field">
                  <span>Impacto estimado en cronograma (días)</span>
                  <input min="0" name="impactDays" onChange={handleChange} type="number" value={values.impactDays} />
                </label>
                <label className="pm-form-field">
                  <span>Impacto presupuestal (MXN)</span>
                  <input name="budgetImpactMxn" onChange={handleChange} step="0.01" type="number" value={values.budgetImpactMxn} />
                  <small>Usa un valor negativo si el cambio reduce el presupuesto.</small>
                </label>
              </div>
              <div className="pm-change-notice">
                <i className="fa-solid fa-circle-info" />
                La solicitud quedará pendiente; la aprobación final corresponde al cliente.
              </div>
              <div className="pm-modal-actions">
                <button className="pm-secondary-button" onClick={() => setIsModalOpen(false)} type="button">Cancelar</button>
                <button className="pm-primary-button" disabled={isSaving || isProjectClosed} type="submit">
                  <i className={`fa-solid ${isSaving ? 'fa-spinner fa-spin' : 'fa-paper-plane'}`} />
                  {isSaving ? 'Guardando…' : 'Registrar solicitud'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  )
}

export { Modifications }
