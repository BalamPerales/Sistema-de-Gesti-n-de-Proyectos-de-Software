import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Swal from 'sweetalert2'
import { BarraExportacion as ExportToolbar } from '../../components/BarraExportacion.jsx'
import { CampoBusqueda as SearchInput } from '../../components/CampoBusqueda.jsx'
import { TablaDatos as DataTable } from '../../components/TablaDatos.jsx'
import { CrearEditarElementoModal } from '../../components/modales/CrearEditarElementoModal.jsx'
import { ValidarCorreccionesModal } from '../../components/modales/ValidarCorreccionesModal.jsx'
import { clienteHttp as httpClient } from '../../context/servicios/clienteHttp.js'
import { formatearFecha as formatDate } from '../../context/servicios/formateadores.js'
import { aColeccionApi as toApiCollection, desempaquetarRespuesta as unwrapApiResponse } from '../../context/servicios/respuestaApi.js'

const statusLabels = {
  approved: 'Aprobado',
  in_progress: 'En proceso',
  pending: 'Pendiente',
  returned: 'Devuelto',
}

const Entregables = () => {
  const { proyectoActivoId: activeProjectId, proyectoActivo: activeProject } = useOutletContext()
  const isProjectClosed = activeProject?.status === 'Cerrado'
  const [deliverables, setDeliverables] = useState([])
  const [members, setMembers] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [isLoading, setIsLoading] = useState(Boolean(activeProjectId))
  const [isSaving, setIsSaving] = useState(false)
  const [isReviewing, setIsReviewing] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [reviewingItem, setReviewingItem] = useState(null)
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false)
  const [initialDecision, setInitialDecision] = useState('approved')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!activeProjectId) return undefined

    let isMounted = true
    const loadData = async () => {
      setIsLoading(true)
      setError('')
      try {
        const query = `?projectId=${encodeURIComponent(activeProjectId)}`
        const [deliverableResult, memberResult] = await Promise.all([
          httpClient.get(`/pm/deliverables${query}`),
          httpClient.get(`/pm/team${query}`),
        ])
        if (isMounted) {
          setDeliverables(toApiCollection(deliverableResult))
          setMembers(toApiCollection(memberResult))
        }
      } catch (requestError) {
        if (isMounted) setError(requestError.message || 'No se pudieron cargar los entregables.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadData()
    return () => {
      isMounted = false
    }
  }, [activeProjectId])

  const filteredDeliverables = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('es-MX')
    return deliverables.filter((item) => {
      const responsible = members.find((member) => member.id === item.responsibleId)?.name ?? ''
      const matchesSearch = !normalizedSearch
        || `${item.title} ${item.acceptanceCriteria} ${responsible}`
          .toLocaleLowerCase('es-MX')
          .includes(normalizedSearch)
      return matchesSearch && (statusFilter === 'all' || item.status === statusFilter)
    })
  }, [deliverables, members, search, statusFilter])

  const openCreateModal = () => {
    setEditingItem(null)
    setIsModalOpen(true)
  }

  const openEditModal = (item) => {
    setEditingItem(item)
    setIsModalOpen(true)
  }

  const handleSave = async (formValues) => {
    if (isProjectClosed) {
      await Swal.fire({
        icon: 'warning',
        title: 'Proyecto cerrado',
        text: 'No se pueden editar entregables de un proyecto cerrado.',
        confirmButtonText: 'Entendido',
      })
      return
    }
    const progress = Number(formValues.progress)
    const estimatedHours = Number(formValues.estimatedHours)
    if (progress < 0 || progress > 100 || estimatedHours < 0) {
      await Swal.fire({
        icon: 'warning',
        title: 'Revisa el avance',
        text: 'El progreso debe estar entre 0% y 100%, y las horas estimadas no pueden ser negativas.',
        confirmButtonText: 'Entendido',
      })
      return
    }
    setIsSaving(true)
    try {
      const payload = {
        ...formValues,
        projectId: activeProjectId,
        estimatedHours,
        progress: formValues.status === 'approved' ? 100 : progress,
      }
      const savedItem = unwrapApiResponse(editingItem
        ? await httpClient.put(`/pm/deliverables/${editingItem.id}?projectId=${encodeURIComponent(activeProjectId)}`, payload)
        : await httpClient.post('/pm/deliverables', payload))
      setDeliverables((current) => editingItem
        ? current.map((item) => (item.id === savedItem.id ? savedItem : item))
        : [savedItem, ...current])
      setIsModalOpen(false)
      await Swal.fire({
        icon: 'success',
        title: editingItem ? 'Entregable actualizado' : 'Entregable creado',
        timer: 1500,
        showConfirmButton: false,
      })
    } catch (requestError) {
      setError(requestError.message || 'No se pudo guardar el entregable.')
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

  const handleReview = (item, decision) => {
    if (isProjectClosed) {
      Swal.fire({
        icon: 'warning',
        title: 'Proyecto cerrado',
        text: 'No se pueden revisar entregables de un proyecto cerrado.',
        confirmButtonText: 'Entendido',
      })
      return
    }
    setReviewingItem(item)
    setInitialDecision(decision)
    setIsReviewModalOpen(true)
  }

  const submitReview = async ({ decision, observations }) => {
    if (!reviewingItem) return
    const status = decision
    setIsReviewing(true)
    try {
      const updatedItem = unwrapApiResponse(await httpClient.patch(
        `/pm/deliverables/${reviewingItem.id}?projectId=${encodeURIComponent(activeProjectId)}`,
        {
          projectId: activeProjectId,
          status,
          progress: status === 'approved' ? 100 : reviewingItem.progress,
          reviewNote: observations,
        },
      ))
      setDeliverables((current) => current.map((entry) => (
        entry.id === updatedItem.id ? updatedItem : entry
      )))
      setIsReviewModalOpen(false)
      await Swal.fire({
        icon: 'success',
        title: status === 'approved' ? 'Entregable aprobado' : status === 'returned' ? 'Entregable devuelto' : 'Entregable rechazado',
        timer: 1400,
        showConfirmButton: false,
      })
    } catch (requestError) {
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo revisar',
        text: requestError.message || 'Intenta de nuevo más tarde.',
        confirmButtonText: 'Aceptar',
      })
    } finally {
      setIsReviewing(false)
    }
  }

  const columns = [
    {
      key: 'title',
      label: 'Entregable',
      render: (item) => (
        <div className="pm-deliverable-cell">
          <strong>{item.title}</strong>
          <small>{item.acceptanceCriteria}</small>
        </div>
      ),
      exportValue: (item) => item.title,
    },
    {
      key: 'responsibleId',
      label: 'Responsable',
      accessor: (item) => members.find((member) => member.id === item.responsibleId)?.name ?? 'Sin asignar',
    },
    {
      key: 'dueDate',
      label: 'Fecha límite',
      className: 'admin-cell-nowrap',
      accessor: (item) => formatDate(item.dueDate),
    },
    {
      key: 'progress',
      label: 'Avance',
      render: (item) => (
        <div className="pm-table-progress">
          <div className="pm-progress-track"><span style={{ width: `${Math.min(100, Math.max(0, item.progress || 0))}%` }} /></div>
          <small>{item.progress ?? 0}%</small>
        </div>
      ),
      exportValue: (item) => `${item.progress ?? 0}%`,
    },
    {
      key: 'status',
      label: 'Estado',
      render: (item) => <span className={`pm-status-badge pm-status-badge--${item.status}`}>{statusLabels[item.status] ?? item.status}</span>,
      exportValue: (item) => statusLabels[item.status] ?? item.status,
    },
    {
      key: 'actions',
      label: 'Acciones',
      className: 'pm-actions-cell',
      render: (item) => (
        <div className="pm-row-actions">
          <button aria-label={`Editar ${item.title}`} className="pm-icon-button" disabled={isProjectClosed} onClick={() => openEditModal(item)} title="Editar" type="button">
            <i className="fa-solid fa-pen" />
          </button>
          {item.status !== 'approved' && (
            <button aria-label={`Aprobar ${item.title}`} className="pm-icon-button pm-icon-button--success" disabled={isProjectClosed} onClick={() => handleReview(item, 'approved')} title="Aprobar" type="button">
              <i className="fa-solid fa-check" />
            </button>
          )}
          {item.status !== 'returned' && item.status !== 'approved' && (
            <button aria-label={`Devolver ${item.title}`} className="pm-icon-button pm-icon-button--danger" disabled={isProjectClosed} onClick={() => handleReview(item, 'returned')} title="Devolver con observaciones" type="button">
              <i className="fa-solid fa-arrow-rotate-left" />
            </button>
          )}
        </div>
      ),
      exportValue: () => '',
    },
  ]

  return (
    <section className="pm-page">
      <header className="pm-page-header">
        <div>
          <span className="pm-eyebrow">SEGUIMIENTO DE ENTREGAS</span>
          <h1>Actividades y Entregables</h1>
          <p>Organiza responsables, fechas, criterios de aceptación y revisiones.</p>
        </div>
        <button className="pm-primary-button" disabled={!activeProjectId || isProjectClosed} onClick={openCreateModal} type="button">
          <i className="fa-solid fa-plus" />
          Nuevo entregable
        </button>
      </header>

      {isProjectClosed && (
        <div className="pm-closed-notice" role="status">
          <i className="fa-solid fa-lock" /> El proyecto está cerrado; la creación, edición y revisión de entregables están bloqueadas.
        </div>
      )}
      {error && <div className="pm-alert" role="alert">{error}</div>}
      <section className="pm-panel pm-list-panel">
        <div className="pm-list-toolbar">
          <SearchInput label="Buscar entregables" onChange={setSearch} placeholder="Entregable, criterio o responsable…" value={search} />
          <div className="pm-toolbar-filters">
            <label className="pm-filter-control">
              <span>Estado</span>
              <select aria-label="Filtrar entregables por estado" onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
                <option value="all">Todos los estados</option>
                {Object.entries(statusLabels).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
              </select>
            </label>
            <ExportToolbar columns={columns} filename="entregables" rows={filteredDeliverables} />
          </div>
        </div>
        <DataTable
          ariaLabel="Actividades y entregables"
          className="admin-print-target"
          columns={columns}
          emptyMessage={search || statusFilter !== 'all' ? 'No hay entregables con esos filtros.' : 'No hay entregables registrados.'}
          rows={filteredDeliverables}
        />
        <div className="admin-table-footer">
          <span>{filteredDeliverables.length} de {deliverables.length} entregables</span>
          {isLoading && <span className="admin-loading-label">Cargando entregables…</span>}
        </div>
      </section>

      <CrearEditarElementoModal
        initialValue={editingItem}
        isSaving={isSaving}
        members={members}
        mode="deliverable"
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSave}
        open={isModalOpen}
      />
      <ValidarCorreccionesModal
        initialDecision={initialDecision}
        isSaving={isReviewing}
        item={reviewingItem}
        onClose={() => setIsReviewModalOpen(false)}
        onSubmit={submitReview}
        open={isReviewModalOpen}
      />
    </section>
  )
}

export { Entregables }
export default Entregables
