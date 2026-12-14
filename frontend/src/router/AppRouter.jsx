import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.jsx'
import { getRoleHomePath, roles } from '../constants/roles.jsx'
import { DashboardLayout } from '../components/layout/DashboardLayout.jsx'
import { ForgotPassword } from '../pages/auth/ForgotPassword.jsx'
import { Login } from '../pages/auth/Login.jsx'
import { ModulePlaceholder } from '../pages/shared/ModulePlaceholder.jsx'
import { ProtectedRoute } from './ProtectedRoute.jsx'
import { AdminDashboard } from '../pages/admin/AdminDashboard.jsx'
import { UsersRoles } from '../pages/admin/UsersRoles.jsx'
import { Projects } from '../pages/admin/Projects.jsx'
import { CancellationRequests } from '../pages/admin/CancellationRequests.jsx'
import { AuditLog } from '../pages/admin/AuditLog.jsx'
import { PmDashboard } from '../pages/pm/PmDashboard.jsx'
import { PmProjectsTeams } from '../pages/pm/PmProjectsTeams.jsx'
import { Deliverables } from '../pages/pm/Deliverables.jsx'
import { HoursProgress } from '../pages/pm/HoursProgress.jsx'
import { EconomySimulator } from '../pages/pm/EconomySimulator.jsx'
import { Modifications } from '../pages/pm/Modifications.jsx'
import { TechnicalSheetReports } from '../pages/pm/TechnicalSheetReports.jsx'
import { CollaboratorDashboard } from '../pages/collaborator/CollaboratorDashboard.jsx'
import { CollaboratorProjects } from '../pages/collaborator/CollaboratorProjects.jsx'
import { HoursLog } from '../pages/collaborator/HoursLog.jsx'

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
