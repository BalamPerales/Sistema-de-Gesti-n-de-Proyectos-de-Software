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

const getDefaultExpirationDate = () => {
  const date = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
  return date.toISOString().slice(0, 10)
}

const emptyProjectForm = {
  codigo: '',
  nombre: '',
  nombre_cliente: '',
  organizacion_cliente: '',
  descripcion: '',
  objetivo: '',
  alcance: '',
  prioridad: 'media',
  fecha_inicio_programada: '',
  fecha_fin_programada: '',
}

const getOverridesStorageKey = (projectId) => `sgp-team-overrides-${projectId}`

const readMemberOverrides = (projectId) => {
  if (!projectId) return {}
  try {
    return JSON.parse(window.sessionStorage.getItem(getOverridesStorageKey(projectId)) || '{}')
  } catch {
    return {}
  }
}

const saveMemberOverride = (projectId, usuarioId, perfilId, values) => {
  if (!projectId || !usuarioId) return
  try {
    const current = readMemberOverrides(projectId)
    const key = `${usuarioId}-${perfilId ?? 0}`
    current[key] = {
      estimatedHours: Number(values.estimatedHours) || 0,
      commercialRateMxn: Number(values.commercialRateMxn) || 0,
      internalRateMxn: Number(values.internalRateMxn) || 0,
    }
    window.sessionStorage.setItem(getOverridesStorageKey(projectId), JSON.stringify(current))
  } catch {
    // ignorar errores de almacenamiento
  }
}

const buildProfileLookup = (catalogProfiles = []) => {
  const map = new Map()
  catalogProfiles.forEach((profile) => {
    const tarifas = Array.isArray(profile.tarifas_referencia)
      ? profile.tarifas_referencia
      : Array.isArray(profile.tarifasReferencia) ? profile.tarifasReferencia : []
    const tarifaActiva = tarifas.find((t) => t.activa || t.vigente) ?? tarifas[0] ?? {}

    map.set(Number(profile.id), {
      name: profile.nombre ?? profile.codigo ?? 'Perfil asignado',
      commercialRateMxn: Number(
        tarifaActiva.tarifa_comercial_hora
        ?? tarifaActiva.tarifa_hora
        ?? profile.tarifa_comercial_hora
        ?? profile.tarifa_hora
        ?? 0,
      ) || 0,
      internalRateMxn: Number(
        tarifaActiva.costo_interno_hora
        ?? tarifaActiva.costo_hora
        ?? profile.costo_interno_hora
        ?? profile.costo_hora
        ?? 0,
      ) || 0,
    })
  })
  return map
}

const buildHoursByProfile = (presupuestos = []) => {
  const map = new Map()
  const vigente = presupuestos.find((p) => p.es_vigente) ?? presupuestos[0]
  if (!vigente) return { hoursMap: map, budgetTotal: 0 }

  const partidas = Array.isArray(vigente.partidas_mano_obra)
    ? vigente.partidas_mano_obra
    : Array.isArray(vigente.partidasManoObra) ? vigente.partidasManoObra : []

  partidas.forEach((partida) => {
    const profileId = Number(partida.perfil_profesional_id)
    const prev = map.get(profileId) ?? { hours: 0, rate: 0 }
    map.set(profileId, {
      hours: prev.hours + (Number(partida.horas_estimadas ?? 0) || 0),
      rate: Number(partida.tarifa_hora_aplicada ?? prev.rate) || prev.rate,
    })
  })

  const budgetTotal = Number(
    vigente.precio_total_propuesta ?? vigente.subtotal_antes_impuestos ?? vigente.monto_total ?? 0,
  ) || 0

  return { hoursMap: map, budgetTotal }
}

const roundHours = (value) => Math.round((Number(value) || 0) * 100) / 100

const normalizeMember = (member, profileLookup, hoursMap, profileMemberCounts, overrides) => {
  const usuarioId = Number(member.usuario_id ?? member.usuario?.id ?? 0)
  const profileId = Number(member.perfil_profesional_id ?? member.perfilProfesional?.id ?? 0)
  const catalogInfo = profileLookup.get(profileId)
  const budgetInfo = hoursMap.get(profileId)
  const sameProfileCount = Math.max(1, profileMemberCounts.get(profileId) ?? 1)
  const override = overrides[`${usuarioId}-${profileId}`]

  const userName = member.name ?? member.usuario?.nombre ?? member.usuario?.name ?? 'Integrante'
  const profileName = member.profile
    ?? member.perfil_profesional?.nombre
    ?? member.perfilProfesional?.nombre
    ?? catalogInfo?.name
    ?? 'Perfil asignado'

  const distributedHours = budgetInfo ? roundHours(budgetInfo.hours / sameProfileCount) : 0

  return {
    ...member,
    id: member.id,
    usuario_id: usuarioId || null,
    perfil_profesional_id: profileId || null,
    name: userName,
    profile: profileName,
    estimatedHours: override?.estimatedHours
      ?? (Number(member.estimatedHours ?? member.horas_estimadas ?? member.horas_asignadas ?? distributedHours) || 0),
    commercialRateMxn: override?.commercialRateMxn
      ?? (Number(
        member.commercialRateMxn
        ?? member.tarifa_comercial_mxn
        ?? member.tarifa_hora
        ?? budgetInfo?.rate
        ?? catalogInfo?.commercialRateMxn
        ?? 0,
      ) || 0),
    internalRateMxn: override?.internalRateMxn
      ?? (Number(
        member.internalRateMxn
        ?? member.costo_interno_mxn
        ?? member.costo_hora
        ?? catalogInfo?.internalRateMxn
        ?? 0,
      ) || 0),
  }
}

const PmProjectsTeams = () => {
  const { activeProjectId, activeProject, selectActiveProject, refreshProjects } = useOutletContext()
  const isProjectClosed = ['cerrado', 'cancelado'].includes(
    String(activeProject?.status ?? activeProject?.estado ?? '').toLowerCase(),
  )
  const { formatCurrency } = useCurrency()
  const [members, setMembers] = useState([])
  const [catalogUsers, setCatalogUsers] = useState([])
  const [catalogClients, setCatalogClients] = useState([])
  const [clientInvitations, setClientInvitations] = useState([])
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false)
  const [isInvitingClient, setIsInvitingClient] = useState(false)
  const [revokingInvitationId, setRevokingInvitationId] = useState(null)
  const [inviteMinDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [inviteForm, setInviteForm] = useState({
    selectedClientId: '',
    nombre_cliente: '',
    email: '',
    vigente_hasta: getDefaultExpirationDate(),
  })
  const [catalogProfiles, setCatalogProfiles] = useState([])
  const [projectDetail, setProjectDetail] = useState(null)
  const [resolvedBudget, setResolvedBudget] = useState(0)
  const [isLoading, setIsLoading] = useState(Boolean(activeProjectId))
  const [isSaving, setIsSaving] = useState(false)
  const [editingMember, setEditingMember] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false)
  const [isCreatingProject, setIsCreatingProject] = useState(false)
  const [projectForm, setProjectForm] = useState(emptyProjectForm)
  const [error, setError] = useState('')

  const loadProjectTeam = useCallback(async () => {
    if (!activeProjectId) return
    setIsLoading(true)
    setError('')
    try {
      const [projectRes, catalogsRes] = await Promise.allSettled([
        httpClient.get(`/pm/proyectos/${encodeURIComponent(activeProjectId)}`),
        httpClient.get('/pm/catalogos'),
      ])

      if (projectRes.status === 'rejected') {
        throw projectRes.reason
      }

      const payload = unwrapApiResponse(projectRes.value)
      const proyecto = payload?.proyecto ?? payload ?? {}
      const rawMembers = (Array.isArray(proyecto.miembros) ? proyecto.miembros : [])
        .filter((m) => m.activo !== false && m.activo !== 0)

      let profiles = []
      let users = []
      let clients = []
      if (catalogsRes.status === 'fulfilled') {
        const catData = unwrapApiResponse(catalogsRes.value)
        profiles = Array.isArray(catData?.perfiles_profesionales)
          ? catData.perfiles_profesionales
          : Array.isArray(catData?.perfiles) ? catData.perfiles : []
        users = Array.isArray(catData?.colaboradores) ? catData.colaboradores : []
        clients = Array.isArray(catData?.clientes) ? catData.clientes : []
      }

      setCatalogProfiles(profiles)
      setCatalogUsers(users)
      setCatalogClients(clients)

      const profileLookup = buildProfileLookup(profiles)
      const presupuestos = Array.isArray(proyecto.presupuestos) ? proyecto.presupuestos : []
      const { hoursMap, budgetTotal } = buildHoursByProfile(presupuestos)
      const overrides = readMemberOverrides(activeProjectId)

      const profileMemberCounts = new Map()
      rawMembers.forEach((m) => {
        const pid = Number(m.perfil_profesional_id ?? m.perfilProfesional?.id ?? 0)
        profileMemberCounts.set(pid, (profileMemberCounts.get(pid) ?? 0) + 1)
      })

      const rawInvitations = Array.isArray(proyecto.invitaciones_cliente)
        ? proyecto.invitaciones_cliente
        : Array.isArray(proyecto.invitacionesCliente) ? proyecto.invitacionesCliente : []
      setClientInvitations(rawInvitations)
      setProjectDetail(proyecto)
      setResolvedBudget(budgetTotal)
      setMembers(rawMembers.map((m) => normalizeMember(m, profileLookup, hoursMap, profileMemberCounts, overrides)))
    } catch (requestError) {
      setError(requestError.message || 'No se pudo cargar el equipo del proyecto.')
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

  const openInviteModal = () => {
    setInviteForm({
      selectedClientId: '',
      nombre_cliente: projectDetail?.nombre_cliente ?? '',
      email: '',
      vigente_hasta: getDefaultExpirationDate(),
    })
    setIsInviteModalOpen(true)
  }

  const handleSelectExistingClient = (event) => {
    const clientId = event.target.value
    const found = catalogClients.find((c) => String(c.id) === String(clientId))
    setInviteForm((prev) => ({
      ...prev,
      selectedClientId: clientId,
      nombre_cliente: found ? found.nombre : prev.nombre_cliente,
      email: found ? found.email : '',
    }))
  }

  const handleInviteClient = async (event) => {
    event.preventDefault()
    if (!activeProjectId) return
    if (!inviteForm.nombre_cliente.trim() || !inviteForm.email.trim() || !inviteForm.vigente_hasta) {
      await Swal.fire({
        icon: 'warning',
        title: 'Datos incompletos',
        text: 'Completa el nombre, correo electrónico y fecha de vigencia.',
        confirmButtonText: 'Entendido',
      })
      return
    }

    setIsInvitingClient(true)
    try {
      const response = unwrapApiResponse(await httpClient.post(
        `/pm/proyectos/${encodeURIComponent(activeProjectId)}/invitaciones-cliente`,
        {
          nombre_cliente: inviteForm.nombre_cliente.trim(),
          email: inviteForm.email.trim(),
          vigente_hasta: inviteForm.vigente_hasta,
        },
      ))
      await loadProjectTeam()
      setIsInviteModalOpen(false)
      await Swal.fire({
        icon: 'success',
        title: 'Acceso asignado',
        text: response?.message || 'El cliente ya tiene acceso temporal al proyecto.',
        timer: 1800,
        showConfirmButton: false,
      })
    } catch (requestError) {
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo invitar al cliente',
        text: requestError.message || 'Verifica el correo o la fecha de vigencia.',
        confirmButtonText: 'Aceptar',
      })
    } finally {
      setIsInvitingClient(false)
    }
  }

  const handleRevokeInvitation = async (invitation) => {
    const confirm = await Swal.fire({
      icon: 'warning',
      title: 'Revocar acceso del cliente',
      text: `¿Deseas revocar el acceso de ${invitation.email} a este proyecto?`,
      showCancelButton: true,
      confirmButtonText: 'Sí, revocar',
      cancelButtonText: 'Cancelar',
    })
    if (!confirm.isConfirmed) return

    setRevokingInvitationId(invitation.id)
    try {
      await httpClient.patch(`/pm/invitaciones-cliente/${encodeURIComponent(invitation.id)}/revocar`)
      await loadProjectTeam()
      await Swal.fire({
        icon: 'success',
        title: 'Acceso revocado',
        timer: 1500,
        showConfirmButton: false,
      })
    } catch (requestError) {
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo revocar',
        text: requestError.message || 'Intenta de nuevo más tarde.',
        confirmButtonText: 'Aceptar',
      })
    } finally {
      setRevokingInvitationId(null)
    }
  }

  const openProjectModal = () => {
    setProjectForm(emptyProjectForm)
    setIsProjectModalOpen(true)
  }

  const handleProjectFieldChange = (event) => {
    const { name, value } = event.target
    setProjectForm((current) => ({ ...current, [name]: value }))
  }

  const handleCreateProject = async (event) => {
    event.preventDefault()
    if (
      !projectForm.codigo.trim()
      || !projectForm.nombre.trim()
      || !projectForm.nombre_cliente.trim()
      || !projectForm.descripcion.trim()
      || !projectForm.objetivo.trim()
      || !projectForm.alcance.trim()
      || !projectForm.fecha_inicio_programada
      || !projectForm.fecha_fin_programada
    ) {
      await Swal.fire({
        icon: 'warning',
        title: 'Campos obligatorios',
        text: 'Completa código, nombre, cliente, objetivo, descripción, alcance y fechas programadas.',
        confirmButtonText: 'Entendido',
      })
      return
    }

    setIsCreatingProject(true)
    setError('')
    try {
      const payload = {
        codigo: projectForm.codigo.trim(),
        nombre: projectForm.nombre.trim(),
        nombre_cliente: projectForm.nombre_cliente.trim(),
        organizacion_cliente: projectForm.organizacion_cliente.trim() || null,
        descripcion: projectForm.descripcion.trim(),
        objetivo: projectForm.objetivo.trim(),
        alcance: projectForm.alcance.trim(),
        prioridad: projectForm.prioridad || 'media',
        fecha_inicio_programada: projectForm.fecha_inicio_programada || null,
        fecha_fin_programada: projectForm.fecha_fin_programada || null,
      }

      const response = unwrapApiResponse(await httpClient.post('/pm/proyectos', payload))
      const createdProject = response?.proyecto ?? response

      if (typeof refreshProjects === 'function') {
        await refreshProjects()
      }
      if (createdProject?.id && typeof selectActiveProject === 'function') {
        selectActiveProject(createdProject.id)
      }

      setIsProjectModalOpen(false)
      setProjectForm(emptyProjectForm)
      await Swal.fire({
        icon: 'success',
        title: 'Proyecto creado',
        text: response?.message || 'El proyecto se creó en estado de planeación.',
        timer: 1600,
        showConfirmButton: false,
      })
    } catch (requestError) {
      const message = requestError.message || 'No se pudo crear el proyecto.'
      setError(message)
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo crear el proyecto',
        text: message,
        confirmButtonText: 'Aceptar',
      })
    } finally {
      setIsCreatingProject(false)
    }
  }

  const handleSave = async (formValues) => {
    setIsSaving(true)
    setError('')
    try {
      const nextUsuarioId = Number(formValues.usuario_id ?? formValues.userId ?? editingMember?.usuario_id)
      const rawProfileId = formValues.perfil_profesional_id
        ?? formValues.profileId
        ?? editingMember?.perfil_profesional_id
        ?? null
      const nextProfileId = rawProfileId ? Number(rawProfileId) : null

      if (!nextUsuarioId) {
        await Swal.fire({
          icon: 'warning',
          title: 'Selecciona un integrante',
          text: 'Indica el usuario a asignar al proyecto.',
          confirmButtonText: 'Entendido',
        })
        return
      }

      const changedUserOrProfile = editingMember && (
        Number(editingMember.usuario_id) !== nextUsuarioId
        || Number(editingMember.perfil_profesional_id ?? 0) !== Number(nextProfileId ?? 0)
      )

      if (changedUserOrProfile && editingMember.id) {
        await httpClient.delete(
          `/pm/proyectos/${encodeURIComponent(activeProjectId)}/miembros/${encodeURIComponent(editingMember.id)}`,
        )
      }

      await httpClient.post(
        `/pm/proyectos/${encodeURIComponent(activeProjectId)}/miembros`,
        {
          usuario_id: nextUsuarioId,
          perfil_profesional_id: nextProfileId,
        },
      )

      saveMemberOverride(activeProjectId, nextUsuarioId, nextProfileId, formValues)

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
    ?? resolvedBudget
    ?? projectDetail?.presupuesto_vigente?.precio_total_propuesta
    ?? 0

  return (
    <section className="pm-page">
      <header className="pm-page-header">
        <div>
          <span className="pm-eyebrow">OPERACIÓN DEL PROYECTO</span>
          <h1>Proyectos y Equipos</h1>
          <p>Crea proyectos, administra perfiles técnicos y tarifas del equipo asignado.</p>
        </div>
        <div className="pm-row-actions">
          <button className="pm-secondary-button" onClick={openProjectModal} type="button">
            <i aria-hidden="true" className="fa-solid fa-folder-plus" />
            Nuevo proyecto
          </button>
          <button className="pm-primary-button" disabled={!activeProjectId || isProjectClosed} onClick={openCreateModal} type="button">
            <i aria-hidden="true" className="fa-solid fa-user-plus" />
            Asignar integrante
          </button>
        </div>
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
          <h2>{activeProject?.name ?? projectDetail?.nombre ?? 'Selecciona un proyecto'}</h2>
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
          <span>{members.length} integrantes asignados a {activeProject?.name ?? projectDetail?.nombre ?? '—'}</span>
          {isLoading && <span className="admin-loading-label">Cargando equipo…</span>}
        </div>
      </section>

      <section aria-busy={isLoading} className="pm-panel">
        <div className="pm-panel-heading">
          <div>
            <span className="pm-eyebrow">PORTAL DEL CLIENTE</span>
            <h2>Accesos e Invitaciones de Cliente</h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span className="pm-count-chip">
              <i className="fa-solid fa-user-check" /> {clientInvitations.filter((i) => i.estado === 'activo').length} activos
            </span>
            {!isProjectClosed && (
              <button className="pm-primary-button pm-small-button" onClick={openInviteModal} type="button">
                <i className="fa-solid fa-paper-plane" /> Invitar cliente
              </button>
            )}
          </div>
        </div>

        <div className="admin-table-wrap">
          <table aria-label="Invitaciones de cliente" className="admin-table">
            <thead>
              <tr>
                <th scope="col">Correo del cliente</th>
                <th scope="col">Vigente desde</th>
                <th scope="col">Vigente hasta</th>
                <th scope="col">Estado</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {clientInvitations.map((inv) => {
                const isActive = inv.estado === 'activo'
                return (
                  <tr key={inv.id}>
                    <td><strong>{inv.email}</strong></td>
                    <td>{inv.vigente_desde ? String(inv.vigente_desde).slice(0, 10) : '—'}</td>
                    <td>{inv.vigente_hasta ? String(inv.vigente_hasta).slice(0, 10) : '—'}</td>
                    <td>
                      <span className={`client-status client-status--${isActive ? 'approved' : 'rejected'}`}>
                        {inv.estado}
                      </span>
                    </td>
                    <td>
                      {isActive && !isProjectClosed ? (
                        <button
                          className="pm-danger-button pm-small-button"
                          disabled={revokingInvitationId === inv.id}
                          onClick={() => handleRevokeInvitation(inv)}
                          type="button"
                        >
                          {revokingInvitationId === inv.id ? 'Revocando…' : 'Revocar acceso'}
                        </button>
                      ) : (
                        <span className="pm-muted-cell">Sin acciones</span>
                      )}
                    </td>
                  </tr>
                )
              })}
              {!clientInvitations.length && (
                <tr>
                  <td className="admin-table-empty" colSpan={5}>
                    Aún no hay clientes invitados a este proyecto. Haz clic en «Invitar cliente» para asignar acceso.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {isInviteModalOpen && (
        <div className="pm-modal-backdrop" role="dialog" aria-modal="true" aria-label="Invitar cliente al proyecto">
          <div className="pm-panel pm-modal-card">
            <div className="pm-panel-heading">
              <div>
                <span className="pm-eyebrow">ACCESO TEMPORAL</span>
                <h2>Invitar cliente al proyecto</h2>
              </div>
              <button className="pm-icon-button" onClick={() => setIsInviteModalOpen(false)} type="button" aria-label="Cerrar">
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            <form onSubmit={handleInviteClient}>
              <div className="pm-form-grid">
                <label className="pm-form-field" style={{ gridColumn: '1 / -1' }}>
                  <span>Seleccionar cliente registrado (opcional)</span>
                  <select onChange={handleSelectExistingClient} value={inviteForm.selectedClientId}>
                    <option value="">— Escribir datos manualmente o elegir usuario —</option>
                    {catalogClients.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.nombre} ({client.email})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="pm-form-field">
                  <span>Nombre del cliente *</span>
                  <input
                    maxLength="150"
                    onChange={(e) => setInviteForm((p) => ({ ...p, nombre_cliente: e.target.value }))}
                    placeholder="Ej. Empresa Cliente S.A."
                    required
                    type="text"
                    value={inviteForm.nombre_cliente}
                  />
                </label>
                <label className="pm-form-field">
                  <span>Correo electrónico *</span>
                  <input
                    maxLength="150"
                    onChange={(e) => setInviteForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="cliente@empresa.com"
                    required
                    type="email"
                    value={inviteForm.email}
                  />
                </label>
                <label className="pm-form-field" style={{ gridColumn: '1 / -1' }}>
                  <span>Acceso vigente hasta *</span>
                  <input
                    min={inviteMinDate}
                    onChange={(e) => setInviteForm((p) => ({ ...p, vigente_hasta: e.target.value }))}
                    required
                    type="date"
                    value={inviteForm.vigente_hasta}
                  />
                </label>
              </div>
              <div className="pm-form-actions">
                <button className="pm-secondary-button" onClick={() => setIsInviteModalOpen(false)} type="button">
                  Cancelar
                </button>
                <button className="pm-primary-button" disabled={isInvitingClient} type="submit">
                  {isInvitingClient ? 'Asignando acceso…' : 'Generar invitación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isProjectModalOpen && (
        <div className="pm-modal-backdrop" role="dialog" aria-modal="true" aria-label="Nuevo proyecto">
          <div className="pm-panel pm-modal-card">
            <div className="pm-panel-heading">
              <div>
                <span className="pm-eyebrow">ALTA DE PROYECTO</span>
                <h2>Nuevo proyecto</h2>
              </div>
              <button className="pm-icon-button" onClick={() => setIsProjectModalOpen(false)} type="button" aria-label="Cerrar">
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            <form onSubmit={handleCreateProject}>
              <div className="pm-form-grid">
                <label className="pm-form-field">
                  <span>Código *</span>
                  <input maxLength="50" name="codigo" onChange={handleProjectFieldChange} placeholder="Ej. PRY-2026-01" required type="text" value={projectForm.codigo} />
                </label>
                <label className="pm-form-field">
                  <span>Nombre del proyecto *</span>
                  <input maxLength="200" name="nombre" onChange={handleProjectFieldChange} placeholder="Ej. Portal de Clientes" required type="text" value={projectForm.nombre} />
                </label>
                <label className="pm-form-field">
                  <span>Cliente *</span>
                  <input maxLength="150" name="nombre_cliente" onChange={handleProjectFieldChange} placeholder="Nombre del cliente" required type="text" value={projectForm.nombre_cliente} />
                </label>
                <label className="pm-form-field">
                  <span>Organización del cliente</span>
                  <input maxLength="150" name="organizacion_cliente" onChange={handleProjectFieldChange} placeholder="Opcional" type="text" value={projectForm.organizacion_cliente} />
                </label>
                <label className="pm-form-field">
                  <span>Prioridad</span>
                  <select name="prioridad" onChange={handleProjectFieldChange} value={projectForm.prioridad}>
                    <option value="baja">Baja</option>
                    <option value="media">Media</option>
                    <option value="alta">Alta</option>
                    <option value="critica">Crítica</option>
                  </select>
                </label>
                <label className="pm-form-field">
                  <span>Fecha inicio programada *</span>
                  <input name="fecha_inicio_programada" onChange={handleProjectFieldChange} required type="date" value={projectForm.fecha_inicio_programada} />
                </label>
                <label className="pm-form-field">
                  <span>Fecha fin programada *</span>
                  <input min={projectForm.fecha_inicio_programada || undefined} name="fecha_fin_programada" onChange={handleProjectFieldChange} required type="date" value={projectForm.fecha_fin_programada} />
                </label>
                <label className="pm-form-field">
                  <span>Objetivo *</span>
                  <input name="objetivo" onChange={handleProjectFieldChange} placeholder="Objetivo principal del proyecto" required type="text" value={projectForm.objetivo} />
                </label>
                <label className="pm-form-field" style={{ gridColumn: '1 / -1' }}>
                  <span>Descripción *</span>
                  <textarea name="descripcion" onChange={handleProjectFieldChange} placeholder="Resumen general del proyecto…" required rows="2" value={projectForm.descripcion} />
                </label>
                <label className="pm-form-field" style={{ gridColumn: '1 / -1' }}>
                  <span>Alcance *</span>
                  <textarea name="alcance" onChange={handleProjectFieldChange} placeholder="Entregables, módulos y límites incluidos en el proyecto…" required rows="3" value={projectForm.alcance} />
                </label>
              </div>
              <div className="pm-form-actions">
                <button className="pm-secondary-button" onClick={() => setIsProjectModalOpen(false)} type="button">
                  Cancelar
                </button>
                <button className="pm-primary-button" disabled={isCreatingProject} type="submit">
                  {isCreatingProject ? 'Guardando…' : 'Crear proyecto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <CrearEditarElementoModal
        catalogProfiles={catalogProfiles}
        catalogUsers={catalogUsers}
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