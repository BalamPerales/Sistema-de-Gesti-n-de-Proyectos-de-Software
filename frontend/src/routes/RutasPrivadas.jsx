import { useContext } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import Contexto from '../context/Contexto.jsx'
import { normalizarRol, obtenerRutaInicioRol } from '../context/servicios/roles.js'

const RutasPrivadas = ({ children, rolesPermitidos = [] }) => {
  const { usuario } = useContext(Contexto)

  if (!usuario) {
    return <Navigate replace to="/iniciar-sesion" />
  }

  const rol = normalizarRol(usuario?.rol ?? usuario?.role)
  if (rolesPermitidos.length > 0 && !rolesPermitidos.includes(rol)) {
    return <Navigate replace to={obtenerRutaInicioRol(rol)} />
  }

  return children ? <>{children}</> : <Outlet />
}

export default RutasPrivadas
