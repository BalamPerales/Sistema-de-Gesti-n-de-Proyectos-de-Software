import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.jsx'
import { getRoleHomePath, roles } from '../constants/roles.jsx'
import { DashboardLayout } from '../components/layout/DashboardLayout.jsx'
import { Login } from '../pages/auth/Login.jsx'
import { ModulePlaceholder } from '../pages/shared/ModulePlaceholder.jsx'
import { ProtectedRoute } from './ProtectedRoute.jsx'

const ForgotPassword = lazy(() => import('../pages/auth/ForgotPassword.jsx')
  .then((module) => ({ default: module.ForgotPassword })))
const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard.jsx')
  .then((module) => ({ default: module.AdminDashboard })))
const UsersRoles = lazy(() => import('../pages/admin/UsersRoles.jsx')
  .then((module) => ({ default: module.UsersRoles })))
const Projects = lazy(() => import('../pages/admin/Projects.jsx')
  .then((module) => ({ default: module.Projects })))
const CancellationRequests = lazy(() => import('../pages/admin/CancellationRequests.jsx')
  .then((module) => ({ default: module.CancellationRequests })))
const AuditLog = lazy(() => import('../pages/admin/AuditLog.jsx')
  .then((module) => ({ default: module.AuditLog })))
const PmDashboard = lazy(() => import('../pages/pm/PmDashboard.jsx')
  .then((module) => ({ default: module.PmDashboard })))
const PmProjectsTeams = lazy(() => import('../pages/pm/PmProjectsTeams.jsx')
  .then((module) => ({ default: module.PmProjectsTeams })))
const Deliverables = lazy(() => import('../pages/pm/Deliverables.jsx')
  .then((module) => ({ default: module.Deliverables })))
const HoursProgress = lazy(() => import('../pages/pm/HoursProgress.jsx')
  .then((module) => ({ default: module.HoursProgress })))
const EconomySimulator = lazy(() => import('../pages/pm/EconomySimulator.jsx')
  .then((module) => ({ default: module.EconomySimulator })))
const Modifications = lazy(() => import('../pages/pm/Modifications.jsx')
  .then((module) => ({ default: module.Modifications })))
const TechnicalSheetReports = lazy(() => import('../pages/pm/TechnicalSheetReports.jsx')
  .then((module) => ({ default: module.TechnicalSheetReports })))
const CollaboratorDashboard = lazy(() => import('../pages/collaborator/CollaboratorDashboard.jsx')
  .then((module) => ({ default: module.CollaboratorDashboard })))
const CollaboratorProjects = lazy(() => import('../pages/collaborator/CollaboratorProjects.jsx')
  .then((module) => ({ default: module.CollaboratorProjects })))
const HoursLog = lazy(() => import('../pages/collaborator/HoursLog.jsx')
  .then((module) => ({ default: module.HoursLog })))
const ClientDashboard = lazy(() => import('../pages/client/ClientDashboard.jsx')
  .then((module) => ({ default: module.ClientDashboard })))
const ClientValidations = lazy(() => import('../pages/client/ClientValidations.jsx')
  .then((module) => ({ default: module.ClientValidations })))
const ClientBilling = lazy(() => import('../pages/client/ClientBilling.jsx')
  .then((module) => ({ default: module.ClientBilling })))

const GuestOnly = () => {
  const { isAuthenticated, user } = useAuth()
  return isAuthenticated
    ? <Navigate replace to={getRoleHomePath(user?.role)} />
    : <Outlet />
}

const HomeRedirect = () => {
  const { isAuthenticated, user } = useAuth()
  return <Navigate replace to={isAuthenticated ? getRoleHomePath(user?.role) : '/login'} />
}

const moduleRoutes = [
  { path: '/admin/dashboard', title: 'Menú Principal', roles: [roles.admin] },
  { path: '/admin/users', title: 'Usuarios y Roles', roles: [roles.admin], element: <UsersRoles /> },
  { path: '/admin/projects', title: 'Proyectos', roles: [roles.admin], element: <Projects /> },
  {
    path: '/admin/cancellations',
    title: 'Solicitudes de Cancelación',
    roles: [roles.admin],
    element: <CancellationRequests />,
  },
  { path: '/admin/audit', title: 'Bitácora de Auditoría', roles: [roles.admin], element: <AuditLog /> },
  { path: '/project-manager/dashboard', title: 'Menú Principal', roles: [roles.projectManager], element: <PmDashboard /> },
  { path: '/project-manager/teams', title: 'Proyectos y Equipos', roles: [roles.projectManager], element: <PmProjectsTeams /> },
  { path: '/project-manager/deliverables', title: 'Actividades y Entregables', roles: [roles.projectManager], element: <Deliverables /> },
  { path: '/project-manager/hours', title: 'Horas y Avances', roles: [roles.projectManager], element: <HoursProgress /> },
  { path: '/project-manager/economy', title: 'Economía y Simulador', roles: [roles.projectManager], element: <EconomySimulator /> },
  { path: '/project-manager/changes', title: 'Modificaciones', roles: [roles.projectManager], element: <Modifications /> },
  {
    path: '/project-manager/reports',
    title: 'Ficha Técnica y Reportes',
    roles: [roles.projectManager],
    element: <TechnicalSheetReports />,
  },
  { path: '/collaborator/dashboard', title: 'Menú Principal', roles: [roles.collaborator], element: <CollaboratorDashboard /> },
  { path: '/collaborator/projects', title: 'Mis Proyectos', roles: [roles.collaborator], element: <CollaboratorProjects /> },
  { path: '/collaborator/hours', title: 'Registro de Horas y Avances', roles: [roles.collaborator], element: <HoursLog /> },
  { path: '/client/dashboard', title: 'Panel General', roles: [roles.client], element: <ClientDashboard /> },
  { path: '/client/approvals', title: 'Validaciones/Aprobaciones', roles: [roles.client], element: <ClientValidations /> },
  { path: '/client/billing', title: 'Reportes y Facturación', roles: [roles.client], element: <ClientBilling /> },
]

const roleRootPaths = {
  [roles.admin]: '/admin',
  [roles.projectManager]: '/pm',
  [roles.collaborator]: '/colaborador',
  [roles.client]: '/cliente',
}

const roleDashboardPaths = {
  [roles.admin]: '/admin/dashboard',
  [roles.projectManager]: '/project-manager/dashboard',
  [roles.collaborator]: '/collaborator/dashboard',
  [roles.client]: '/client/dashboard',
}

const roleDashboardTitles = {
  [roles.admin]: 'Menú Principal',
  [roles.projectManager]: 'Menú Principal',
  [roles.collaborator]: 'Menú Principal',
  [roles.client]: 'Panel General',
}

const AppRouter = () => (
  <BrowserRouter>
    <Suspense fallback={<div aria-live="polite" className="route-loading" role="status">Cargando módulo…</div>}>
      <Routes>
        <Route element={<GuestOnly />}>
          <Route element={<Login />} path="/login" />
          <Route element={<ForgotPassword />} path="/recuperar-contrasena" />
        </Route>

        {Object.values(roles).map((role) => (
          <Route element={<ProtectedRoute allowedRoles={[role]} />} key={role}>
            <Route element={<DashboardLayout />}>
              <Route
                element={role === roles.admin
                  ? <AdminDashboard />
                  : role === roles.projectManager
                    ? <PmDashboard />
                    : role === roles.collaborator
                      ? <CollaboratorDashboard />
                      : role === roles.client
                        ? <ClientDashboard />
                        : <ModulePlaceholder title={roleDashboardTitles[role]} />}
                path={roleRootPaths[role]}
              />
              <Route
                element={<Navigate replace to={roleRootPaths[role]} />}
                path={roleDashboardPaths[role]}
              />
              {moduleRoutes
                .filter((route) => route.roles.includes(role) && route.path !== roleDashboardPaths[role])
                .map((route) => (
                  <Route
                    element={route.element ?? <ModulePlaceholder title={route.title} />}
                    key={route.path}
                    path={route.path}
                  />
                ))}
            </Route>
          </Route>
        ))}

        <Route element={<HomeRedirect />} path="/" />
        <Route element={<HomeRedirect />} path="*" />
      </Routes>
    </Suspense>
  </BrowserRouter>
)

export { AppRouter }
