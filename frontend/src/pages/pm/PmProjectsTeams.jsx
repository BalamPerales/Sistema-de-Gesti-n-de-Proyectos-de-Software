import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Swal from 'sweetalert2'
import { httpClient } from '../../api/httpClient.js'
import { DataTable } from '../../components/shared/DataTable.jsx'
import { useForm } from '../../hooks/useForm.js'
import { useCurrency } from '../../hooks/useCurrency.js'
import { toApiCollection, unwrapApiResponse } from '../../utils/apiResponse.js'
import { formatNumber } from '../../utils/formatters.js'
import '../../styles/pm.css'

const emptyMemberForm = {
  name: '',
  profile: '',
  commercialRateMxn: '',
  internalRateMxn: '',
  estimatedHours: '',
}

const PmProjectsTeams = () => {
  const { activeProjectId, activeProject } = useOutletContext()
  const isProjectClosed = activeProject?.status === 'Cerrado'
  const { formatCurrency } = useCurrency()
  const { values, errors, handleChange, reset, validate } = useForm(emptyMemberForm, {
    name: { required: true, minLength: 2 },
    profile: { required: true, minLength: 2 },
    commercialRateMxn: { required: true },
    internalRateMxn: { required: true },
  })
  const [members, setMembers] = useState([])
  const [isLoading, setIsLoading] = useState(Boolean(activeProjectId))
  const [isSaving, setIsSaving] = useState(false)
  const [editingMember, setEditingMember] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!activeProjectId) return undefined
    let isMounted = true
    const loadMembers = async () => {
      setIsLoading(true)
      setError('')
      try {
        const result = await httpClient.get(`/pm/team?projectId=${encodeURIComponent(activeProjectId)}`)
        if (isMounted) setMembers(toApiCollection(result))
      } catch (requestError) {
        if (isMounted) setError(requestError.message || 'No se pudo cargar el equipo del proyecto.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }
    loadMembers()
    return () => {
      isMounted = false
    }
  }, [activeProjectId])

  const openCreateModal = () => {
    setEditingMember(null)
    reset({ ...emptyMemberForm })
    setIsModalOpen(true)
  }

  const openEditModal = (member) => {
    setEditingMember(member)
    reset({
      name: member.name,
      profile: member.profile,
      commercialRateMxn: String(member.commercialRateMxn),
      internalRateMxn: String(member.internalRateMxn),
      estimatedHours: String(member.estimatedHours ?? 0),
    })
    setIsModalOpen(true)
  }

  const handleSave = async (event) => {
    event.preventDefault()
    if (!validate()) return
    const commercialRateMxn = Number(values.commercialRateMxn)
    const internalRateMxn = Number(values.internalRateMxn)
    if (commercialRateMxn <= 0 || internalRateMxn <= 0 || Number(values.estimatedHours || 0) < 0) {
      await Swal.fire({
        icon: 'warning',
        title: 'Revisa las tarifas y horas',
        text: 'Las tarifas deben ser mayores a cero y las horas no pueden ser negativas.',
        confirmButtonText: 'Entendido',
      })
      return
    }

    setIsSaving(true)
    try {
      const payload = {
        ...values,
        projectId: activeProjectId,
        commercialRateMxn,
        internalRateMxn,
        estimatedHours: Number(values.estimatedHours) || 0,
      }
      const savedMember = unwrapApiResponse(editingMember
        ? await httpClient.put(`/pm/team/${editingMember.id}?projectId=${encodeURIComponent(activeProjectId)}`, payload)
        : await httpClient.post('/pm/team', payload))
      setMembers((current) => editingMember
        ? current.map((member) => (member.id === savedMember.id ? savedMember : member))
        : [...current, savedMember])
      setIsModalOpen(false)
      await Swal.fire({
        icon: 'success',
        title: editingMember ? 'Integrante actualizado' : 'Integrante asignado',
        timer: 1500,
        showConfirmButton: false,
      })
    } catch (requestError) {
      setError(requestError.message || 'No se pudo guardar el integrante.')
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
      key: 'name',
      label: 'Integrante',
      render: (member) => (
        <div className="pm-person-cell">
          <span className="pm-person-avatar">{member.name.slice(0, 1).toUpperCase()}</span>
          <span><strong>{member.name}</strong><small>{member.profile}</small></span>
        </div>
      ),
      exportValue: (member) => member.name,
    },
    {
      key: 'estimatedHours',
      label: 'Horas estimadas',
      accessor: (member) => `${formatNumber(member.estimatedHours)} h`,
    },
    {
      key: 'commercialRateMxn',
      label: 'Tarifa comercial / h',
      accessor: (member) => formatCurrency(member.commercialRateMxn, 'MXN'),
    },
    {
      key: 'internalRateMxn',
      label: 'Costo interno / h',
      accessor: (member) => formatCurrency(member.internalRateMxn, 'MXN'),
    },
    {
      key: 'actions',
      label: 'Acciones',
      className: 'admin-actions-cell',
      render: (member) => (
        <button
          aria-label={`Editar ${member.name}`}
          className="admin-icon-button"
          disabled={isProjectClosed}
          onClick={() => openEditModal(member)}
          title="Editar perfil y tarifas"
          type="button"
        >
          <i aria-hidden="true" className="fa-solid fa-pen" />
        </button>
      ),
      exportValue: () => '',
    },
  ]

  return (
    <section className="pm-page">
      <header className="pm-page-header">
        <div>
          <span className="pm-eyebrow">OPERACIÓN DEL PROYECTO</span>
          <h1>Proyectos y Equipos</h1>
          <p>Administra perfiles técnicos y tarifas del equipo asignado.</p>
        </div>
        <button className="pm-primary-button" disabled={!activeProjectId || isProjectClosed} onClick={openCreateModal} type="button">
          <i aria-hidden="true" className="fa-solid fa-user-plus" />
          Asignar integrante
        </button>
      </header>

      {isProjectClosed && (
        <div className="pm-closed-notice" role="status">
          <i className="fa-solid fa-lock" /> El proyecto está cerrado; la asignación y edición del equipo están bloqueadas.
        </div>
      )}
      {error && <div className="pm-alert" role="alert">{error}</div>}
      <section className="pm-project-overview pm-panel">
        <div className="pm-project-mark"><i aria-hidden="true" className="fa-solid fa-diagram-project" /></div>
        <div className="pm-project-overview-copy">
          <span className="pm-eyebrow">PROYECTO ACTIVO</span>
          <h2>{activeProject?.name ?? 'Selecciona un proyecto'}</h2>
          <p>Responsable: {activeProject?.manager ?? '—'}</p>
        </div>
        <div className="pm-project-overview-stats">
          <span><strong>{formatCurrency(activeProject?.budget ?? 0, 'MXN')}</strong><small>Presupuesto asignado</small></span>
          <span><strong>{members.length}</strong><small>Integrantes del equipo</small></span>
        </div>
      </section>

      <section className="pm-panel pm-list-panel">
        <div className="pm-panel-heading pm-list-heading">
          <div>
            <span className="pm-eyebrow">RECURSOS ASIGNADOS</span>
            <h2>Equipo del proyecto</h2>
          </div>
          <span className="pm-count-chip"><i className="fa-solid fa-users" /> {members.length} integrantes</span>
        </div>
        <DataTable
          ariaLabel="Integrantes asignados al proyecto"
          className="admin-print-target"
          columns={columns}
          emptyMessage={isLoading ? 'Cargando integrantes…' : 'Aún no hay integrantes asignados.'}
          rows={members}
        />
        <div className="admin-table-footer">
          <span>{members.length} integrantes asignados a {activeProject?.name ?? '—'}</span>
          {isLoading && <span className="admin-loading-label">Cargando equipo…</span>}
        </div>
      </section>

      {isModalOpen && (
        <div className="pm-modal-backdrop">
          <section aria-labelledby="team-modal-title" aria-modal="true" className="pm-modal" role="dialog">
            <div className="pm-modal-heading">
              <div>
                <span className="pm-eyebrow">EQUIPO DEL PROYECTO</span>
                <h2 id="team-modal-title">{editingMember ? 'Editar integrante' : 'Asignar integrante'}</h2>
              </div>
              <button aria-label="Cerrar modal" className="pm-icon-button" onClick={() => setIsModalOpen(false)} type="button">
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            <form className="pm-form" noValidate onSubmit={handleSave}>
              <label className="pm-form-field">
                <span>Nombre</span>
                <input aria-invalid={Boolean(errors.name)} name="name" onChange={handleChange} value={values.name} />
                {errors.name && <small className="pm-field-error">{errors.name}</small>}
              </label>
              <label className="pm-form-field">
                <span>Perfil técnico</span>
                <input aria-invalid={Boolean(errors.profile)} name="profile" onChange={handleChange} placeholder="Ej. Desarrollador Backend" value={values.profile} />
                {errors.profile && <small className="pm-field-error">{errors.profile}</small>}
              </label>
              <div className="pm-form-grid">
                <label className="pm-form-field">
                  <span>Tarifa comercial (MXN/h)</span>
                  <input aria-invalid={Boolean(errors.commercialRateMxn)} min="0.01" name="commercialRateMxn" onChange={handleChange} type="number" value={values.commercialRateMxn} />
                  {errors.commercialRateMxn && <small className="pm-field-error">{errors.commercialRateMxn}</small>}
                </label>
                <label className="pm-form-field">
                  <span>Costo interno (MXN/h)</span>
                  <input aria-invalid={Boolean(errors.internalRateMxn)} min="0.01" name="internalRateMxn" onChange={handleChange} type="number" value={values.internalRateMxn} />
                  {errors.internalRateMxn && <small className="pm-field-error">{errors.internalRateMxn}</small>}
                </label>
              </div>
              <label className="pm-form-field">
                <span>Horas estimadas asignadas</span>
                <input min="0" name="estimatedHours" onChange={handleChange} type="number" value={values.estimatedHours} />
              </label>
              <div className="pm-modal-actions">
                <button className="pm-secondary-button" onClick={() => setIsModalOpen(false)} type="button">Cancelar</button>
                <button className="pm-primary-button" disabled={isSaving || isProjectClosed} type="submit">
                  <i className={`fa-solid ${isSaving ? 'fa-spinner fa-spin' : 'fa-floppy-disk'}`} />
                  {isSaving ? 'Guardando…' : 'Guardar integrante'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  )
}

export { PmProjectsTeams }
