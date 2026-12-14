import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Swal from 'sweetalert2'
import { httpClient } from '../../api/httpClient.jsx'
import { DataTable } from '../../components/shared/DataTable.jsx'
import { CrearEditarElementoModal } from '../../components/modals/CrearEditarElementoModal.jsx'
import { useCurrency } from '../../hooks/useCurrency.jsx'
import { unwrapApiResponse } from '../../utils/apiResponse.jsx'
import { formatNumber } from '../../utils/formatters.jsx'
import '../../styles/pm.css'

const normalizeMember = (member) => {
  const userName = member.name ?? member.usuario?.nombre ?? member.usuario?.name ?? 'Integrante'
  const profileName = member.profile
    ?? member.perfil_profesional?.nombre
    ?? member.perfilProfesional?.nombre
    ?? member.perfil_profesional?.codigo
    ?? member.perfilProfesional?.codigo
    ?? 'Perfil asignado'

  return {
    ...member,
    id: member.id,
    name: userName,
    profile: profileName,
    estimatedHours: Number(member.estimatedHours ?? member.horas_estimadas) || 0,
    commercialRateMxn: Number(member.commercialRateMxn ?? member.tarifa_comercial_mxn ?? member.tarifa_hora) || 0,
    internalRateMxn: Number(member.internalRateMxn ?? member.costo_interno_mxn ?? member.costo_hora) || 0,
  }
}

const PmProjectsTeams = () => {
  const { activeProjectId, activeProject } = useOutletContext()
  const isProjectClosed = ['cerrado', 'cancelado'].includes(
    String(activeProject?.status ?? activeProject?.estado ?? '').toLowerCase(),
  )
  const { formatCurrency } = useCurrency()
  const [members, setMembers] = useState([])
  const [projectDetail, setProjectDetail] = useState(null)
  const [isLoading, setIsLoading] = useState(Boolean(activeProjectId))
  const [isSaving, setIsSaving] = useState(false)
  const [editingMember, setEditingMember] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [error, setError] = useState('')

  const loadProjectTeam = useCallback(async () => {
    if (!activeProjectId) return
    setIsLoading(true)
    setError('')
    try {
      const payload = unwrapApiResponse(
        await httpClient.get(`/pm/proyectos/${encodeURIComponent(activeProjectId)}`),
      )
      const proyecto = payload?.proyecto ?? payload ?? {}
      const rawMembers = Array.isArray(proyecto.miembros) ? proyecto.miembros : []
      setProjectDetail(proyecto)
      setMembers(rawMembers.map(normalizeMember))
      setError('')
    } catch (requestError) {
      if (members.length === 0) {
        setError(requestError.message || 'No se pudo cargar el equipo del proyecto.')
      }
    } finally {
      setIsLoading(false)
    }
  }, [activeProjectId])

  useEffect(() => {
    if (!activeProjectId) return undefined
    let isMounted = true

    const run = async () => {
      try {
        await loadProjectTeam()
      } catch {
        if (!isMounted) return
      }
    }

    run()
    return () => {
      isMounted = false
    }
  }, [activeProjectId, loadProjectTeam])

  const openCreateModal = () => {
    setEditingMember(null)
    setIsModalOpen(true)
  }

  const openEditModal = (member) => {
    setEditingMember(member)
    setIsModalOpen(true)
  }

  const handleSave = async (formValues) => {
    setIsSaving(true)
    try {
      const payload = {
        usuario_id: formValues.usuario_id ?? formValues.userId ?? editingMember?.usuario_id,
        perfil_profesional_id:
          formValues.perfil_profesional_id
          ?? formValues.profileId
          ?? editingMember?.perfil_profesional_id
          ?? null,
      }

      if (!payload.usuario_id) {
        await Swal.fire({
          icon: 'warning',
          title: 'Selecciona un integrante',
          text: 'Indica el usuario a asignar al proyecto.',
          confirmButtonText: 'Entendido',
        })
        return
      }

      await httpClient.post(
        `/pm/proyectos/${encodeURIComponent(activeProjectId)}/miembros`,
        payload,
      )
      await loadProjectTeam()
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

  const managerName =
    activeProject?.manager
    ?? projectDetail?.project_manager?.nombre
    ?? projectDetail?.projectManager?.nombre
    ?? '—'

  const budgetAmount =
    activeProject?.budget
    ?? projectDetail?.presupuesto_vigente?.monto_total
    ?? 0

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
          <p>Responsable: {managerName}</p>
        </div>
        <div className="pm-project-overview-stats">
          <span><strong>{formatCurrency(budgetAmount, 'MXN')}</strong><small>Presupuesto asignado</small></span>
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

      <CrearEditarElementoModal
        initialValue={editingMember}
        isSaving={isSaving}
        mode="member"
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSave}
        open={isModalOpen}
      />
    </section>
  )
}

export { PmProjectsTeams }