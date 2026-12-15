import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useOutletContext } from 'react-router-dom'
import Swal from 'sweetalert2'
import { httpClient } from '../../api/httpClient.jsx'
import { DataTable } from '../../components/shared/DataTable.jsx'
import { ExportToolbar } from '../../components/shared/ExportToolbar.jsx'
import { SearchInput } from '../../components/shared/SearchInput.jsx'
import { ValidarCorreccionesModal } from '../../components/modals/ValidarCorreccionesModal.jsx'
import { useCurrency } from '../../hooks/useCurrency.jsx'
import { useForm } from '../../hooks/useForm.jsx'
import { unwrapApiResponse } from '../../utils/apiResponse.jsx'
import { formatDate, formatNumber } from '../../utils/formatters.jsx'
import '../../styles/pm.css'
import '../../styles/client.css'

const clientFilterInitialValues = { search: '' }

const statusLabels = {
  pending_review: 'Pendiente',
  pending: 'Pendiente',
  approved: 'Aprobado',
  rejected: 'Rechazado',
}

const localDateFormat = (value) => {
  if (!value) return 'Sin fecha'
  const dateOnlyMatch = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!dateOnlyMatch) return formatDate(value)
  const [, year, month, day] = dateOnlyMatch
  return new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })
    .format(new Date(Number(year), Number(month) - 1, Number(day)))
}

const isExternalUrl = (value) => {
  if (!value) return false
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

const mapDeliverableFromBackend = (item) => {
  const clientStatus = String(item.estado_aprobacion_cliente ?? '').toLowerCase()
  let status = 'pending_review'
  if (clientStatus === 'aprobada' || clientStatus === 'aprobado') status = 'approved'
  else if (['rechazada', 'rechazado', 'requiere_correcciones'].includes(clientStatus)) status = 'rejected'

  const rawEvidences = Array.isArray(item.evidencias) ? item.evidencias : []
  const evidences = rawEvidences.map((ev, index) => ({
    id: ev.id ?? index,
    fileName: ev.nombre_archivo ?? ev.titulo ?? ev.url ?? 'Evidencia',
    href: ev.url ?? ev.ruta_archivo ?? '',
    notes: ev.descripcion ?? ev.comentarios ?? '',
  }))

  return {
    ...item,
    id: item.id,
    title: item.titulo ?? item.nombre ?? `Entregable #${item.id}`,
    acceptanceCriteria: item.criterios_aceptacion ?? item.descripcion ?? 'Sin criterios especificados',
    dueDate: item.fecha_compromiso ?? item.fecha_entrega_programada ?? item.fecha_fin_programada,
    status,
    evidences,
  }
}

const mapModificationFromBackend = (item) => {
  const rawEstado = String(item.estado ?? '').toLowerCase()
  let status = 'pending'
  if (rawEstado === 'aprobada' || rawEstado === 'approved') status = 'approved'
  else if (rawEstado === 'rechazada' || rawEstado === 'rejected') status = 'rejected'

  return {
    ...item,
    id: item.id,
    code: item.codigo ?? `SOL-${item.id}`,
    type: item.tipo_cambio ?? item.tipo ?? 'Cambio de alcance',
    summary: item.titulo ?? item.resumen ?? `Solicitud #${item.id}`,
    justification: item.justificacion ?? item.descripcion ?? 'Sin justificación registrada',
    impactDays: Number(item.impacto_dias ?? item.dias_impacto ?? 0) || 0,
    budgetImpactMxn: Number(item.impacto_presupuesto ?? item.impacto_economico ?? 0) || 0,
    status,
  }
}

const ClientValidations = () => {
  const { activeProjectId, activeProject } = useOutletContext()
  const { formatCurrency } = useCurrency()
  const location = useLocation()
  const { values, setFieldValue } = useForm(clientFilterInitialValues)
  const [activeTab, setActiveTab] = useState(location.state?.tab ?? 'deliverables')
  const [deliverables, setDeliverables] = useState([])
  const [modifications, setModifications] = useState([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [isLoading, setIsLoading] = useState(Boolean(activeProjectId))
  const [isSavingId, setIsSavingId] = useState('')
  const [reviewingItem, setReviewingItem] = useState(null)
  const [reviewResource, setReviewResource] = useState('deliverables')
  const [initialDecision, setInitialDecision] = useState('approved')
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false)
  const [error, setError] = useState('')

  const fetchValidationsData = useCallback(async (projectId) => {
    const data = unwrapApiResponse(await httpClient.get(
      `/cliente/proyectos/${encodeURIComponent(projectId)}`,
    ))
    const proyecto = data?.proyecto ?? data ?? {}
    const rawDeliverables = Array.isArray(proyecto.entregables) ? proyecto.entregables : []
    const rawModifications = Array.isArray(proyecto.solicitudes_modificacion)
      ? proyecto.solicitudes_modificacion
      : []

    return {
      deliverables: rawDeliverables.map(mapDeliverableFromBackend),
      modifications: rawModifications.map(mapModificationFromBackend),
    }
  }, [])

  const loadValidations = useCallback(async () => {
    if (!activeProjectId) return
    setIsLoading(true)
    setError('')
    try {
      const next = await fetchValidationsData(activeProjectId)
      setDeliverables(next.deliverables)
      setModifications(next.modifications)
    } catch (requestError) {
      setError(requestError.message || 'No se pudieron cargar las validaciones del proyecto.')
    } finally {
      setIsLoading(false)
    }
  }, [activeProjectId, fetchValidationsData])

  useEffect(() => {
    if (!activeProjectId) return undefined
    let isMounted = true

    const syncValidations = async () => {
      setError('')
      try {
        const next = await fetchValidationsData(activeProjectId)
        if (!isMounted) return
        setDeliverables(next.deliverables)
        setModifications(next.modifications)
      } catch (requestError) {
        if (isMounted) setError(requestError.message || 'No se pudieron cargar las validaciones del proyecto.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    syncValidations()
    return () => {
      isMounted = false
    }
  }, [activeProjectId, fetchValidationsData])

  const filteredDeliverables = useMemo(() => {
    const query = values.search.trim().toLocaleLowerCase('es-MX')
    return deliverables.filter((item) => {
      const matchesSearch = !query
        || `${item.title} ${item.acceptanceCriteria} ${item.evidences?.map((evidence) => evidence.fileName).join(' ')}`
          .toLocaleLowerCase('es-MX')
          .includes(query)
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [deliverables, statusFilter, values.search])

  const filteredModifications = useMemo(() => {
    const query = values.search.trim().toLocaleLowerCase('es-MX')
    return modifications.filter((item) => {
      const matchesSearch = !query
        || `${item.code} ${item.type} ${item.summary} ${item.justification}`
          .toLocaleLowerCase('es-MX')
          .includes(query)
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [modifications, statusFilter, values.search])

  const decideItem = (item, resource, decision) => {
    setReviewingItem(item)
    setReviewResource(resource)
    setInitialDecision(decision)
    setIsReviewModalOpen(true)
  }

  const submitDecision = async ({ decision, observations }) => {
    if (!reviewingItem) return
    const isDeliverable = reviewResource === 'deliverables'
    const isApproved = decision === 'approved'
    const reason = String(observations ?? '').trim()
    setIsSavingId(reviewingItem.id)
    setError('')
    try {
      if (isDeliverable) {
        const backendDecision = isApproved ? 'aprobado' : 'rechazado'
        await httpClient.patch(
          `/cliente/entregables/${encodeURIComponent(reviewingItem.id)}/dictaminar`,
          {
            decision: backendDecision,
            comentarios: reason || null,
          },
        )
      } else {
        const backendEstado = isApproved ? 'aprobada' : 'rechazada'
        await httpClient.patch(
          `/cliente/modificaciones/${encodeURIComponent(reviewingItem.id)}/dictaminar`,
          {
            estado: backendEstado,
            comentarios_cliente: reason || null,
          },
        )
      }

      await loadValidations()
      setIsReviewModalOpen(false)
      setReviewingItem(null)
      await Swal.fire({
        icon: 'success',
        title: isApproved ? 'Aprobación registrada' : 'Rechazo registrado',
        text: 'La decisión quedó registrada en la base de datos y bitácora.',
        timer: 1700,
        showConfirmButton: false,
      })
    } catch (requestError) {
      setError(requestError.message || 'No se pudo guardar la decisión.')
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo guardar',
        text: requestError.message || 'Intenta de nuevo más tarde.',
        confirmButtonText: 'Aceptar',
      })
    } finally {
      setIsSavingId('')
    }
  }

  const closeReviewModal = () => {
    if (isSavingId) return
    setIsReviewModalOpen(false)
    setReviewingItem(null)
  }

  const deliverableColumns = [
    {
      key: 'title',
      label: 'Entregable',
      render: (item) => <strong className="client-table-title">{item.title}</strong>,
    },
    {
      key: 'acceptanceCriteria',
      label: 'Criterios de aceptación',
      render: (item) => <span className="client-table-copy">{item.acceptanceCriteria}</span>,
    },
    {
      key: 'evidences',
      label: 'Evidencia',
      render: (item) => item.evidences?.length
        ? (
          <div className="client-evidence-list">
            {item.evidences.map((evidence) => (
              <span key={evidence.id}>
                <i className={`fa-solid ${isExternalUrl(evidence.href) ? 'fa-arrow-up-right-from-square' : 'fa-paperclip'}`} />
                {isExternalUrl(evidence.href)
                  ? <a href={evidence.href} rel="noreferrer" target="_blank">{evidence.fileName}</a>
                  : <strong>{evidence.fileName}</strong>}
                {evidence.notes && <small>{evidence.notes}</small>}
              </span>
            ))}
          </div>
        )
        : <span className="pm-muted-cell">Sin evidencia adjunta</span>,
      exportValue: (item) => item.evidences?.map((evidence) => evidence.fileName).join(', ') ?? '',
    },
    {
      key: 'dueDate',
      label: 'Fecha de entrega',
      className: 'admin-cell-nowrap',
      accessor: (item) => localDateFormat(item.dueDate),
    },
    {
      key: 'status',
      label: 'Estado',
      render: (item) => (
        <span className={`client-status client-status--${item.status}`}>
          {statusLabels[item.status] ?? item.status}
        </span>
      ),
      exportValue: (item) => statusLabels[item.status] ?? item.status,
    },
    {
      key: 'actions',
      label: 'Acciones',
      render: (item) => item.status === 'pending_review'
        ? (
          <div className="client-row-actions">
            <button
              className="pm-primary-button pm-small-button"
              disabled={isSavingId === item.id}
              onClick={() => decideItem(item, 'deliverables', 'approved')}
              type="button"
            >
              Aprobar
            </button>
            <button
              className="pm-danger-button pm-small-button"
              disabled={Boolean(isSavingId)}
              onClick={() => decideItem(item, 'deliverables', 'rejected')}
              type="button"
            >
              Rechazar
            </button>
          </div>
        )
        : <span className="pm-muted-cell">Decisión registrada</span>,
      exportValue: () => '',
    },
  ]

  const modificationColumns = [
    { key: 'code', label: 'ID' },
    { key: 'type', label: 'Tipo' },
    {
      key: 'summary',
      label: 'Resumen y justificación',
      render: (item) => (
        <div className="client-change-copy">
          <strong>{item.summary}</strong>
          <small>{item.justification}</small>
        </div>
      ),
    },
    {
      key: 'impact',
      label: 'Impacto estimado',
      render: (item) => (
        <div className="client-impact-copy">
          <strong>{formatNumber(item.impactDays)} días</strong>
          <small>{formatCurrency(item.budgetImpactMxn ?? 0, 'MXN')}</small>
        </div>
      ),
      exportValue: (item) => `${formatNumber(item.impactDays)} días · ${formatCurrency(item.budgetImpactMxn ?? 0, 'MXN')}`,
    },
    {
      key: 'status',
      label: 'Estado',
      render: (item) => (
        <span className={`client-status client-status--${item.status}`}>
          {statusLabels[item.status] ?? item.status}
        </span>
      ),
      exportValue: (item) => statusLabels[item.status] ?? item.status,
    },
    {
      key: 'actions',
      label: 'Acciones',
      render: (item) => item.status === 'pending'
        ? (
          <div className="client-row-actions">
            <button
              className="pm-secondary-button pm-small-button"
              onClick={() => Swal.fire({
                title: item.summary,
                text: `Justificación: ${item.justification} · Impacto: ${formatNumber(item.impactDays)} días y ${formatCurrency(item.budgetImpactMxn ?? 0, 'MXN')}.`,
                confirmButtonText: 'Cerrar',
              })}
              type="button"
            >
              Ver detalles
            </button>
            <button
              className="pm-primary-button pm-small-button"
              disabled={Boolean(isSavingId)}
              onClick={() => decideItem(item, 'modifications', 'approved')}
              type="button"
            >
              Aprobar
            </button>
            <button
              className="pm-danger-button pm-small-button"
              disabled={Boolean(isSavingId)}
              onClick={() => decideItem(item, 'modifications', 'rejected')}
              type="button"
            >
              Rechazar
            </button>
          </div>
        )
        : <span className="pm-muted-cell">Decisión registrada</span>,
      exportValue: () => '',
    },
  ]

  return (
    <section className="pm-page client-page">
      <header className="pm-page-header">
        <div>
          <span className="pm-eyebrow">ENTREGABLES Y CAMBIOS</span>
          <h1>Validaciones/Aprobaciones</h1>
          <p>Revisa evidencias, criterios de aceptación e impactos antes de registrar tu decisión.</p>
        </div>
        <span className="pm-status-pill"><i /> {activeProject?.name ?? 'Proyecto activo'}</span>
      </header>

      {error && <div className="pm-alert" role="alert">{error}</div>}
      <div aria-label="Secciones de validación" className="client-tabs" role="tablist">
        <button
          aria-selected={activeTab === 'deliverables'}
          className={activeTab === 'deliverables' ? 'client-tab client-tab--active' : 'client-tab'}
          onClick={() => {
            setActiveTab('deliverables')
            setStatusFilter('all')
          }}
          role="tab"
          type="button"
        >
          <i className="fa-solid fa-file-circle-check" /> Entregables por Validar
          <span>{deliverables.filter((item) => item.status === 'pending_review').length}</span>
        </button>
        <button
          aria-selected={activeTab === 'changes'}
          className={activeTab === 'changes' ? 'client-tab client-tab--active' : 'client-tab'}
          onClick={() => {
            setActiveTab('changes')
            setStatusFilter('all')
          }}
          role="tab"
          type="button"
        >
          <i className="fa-solid fa-arrows-rotate" /> Solicitudes de Cambio
          <span>{modifications.filter((item) => item.status === 'pending').length}</span>
        </button>
      </div>

      <section aria-busy={isLoading} className="pm-panel client-panel client-validation-panel">
        <div className="client-validation-toolbar">
          <div>
            <span className="pm-eyebrow">{activeTab === 'deliverables' ? 'REVISIÓN DE ENTREGAS' : 'CONTROL DE CAMBIOS'}</span>
            <h2>{activeTab === 'deliverables' ? 'Entregables Pendientes de Validación' : 'Solicitudes de cambios'}</h2>
          </div>
          <div className="client-validation-filters">
            <SearchInput
              label="Buscar validaciones"
              onChange={(value) => setFieldValue('search', value)}
              placeholder={activeTab === 'deliverables' ? 'Entregable o criterio…' : 'Tipo, resumen o justificación…'}
              value={values.search}
            />
            <label className="pm-filter-control">
              <span>Estado</span>
              <select aria-label="Filtrar por estado" onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
                <option value="all">Todos</option>
                <option value={activeTab === 'deliverables' ? 'pending_review' : 'pending'}>Pendiente</option>
                <option value="approved">Aprobado</option>
                <option value="rejected">Rechazado</option>
              </select>
            </label>
            <ExportToolbar
              columns={activeTab === 'deliverables' ? deliverableColumns : modificationColumns}
              filename={activeTab === 'deliverables' ? 'entregables-proyecto' : 'solicitudes-cambio'}
              label="Exportar"
              rows={activeTab === 'deliverables' ? filteredDeliverables : filteredModifications}
              variant="dropdown"
            />
          </div>
        </div>
        {activeTab === 'deliverables'
          ? (
            <DataTable
              ariaLabel="Entregables del cliente por validar"
              columns={deliverableColumns}
              emptyMessage={isLoading ? 'Cargando entregables…' : 'No hay entregables con esos filtros.'}
              rows={filteredDeliverables}
            />
          )
          : (
            <DataTable
              ariaLabel="Solicitudes de cambio del proyecto"
              columns={modificationColumns}
              emptyMessage={isLoading ? 'Cargando solicitudes…' : 'No hay solicitudes de cambio con esos filtros.'}
              rows={filteredModifications}
            />
          )}
        <div className="admin-table-footer">
          <span>
            {activeTab === 'deliverables'
              ? `${filteredDeliverables.length} entregables visibles`
              : `${filteredModifications.length} solicitudes visibles`}
          </span>
          {isLoading && <span className="admin-loading-label">Actualizando…</span>}
        </div>
      </section>
      <ValidarCorreccionesModal
        initialDecision={initialDecision}
        isSaving={Boolean(reviewingItem && isSavingId === reviewingItem.id)}
        item={reviewingItem}
        onClose={closeReviewModal}
        onSubmit={submitDecision}
        open={isReviewModalOpen}
      />
    </section>
  )
}

export { ClientValidations }
