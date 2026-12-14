import { useCallback, useContext, useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import Swal from 'sweetalert2'
import Contexto from '../context/Contexto.jsx'
import { clienteHttp } from '../context/servicios/clienteHttp.js'
import { aColeccionApi } from '../context/servicios/respuestaApi.js'
import { etiquetasRol, obtenerRutaInicioRol, roles } from '../context/servicios/roles.js'
import { Icono } from './Icono.jsx'

const navegacionPorRol = {
  [roles.admin]: [
    { etiqueta: 'Menú Principal', ruta: '/admin', icono: 'cuadricula' },
    { etiqueta: 'Usuarios y Roles', ruta: '/admin/usuarios', icono: 'usuarios' },
    { etiqueta: 'Proyectos', ruta: '/admin/proyectos', icono: 'carpeta' },
    { etiqueta: 'Solicitudes de Cancelación', ruta: '/admin/cancelaciones', icono: 'portapapeles' },
    { etiqueta: 'Bitácora de Auditoría', ruta: '/admin/bitacora', icono: 'archivo' },
  ],
  [roles.projectManager]: [
    { etiqueta: 'Menú Principal', ruta: '/pm', icono: 'cuadricula' },
    { etiqueta: 'Proyectos y Equipos', ruta: '/pm/equipos', icono: 'usuarios' },
    { etiqueta: 'Actividades y Entregables', ruta: '/pm/entregables', icono: 'portapapeles' },
    { etiqueta: 'Horas y Avances', ruta: '/pm/horas', icono: 'reloj' },
    { etiqueta: 'Economía y Simulador', ruta: '/pm/economia', icono: 'grafica' },
    { etiqueta: 'Modificaciones', ruta: '/pm/modificaciones', icono: 'archivo' },
    { etiqueta: 'Ficha Técnica y Reportes', ruta: '/pm/reportes', icono: 'recibo' },
  ],
  [roles.collaborator]: [
    { etiqueta: 'Menú Principal', ruta: '/colaborador', icono: 'cuadricula' },
    { etiqueta: 'Mis Proyectos', ruta: '/colaborador/proyectos', icono: 'carpeta' },
    { etiqueta: 'Registro de Horas y Avances', ruta: '/colaborador/horas', icono: 'reloj' },
  ],
  [roles.client]: [
    { etiqueta: 'Panel General', ruta: '/cliente', icono: 'cuadricula' },
    { etiqueta: 'Validaciones y Aprobaciones', ruta: '/cliente/validaciones', icono: 'verificacion' },
    { etiqueta: 'Reportes y Facturación', ruta: '/cliente/facturacion', icono: 'recibo' },
  ],
}

const BarraNavegacion = ({ children }) => {
  const {
    usuario,
    cerrarSesion,
    moneda,
    monedas,
    nombresMoneda,
    cambiarMoneda,
  } = useContext(Contexto)
  const navegacion = useNavigate()
  const [menuLateralAbierto, setMenuLateralAbierto] = useState(false)
  const [proyectoLocal, setProyectoLocal] = useState('Plataforma SGP')
  const [proyectosAccesibles, setProyectosAccesibles] = useState([])
  const [proyectoActivoId, setProyectoActivoId] = useState(() => (
    window.sessionStorage.getItem('sgp-proyecto-activo-id')
      ?? window.sessionStorage.getItem('sgp-active-project-id')
      ?? ''
  ))
  const [errorCargaProyecto, setErrorCargaProyecto] = useState('')

  const rol = usuario?.rol ?? usuario?.role
  const enlacesMenu = navegacionPorRol[rol] ?? []
  const usaContextoProyecto = [roles.projectManager, roles.collaborator, roles.client].includes(rol)
  const proyectoSeleccionado = proyectosAccesibles.find((proyecto) => proyecto.id === proyectoActivoId)
  const nombreUsuario = usuario?.nombre ?? usuario?.name ?? 'Usuario'

  const obtenerProyectosAccesibles = useCallback(async () => {
    if (rol === roles.projectManager) {
      return aColeccionApi(await clienteHttp.get('/pm/projects'))
    }
    if (rol === roles.collaborator) {
      const idUsuario = encodeURIComponent(usuario?.id ?? usuario?.email ?? '')
      return aColeccionApi(await clienteHttp.get(`/collaborator/projects?userId=${idUsuario}`))
    }
    if (rol === roles.client) {
      const idUsuario = encodeURIComponent(usuario?.id ?? usuario?.email ?? '')
      return aColeccionApi(await clienteHttp.get(`/client/projects?userId=${idUsuario}`))
    }
    return []
  }, [rol, usuario?.email, usuario?.id])

  const guardarIdProyectoSesion = (idSeleccionado) => {
    if (idSeleccionado) {
      window.sessionStorage.setItem('sgp-proyecto-activo-id', idSeleccionado)
      window.sessionStorage.setItem('sgp-active-project-id', idSeleccionado)
    } else {
      window.sessionStorage.removeItem('sgp-proyecto-activo-id')
      window.sessionStorage.removeItem('sgp-active-project-id')
    }
  }

  const recargarProyectos = useCallback(async () => {
    if (!usaContextoProyecto) return
    try {
      const listaProyectos = await obtenerProyectosAccesibles()
      setErrorCargaProyecto('')
      setProyectosAccesibles(listaProyectos)
      const idGuardado = window.sessionStorage.getItem('sgp-proyecto-activo-id')
        ?? window.sessionStorage.getItem('sgp-active-project-id')
      const idSeleccionado = listaProyectos.some((proyecto) => proyecto.id === idGuardado)
        ? idGuardado
        : listaProyectos[0]?.id ?? ''
      setProyectoActivoId(idSeleccionado)
      guardarIdProyectoSesion(idSeleccionado)
    } catch (errorSolicitud) {
      setErrorCargaProyecto(errorSolicitud.message || 'No se pudieron cargar los proyectos.')
      throw errorSolicitud
    }
  }, [obtenerProyectosAccesibles, usaContextoProyecto])

  useEffect(() => {
    if (!usaContextoProyecto) return undefined
    let montado = true

    const cargarProyectos = async () => {
      try {
        const listaProyectos = await obtenerProyectosAccesibles()
        if (!montado) return
        setErrorCargaProyecto('')
        setProyectosAccesibles(listaProyectos)
        const idGuardado = window.sessionStorage.getItem('sgp-proyecto-activo-id')
          ?? window.sessionStorage.getItem('sgp-active-project-id')
        const idSeleccionado = listaProyectos.some((proyecto) => proyecto.id === idGuardado)
          ? idGuardado
          : listaProyectos[0]?.id ?? ''
        setProyectoActivoId(idSeleccionado)
        guardarIdProyectoSesion(idSeleccionado)
      } catch (errorSolicitud) {
        if (montado) {
          setErrorCargaProyecto(errorSolicitud.message || 'No se pudieron cargar los proyectos.')
        }
      }
    }

    cargarProyectos()

    return () => {
      montado = false
    }
  }, [obtenerProyectosAccesibles, usaContextoProyecto])

  const manejarCierreSesion = async () => {
    cerrarSesion()
    await Swal.fire({
      icon: 'success',
      title: 'Cerrando Sesión',
      text: 'Estás siendo redirigido...',
      timer: 1100,
      showConfirmButton: false,
    })
    navegacion('/iniciar-sesion', { replace: true })
  }

  const seleccionarProyectoActivo = (idProyecto) => {
    if (!usaContextoProyecto) return
    setProyectoActivoId(idProyecto)
    guardarIdProyectoSesion(idProyecto)
  }

  const manejarCambioProyecto = (evento) => {
    if (usaContextoProyecto) return seleccionarProyectoActivo(evento.target.value)
    setProyectoLocal(evento.target.value)
  }

  const contextoSalida = usaContextoProyecto
    ? {
      proyectoActivoId,
      proyectoActivo: proyectoSeleccionado,
      recargarProyectos,
      seleccionarProyectoActivo,
      activeProjectId: proyectoActivoId,
      activeProject: proyectoSeleccionado,
      refreshProjects: recargarProyectos,
      selectActiveProject: seleccionarProyectoActivo,
    }
    : undefined

  return (
    <div className="dashboard-shell">
      {menuLateralAbierto && (
        <button
          aria-label="Cerrar menú"
          className="sidebar-backdrop"
          onClick={() => setMenuLateralAbierto(false)}
          type="button"
        />
      )}

      <aside className={`sidebar${menuLateralAbierto ? ' sidebar--open' : ''}`}>
        <NavLink
          aria-label="Sistema de Gestión de Proyectos"
          className="brand"
          to={obtenerRutaInicioRol(rol)}
        >
          <span aria-hidden="true" className="brand-mark">
            <svg fill="none" height="22" viewBox="0 0 24 24" width="22">
              <path
                d="M12 3a9 9 0 1 0 9 9h-7.2a1.8 1.8 0 0 1-1.8-1.8V3Z"
                fill="#A8F046"
              />
              <circle cx="17.5" cy="6.5" fill="#FFFFFF" r="2.3" />
            </svg>
          </span>
          <span className="brand-copy">
            <strong>SGP<span>Gestión</span></strong>
            <small>CONTROL DE PROYECTOS</small>
          </span>
        </NavLink>

        <div className="sidebar-section-label">MENÚ PRINCIPAL</div>
        <nav aria-label={`Menú ${etiquetasRol[rol] ?? ''}`} className="sidebar-nav">
          {enlacesMenu.map((elemento) => (
            <NavLink
              className={({ isActive }) => `sidebar-link${isActive ? ' sidebar-link--active' : ''}`}
              end
              key={elemento.ruta}
              onClick={() => setMenuLateralAbierto(false)}
              to={elemento.ruta}
            >
              <Icono nombre={elemento.icono} tamano={17} />
              <span>{elemento.etiqueta}</span>
              <span className="sidebar-link-indicator" />
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-profile">
            <span className="avatar avatar--sidebar">
              {nombreUsuario.slice(0, 1).toUpperCase()}
            </span>
            <span className="profile-copy">
              <strong>{nombreUsuario}</strong>
              <small>{etiquetasRol[rol] ?? 'Cuenta'}</small>
            </span>
          </div>
          <button className="sidebar-link sidebar-logout" onClick={manejarCierreSesion} type="button">
            <Icono nombre="salir" tamano={17} />
            <span>Cerrar Sesión</span>
          </button>
          <div className="sidebar-version">SGP <span>•</span> Panel Ejecutivo</div>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="topbar">
          <button
            aria-expanded={menuLateralAbierto}
            aria-label={menuLateralAbierto ? 'Cerrar menú' : 'Abrir menú'}
            className="mobile-menu-button"
            onClick={() => setMenuLateralAbierto((abierto) => !abierto)}
            type="button"
          >
            <Icono nombre={menuLateralAbierto ? 'cerrar' : 'menu'} tamano={18} />
          </button>

          <div className="topbar-context-row">
            <div className="breadcrumb mb-0">
              <span>Espacio</span>
              <span className="breadcrumb-divider">/</span>
              <strong>{etiquetasRol[rol] ?? 'Panel'}</strong>
            </div>
            {usaContextoProyecto && (
              <div className="project-context">
                <label className="project-header-control">
                  <span>PROYECTO ACTIVO</span>
                  <select
                    aria-label="Seleccionar proyecto activo"
                    disabled={usaContextoProyecto && !proyectosAccesibles.length}
                    onChange={manejarCambioProyecto}
                    value={usaContextoProyecto ? proyectoActivoId : proyectoLocal}
                  >
                    {usaContextoProyecto
                      ? proyectosAccesibles.length
                        ? proyectosAccesibles.map((proyecto) => (
                          <option key={proyecto.id} value={proyecto.id}>{proyecto.name}</option>
                        ))
                        : <option value="">Sin proyectos asignados</option>
                      : <option>{proyectoLocal}</option>}
                  </select>
                </label>
                {usaContextoProyecto && errorCargaProyecto
                  ? <span className="project-load-error" role="alert">{errorCargaProyecto}</span>
                  : <span className="project-status"><i /> {proyectoSeleccionado?.status ?? 'En Curso'}</span>}
              </div>
            )}
          </div>

          <div className="topbar-actions">
            <label className="currency-select">
              <i aria-hidden="true" className="fa-solid fa-coins" />
              <span className="currency-symbol">{moneda}</span>
              <select
                aria-label="Moneda de visualización"
                onChange={(evento) => cambiarMoneda(evento.target.value)}
                value={moneda}
              >
                {monedas.map((opcion) => (
                  <option key={opcion} title={nombresMoneda[opcion]} value={opcion}>
                    {opcion}
                  </option>
                ))}
              </select>
            </label>
            <span className="topbar-divider" />
            <div className="topbar-user">
              <span className="avatar">
                {nombreUsuario.slice(0, 1).toUpperCase()}
              </span>
              <div className="topbar-user-meta">
                <span className="topbar-user-name">{nombreUsuario}</span>
                <small>{etiquetasRol[rol] ?? 'Cuenta'}</small>
              </div>
            </div>
          </div>
        </header>

        <main className="workspace-content">
          {children ?? (
            <Outlet
              context={contextoSalida}
              key={usaContextoProyecto ? `${rol}-${proyectoActivoId}` : 'diseno-actual'}
            />
          )}
        </main>
      </div>
    </div>
  )
}

export { BarraNavegacion }
export default BarraNavegacion
