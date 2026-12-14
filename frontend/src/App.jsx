import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import BarraNavegacion from './components/BarraNavegacion.jsx'
import { roles } from './context/servicios/roles.js'
import Error from './pages/Error.jsx'
import Inicio from './pages/Inicio.jsx'
import InicioSesion from './pages/InicioSesion.jsx'
import RecuperarContrasena from './pages/RecuperarContrasena.jsx'
import Registro from './pages/Registro.jsx'
import { BitacoraAuditoria } from './pages/admin/BitacoraAuditoria.jsx'
import { PanelAdmin } from './pages/admin/PanelAdmin.jsx'
import { Proyectos } from './pages/admin/Proyectos.jsx'
import { SolicitudesCancelacion } from './pages/admin/SolicitudesCancelacion.jsx'
import { UsuariosRoles } from './pages/admin/UsuariosRoles.jsx'
import { PanelColaborador } from './pages/colaborador/PanelColaborador.jsx'
import { ProyectosColaborador } from './pages/colaborador/ProyectosColaborador.jsx'
import { RegistroHoras } from './pages/colaborador/RegistroHoras.jsx'
import { Entregables } from './pages/pm/Entregables.jsx'
import { FichaTecnicaReportes } from './pages/pm/FichaTecnicaReportes.jsx'
import { HorasAvances } from './pages/pm/HorasAvances.jsx'
import { Modificaciones } from './pages/pm/Modificaciones.jsx'
import { PanelPm } from './pages/pm/PanelPm.jsx'
import { ProyectosEquipos } from './pages/pm/ProyectosEquipos.jsx'
import { SimuladorEconomico } from './pages/pm/SimuladorEconomico.jsx'
import RutasPrivadas from './routes/RutasPrivadas.jsx'
import RutasPublicas from './routes/RutasPublicas.jsx'

const PanelCliente = lazy(() => import('./pages/cliente/PanelCliente.jsx'))
const ValidacionesCliente = lazy(() => import('./pages/cliente/ValidacionesCliente.jsx'))
const FacturacionCliente = lazy(() => import('./pages/cliente/FacturacionCliente.jsx'))

const App = () => (
  <BrowserRouter>
    <Suspense fallback={<div aria-live="polite" className="route-loading" role="status">Cargando módulo…</div>}>
      <Routes>
        <Route element={<RutasPrivadas><Inicio /></RutasPrivadas>} path="/" />
        <Route element={<RutasPublicas><InicioSesion /></RutasPublicas>} path="/iniciar-sesion" />
        <Route element={<Navigate replace to="/iniciar-sesion" />} path="/login" />
        <Route element={<RutasPublicas><Registro /></RutasPublicas>} path="/registro" />
        <Route element={<RutasPublicas><RecuperarContrasena /></RutasPublicas>} path="/recuperar-contrasena" />

        <Route element={<RutasPrivadas rolesPermitidos={[roles.admin]}><BarraNavegacion /></RutasPrivadas>}>
          <Route element={<PanelAdmin />} path="/admin" />
          <Route element={<UsuariosRoles />} path="/admin/usuarios" />
          <Route element={<Proyectos />} path="/admin/proyectos" />
          <Route element={<SolicitudesCancelacion />} path="/admin/cancelaciones" />
          <Route element={<BitacoraAuditoria />} path="/admin/bitacora" />
          <Route element={<Navigate replace to="/admin" />} path="/admin/dashboard" />
          <Route element={<Navigate replace to="/admin/usuarios" />} path="/admin/users" />
          <Route element={<Navigate replace to="/admin/proyectos" />} path="/admin/projects" />
          <Route element={<Navigate replace to="/admin/cancelaciones" />} path="/admin/cancellations" />
          <Route element={<Navigate replace to="/admin/bitacora" />} path="/admin/audit" />
        </Route>

        <Route element={<RutasPrivadas rolesPermitidos={[roles.projectManager]}><BarraNavegacion /></RutasPrivadas>}>
          <Route element={<PanelPm />} path="/pm" />
          <Route element={<ProyectosEquipos />} path="/pm/equipos" />
          <Route element={<Entregables />} path="/pm/entregables" />
          <Route element={<HorasAvances />} path="/pm/horas" />
          <Route element={<SimuladorEconomico />} path="/pm/economia" />
          <Route element={<Modificaciones />} path="/pm/modificaciones" />
          <Route element={<FichaTecnicaReportes />} path="/pm/reportes" />
          <Route element={<Navigate replace to="/pm" />} path="/project-manager/dashboard" />
          <Route element={<Navigate replace to="/pm/equipos" />} path="/project-manager/teams" />
          <Route element={<Navigate replace to="/pm/entregables" />} path="/project-manager/deliverables" />
          <Route element={<Navigate replace to="/pm/horas" />} path="/project-manager/hours" />
          <Route element={<Navigate replace to="/pm/economia" />} path="/project-manager/economy" />
          <Route element={<Navigate replace to="/pm/modificaciones" />} path="/project-manager/changes" />
          <Route element={<Navigate replace to="/pm/reportes" />} path="/project-manager/reports" />
        </Route>

        <Route element={<RutasPrivadas rolesPermitidos={[roles.collaborator]}><BarraNavegacion /></RutasPrivadas>}>
          <Route element={<PanelColaborador />} path="/colaborador" />
          <Route element={<ProyectosColaborador />} path="/colaborador/proyectos" />
          <Route element={<RegistroHoras />} path="/colaborador/horas" />
          <Route element={<Navigate replace to="/colaborador" />} path="/collaborator/dashboard" />
          <Route element={<Navigate replace to="/colaborador/proyectos" />} path="/collaborator/projects" />
          <Route element={<Navigate replace to="/colaborador/horas" />} path="/collaborator/hours" />
        </Route>

        <Route element={<RutasPrivadas rolesPermitidos={[roles.client]}><BarraNavegacion /></RutasPrivadas>}>
          <Route element={<PanelCliente />} path="/cliente" />
          <Route element={<ValidacionesCliente />} path="/cliente/validaciones" />
          <Route element={<FacturacionCliente />} path="/cliente/facturacion" />
          <Route element={<Navigate replace to="/cliente" />} path="/client/dashboard" />
          <Route element={<Navigate replace to="/cliente/validaciones" />} path="/client/approvals" />
          <Route element={<Navigate replace to="/cliente/facturacion" />} path="/client/billing" />
        </Route>

        <Route element={<Error />} path="*" />
      </Routes>
    </Suspense>
  </BrowserRouter>
)

export default App
