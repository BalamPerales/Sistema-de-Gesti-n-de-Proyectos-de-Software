import { useCallback, useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { httpClient } from '../../api/httpClient.jsx'
import { useAuth } from '../../hooks/useAuth.jsx'
import { useCurrency } from '../../hooks/useCurrency.jsx'
import { getRoleHomePath, roleLabels, roles } from '../../constants/roles.jsx'
import { toApiCollection } from '../../utils/apiResponse.jsx'
import { Icon } from '../shared/Icon.jsx'
import '../../styles/global.css'
import '../../styles/layout.css'

const navigationByRole = {
  [roles.admin]: [
    { label: 'Menú Principal', path: '/admin', icon: 'grid' },
    { label: 'Usuarios y Roles', path: '/admin/users', icon: 'users' },
    { label: 'Proyectos', path: '/admin/projects', icon: 'folder' },
    { label: 'Solicitudes de Cancelación', path: '/admin/cancellations', icon: 'clipboard' },
    { label: 'Bitácora de Auditoría', path: '/admin/audit', icon: 'file' },
  ],
  [roles.projectManager]: [
    { label: 'Menú Principal', path: '/pm', icon: 'grid' },
    { label: 'Proyectos y Equipos', path: '/project-manager/teams', icon: 'users' },
    { label: 'Actividades y Entregables', path: '/project-manager/deliverables', icon: 'clipboard' },
    { label: 'Horas y Avances', path: '/project-manager/hours', icon: 'clock' },
    { label: 'Economía y Simulador', path: '/project-manager/economy', icon: 'chart' },
    { label: 'Modificaciones', path: '/project-manager/changes', icon: 'file' },
    { label: 'Ficha Técnica y Reportes', path: '/project-manager/reports', icon: 'receipt' },
  ],
  [roles.collaborator]: [
    { label: 'Menú Principal', path: '/colaborador', icon: 'grid' },
    { label: 'Mis Proyectos', path: '/collaborator/projects', icon: 'folder' },
    { label: 'Registro de Horas y Avances', path: '/collaborator/hours', icon: 'clock' },
  ],
  [roles.client]: [
    { label: 'Panel General', path: '/cliente', icon: 'grid' },
    { label: 'Validaciones/Aprobaciones', path: '/client/approvals', icon: 'check' },
    { label: 'Reportes y Facturación', path: '/client/billing', icon: 'receipt' },
  ],
}

const projectStatusLabels = {
  planeacion: 'Planeación',
  en_ejecucion: 'En ejecución',
  pausado: 'En pausa',
  en_cierre: 'En cierre',
  cancelacion_solicitada: 'Cancelación solicitada',
  cerrado: 'Cerrado',
  cancelado: 'Cancelado',
}

const formatProjectStatus = (rawStatus) => {
  const key = String(rawStatus ?? '').toLowerCase()
  return projectStatusLabels[key] ?? rawStatus ?? 'En ejecución'
}

const normalizeProject = (project) => ({
  ...project,
  id: project.id,
  name: project.name ?? project.nombre ?? `Proyecto #${project.id}`,
  status: project.estado ?? project.status ?? 'en_ejecucion',
  statusLabel: formatProjectStatus(project.estado ?? project.status),
})

const DashboardLayout = () => {
  const { user, logout } = useAuth()
  const { currency, currencies, currencyNames, setCurrency } = useCurrency()
  const navigate = useNavigate()
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [accessibleProjects, setAccessibleProjects] = useState([])
  const [activeProjectId, setActiveProjectId] = useState(() => (
    window.sessionStorage.getItem('sgp-active-project-id') ?? ''
  ))
  const [projectLoadError, setProjectLoadError] = useState('')
  const role = user?.role
  const navigation = navigationByRole[role] ?? []
  const isProjectBackedRole = [roles.projectManager, roles.collaborator, roles.client].includes(role)
  const hasProjectContext = isProjectBackedRole
  const selectedProject = accessibleProjects.find((project) => String(project.id) === String(activeProjectId))

  const getAccessibleProjects = useCallback(async () => {
    if (role === roles.projectManager) {
      return toApiCollection(await httpClient.get('/pm/proyectos')).map(normalizeProject)
    }
    if (role === roles.collaborator) {
      return toApiCollection(await httpClient.get('/colaborador/proyectos')).map(normalizeProject)
    }
    if (role === roles.client) {
      return toApiCollection(await httpClient.get('/cliente/proyectos')).map(normalizeProject)
    }
    return []
  }, [role])

  const syncProjectList = useCallback((projectList) => {
    setProjectLoadError('')
    setAccessibleProjects(projectList)
    const storedId = window.sessionStorage.getItem('sgp-active-project-id')
    const selectedId = projectList.some((project) => String(project.id) === String(storedId))
      ? storedId
      : projectList[0]?.id ?? ''
    setActiveProjectId(String(selectedId))
    if (selectedId) window.sessionStorage.setItem('sgp-active-project-id', String(selectedId))
    else window.sessionStorage.removeItem('sgp-active-project-id')
  }, [])

  const refreshProjects = useCallback(async () => {
    if (!isProjectBackedRole) return
    try {
      const projectList = await getAccessibleProjects()
      syncProjectList(projectList)
    } catch (requestError) {
      setProjectLoadError(requestError.message || 'No se pudieron cargar los proyectos.')
      throw requestError
    }
  }, [getAccessibleProjects, isProjectBackedRole, syncProjectList])

  useEffect(() => {
    if (!isProjectBackedRole) return undefined
    let isMounted = true

    const loadProjects = async () => {
      try {
        const projectList = await getAccessibleProjects()
        if (isMounted) syncProjectList(projectList)
      } catch (requestError) {
        if (isMounted) setProjectLoadError(requestError.message || 'No se pudieron cargar los proyectos.')
      }
    }

    loadProjects()

    return () => {
      isMounted = false
    }
  }, [getAccessibleProjects, isProjectBackedRole, syncProjectList])

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  const selectActiveProject = (projectId) => {
    if (!isProjectBackedRole) return
    const nextId = String(projectId)
    setActiveProjectId(nextId)
    if (nextId) window.sessionStorage.setItem('sgp-active-project-id', nextId)
    else window.sessionStorage.removeItem('sgp-active-project-id')
  }

  const handleProjectChange = (event) => {
    selectActiveProject(event.target.value)
  }

  return (
    <div className="dashboard-shell">
      {isSidebarOpen && (
        <button
          aria-label="Cerrar menú"
          className="sidebar-backdrop"
          onClick={() => setIsSidebarOpen(false)}
          type="button"
        />
      )}

      <aside className={`sidebar${isSidebarOpen ? ' sidebar--open' : ''}`}>
        <NavLink
          aria-label="Sistema de Gestión de Proyectos"
          className="brand"
          to={getRoleHomePath(role)}
        >
          <span className="brand-mark">S<span>G</span></span>
          <span className="brand-copy">
            <strong>SGP<span>.</span></strong>
            <small>PROJECT CONTROL</small>
          </span>
        </NavLink>

        <div className="sidebar-section-label">ESPACIO DE TRABAJO</div>
        <nav aria-label={`Menú ${roleLabels[role] ?? ''}`} className="sidebar-nav">
          {navigation.map((item) => (
            <NavLink
              className={({ isActive }) => `sidebar-link${isActive ? ' sidebar-link--active' : ''}`}
              end
              key={item.path}
              onClick={() => setIsSidebarOpen(false)}
              to={item.path}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
              <span className="sidebar-link-indicator" />
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-profile">
            <span className="avatar avatar--sidebar">{user?.name?.slice(0, 1) ?? 'U'}</span>
            <span className="profile-copy">
              <strong>{user?.name ?? 'Usuario'}</strong>
              <small>{roleLabels[role] ?? 'Cuenta'}</small>
            </span>
          </div>
          <button className="sidebar-link sidebar-logout" onClick={handleLogout} type="button">
            <Icon name="logout" size={19} />
            <span>Cerrar Sesión</span>
          </button>
          <div className="sidebar-version">SGP <span>•</span> Panel de gestión</div>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="topbar">
          <button
            aria-expanded={isSidebarOpen}
            aria-label={isSidebarOpen ? 'Cerrar menú' : 'Abrir menú'}
            className="mobile-menu-button"
            onClick={() => setIsSidebarOpen((open) => !open)}
            type="button"
          >
            <Icon name={isSidebarOpen ? 'close' : 'menu'} />
          </button>

          <div className="topbar-context-row">
            <div className="breadcrumb">
              <span>Workspace</span>
              <span className="breadcrumb-divider">/</span>
              <strong>{roleLabels[role] ?? 'Panel'}</strong>
            </div>
            {hasProjectContext && (
              <div className="project-context">
                <label className="project-header-control">
                  <span>PROYECTO ACTIVO</span>
                  <select
                    aria-label="Seleccionar proyecto activo"
                    disabled={!accessibleProjects.length}
                    onChange={handleProjectChange}
                    value={activeProjectId}
                  >
                    {accessibleProjects.length
                      ? accessibleProjects.map((project) => (
                        <option key={project.id} value={project.id}>{project.name}</option>
                      ))
                      : <option value="">Sin proyectos asignados</option>}
                  </select>
                </label>
                {projectLoadError
                  ? <span className="project-load-error" role="alert">{projectLoadError}</span>
                  : <span className="project-status"><i /> {selectedProject?.statusLabel ?? formatProjectStatus(selectedProject?.status)}</span>}
              </div>
            )}
          </div>

          <div className="topbar-actions">
            <label className="currency-select">
              <span className="currency-symbol">{currency}</span>
              <select
                aria-label="Moneda de visualización"
                onChange={(event) => setCurrency(event.target.value)}
                value={currency}
              >
                {currencies.map((option) => (
                  <option key={option} title={currencyNames[option]} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <span className="topbar-divider" />
            <div className="topbar-user">
              <span className="avatar">{user?.name?.slice(0, 1) ?? 'U'}</span>
              <span className="topbar-user-name">{user?.name ?? 'Usuario'}</span>
            </div>
          </div>
        </header>

        <main className="workspace-content">
          <Outlet
            context={isProjectBackedRole
              ? {
                activeProjectId,
                activeProject: selectedProject,
                refreshProjects,
                selectActiveProject,
              }
              : undefined}
            key={isProjectBackedRole ? `${role}-${activeProjectId}` : 'current-layout'}
          />
        </main>
      </div>
    </div>
  )
}

export { DashboardLayout }