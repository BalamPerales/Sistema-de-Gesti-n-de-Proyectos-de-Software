import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Swal from 'sweetalert2'
import { httpClient } from '../../api/httpClient.js'
import { DataTable } from '../../components/shared/DataTable.jsx'
import { ExportToolbar } from '../../components/shared/ExportToolbar.jsx'
import { SearchInput } from '../../components/shared/SearchInput.jsx'
import { useForm } from '../../hooks/useForm.js'
import { toApiCollection, unwrapApiResponse } from '../../utils/apiResponse.js'
import { formatDate } from '../../utils/formatters.js'
import '../../styles/pm.css'

const emptyDeliverableForm = {
  title: '',
  responsibleId: '',
  dueDate: '',
  acceptanceCriteria: '',
  status: 'pending',
  estimatedHours: '',
  progress: 0,
}

const statusLabels = {
  approved: 'Aprobado',
  in_progress: 'En proceso',
  pending: 'Pendiente',
  returned: 'Devuelto',
}

const Deliverables = () => {
  const { activeProjectId, activeProject } = useOutletContext()
  const isProjectClosed = activeProject?.status === 'Cerrado'
  const { values, errors, handleChange, reset, validate } = useForm(emptyDeliverableForm, {
    title: { required: true, minLength: 3 },
    dueDate: { required: true },
    acceptanceCriteria: { required: true, minLength: 5 },
  })
  const [deliverables, setDeliverables] = useState([])
  const [members, setMembers] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [isLoading, setIsLoading] = useState(Boolean(activeProjectId))
  const [isSaving, setIsSaving] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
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
    reset({ ...emptyDeliverableForm })
    setIsModalOpen(true)
  }

  const openEditModal = (item) => {
    setEditingItem(item)
    reset({
      title: item.title,
      responsibleId: item.responsibleId ?? '',
      dueDate: item.dueDate,
      acceptanceCriteria: item.acceptanceCriteria,
      status: item.status,
      estimatedHours: String(item.estimatedHours ?? 0),
      progress: item.progress ?? 0,
    })
    setIsModalOpen(true)
  }

  const handleSave = async (event) => {
    event.preventDefault()
    if (isProjectClosed) {
      await Swal.fire({
        icon: 'warning',
        title: 'Proyecto cerrado',
        text: 'No se pueden editar entregables de un proyecto cerrado.',
        confirmButtonText: 'Entendido',
      })
      return
    }
    if (!validate()) return
    const progress = Number(values.progress)
    const estimatedHours = Number(values.estimatedHours)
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
        ...values,
        projectId: activeProjectId,
        estimatedHours,
        progress: values.status === 'approved' ? 100 : progress,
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

  const handleReview = async (item, status) => {
    if (isProjectClosed) {
      await Swal.fire({
        icon: 'warning',
        title: 'Proyecto cerrado',
        text: 'No se pueden revisar entregables de un proyecto cerrado.',
        confirmButtonText: 'Entendido',
      })
      return
    }
    let reviewNote = ''
    if (status === 'returned') {
      const result = await Swal.fire({
        title: 'Devolver entregable',
        input: 'textarea',
        inputLabel: 'Indica las correcciones necesarias',
        inputPlaceholder: 'Escribe las observaciones para el responsable…',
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
        title: '¿Aprobar entregable?',
        text: `Se marcará "${item.title}" como aprobado.`,
        showCancelButton: true,
        confirmButtonText: 'Aprobar',
        cancelButtonText: 'Cancelar',
      })
      if (!result.isConfirmed) return
    }

    try {
      const updatedItem = unwrapApiResponse(await httpClient.patch(
        `/pm/deliverables/${item.id}?projectId=${encodeURIComponent(activeProjectId)}`,
        { projectId: activeProjectId, status, progress: status === 'approved' ? 100 : item.progress, reviewNote },
      ))
      setDeliverables((current) => current.map((entry) => (
        entry.id === updatedItem.id ? updatedItem : entry
      )))
      await Swal.fire({
        icon: 'success',
        title: status === 'approved' ? 'Entregable aprobado' : 'Entregable devuelto',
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

      {isModalOpen && (
        <div className="pm-modal-backdrop">
          <section aria-labelledby="deliverable-modal-title" aria-modal="true" className="pm-modal pm-modal--wide" role="dialog">
            <div className="pm-modal-heading">
              <div>
                <span className="pm-eyebrow">PLANIFICACIÓN DEL PROYECTO</span>
                <h2 id="deliverable-modal-title">{editingItem ? 'Editar entregable' : 'Crear entregable'}</h2>
              </div>
              <button aria-label="Cerrar modal" className="pm-icon-button" onClick={() => setIsModalOpen(false)} type="button">
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            <form className="pm-form" noValidate onSubmit={handleSave}>
              <label className="pm-form-field">
                <span>Nombre del entregable</span>
                <input aria-invalid={Boolean(errors.title)} name="title" onChange={handleChange} value={values.title} />
                {errors.title && <small className="pm-field-error">{errors.title}</small>}
              </label>
              <div className="pm-form-grid">
                <label className="pm-form-field">
                  <span>Responsable</span>
                  <select name="responsibleId" onChange={handleChange} value={values.responsibleId}>
                    <option value="">Sin asignar</option>
                    {members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
                  </select>
                </label>
                <label className="pm-form-field">
                  <span>Fecha límite</span>
                  <input aria-invalid={Boolean(errors.dueDate)} name="dueDate" onChange={handleChange} type="date" value={values.dueDate} />
                  {errors.dueDate && <small className="pm-field-error">{errors.dueDate}</small>}
                </label>
              </div>
              <label className="pm-form-field">
                <span>Criterios de aceptación</span>
                <textarea aria-invalid={Boolean(errors.acceptanceCriteria)} name="acceptanceCriteria" onChange={handleChange} rows="3" value={values.acceptanceCriteria} />
                {errors.acceptanceCriteria && <small className="pm-field-error">{errors.acceptanceCriteria}</small>}
              </label>
              <div className="pm-form-grid pm-form-grid--three">
                <label className="pm-form-field">
                  <span>Estado</span>
                  <select name="status" onChange={handleChange} value={values.status}>
                    {Object.entries(statusLabels).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
                  </select>
                </label>
                <label className="pm-form-field">
                  <span>Horas estimadas</span>
                  <input min="0" name="estimatedHours" onChange={handleChange} type="number" value={values.estimatedHours} />
                </label>
                <label className="pm-form-field">
                  <span>Avance (%)</span>
                  <input max="100" min="0" name="progress" onChange={handleChange} type="number" value={values.progress} />
                </label>
              </div>
              <div className="pm-modal-actions">
                <button className="pm-secondary-button" onClick={() => setIsModalOpen(false)} type="button">Cancelar</button>
                <button className="pm-primary-button" disabled={isSaving || isProjectClosed} type="submit">
                  <i className={`fa-solid ${isSaving ? 'fa-spinner fa-spin' : 'fa-floppy-disk'}`} />
                  {isSaving ? 'Guardando…' : 'Guardar entregable'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  )
}

export { Deliverables }
