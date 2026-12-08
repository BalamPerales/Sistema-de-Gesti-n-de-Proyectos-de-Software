import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { useCurrency } from '../../hooks/useCurrency.js'
import { getRoleHomePath, roleLabels, roles } from '../../constants/roles.js'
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

const DashboardLayout = () => {
  const { user, logout } = useAuth()
  const { currency, currencies, currencyNames, setCurrency } = useCurrency()
  const navigate = useNavigate()
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [activeProject, setActiveProject] = useState('Plataforma SGP')
  const role = user?.role
  const navigation = navigationByRole[role] ?? []
  const hasProjectContext = [roles.projectManager, roles.collaborator, roles.client].includes(role)

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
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
                    onChange={(event) => setActiveProject(event.target.value)}
                    value={activeProject}
                  >
                    <option>Plataforma SGP</option>
                    <option>Portal de clientes</option>
                    <option>App de seguimiento</option>
                  </select>
                </label>
                <span className="project-status"><i /> En Curso</span>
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
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export { DashboardLayout }
