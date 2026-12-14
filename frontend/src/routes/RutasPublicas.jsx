import { useContext } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import Contexto from '../context/Contexto.jsx'
import { obtenerRutaInicioRol } from '../context/servicios/roles.js'

const RutasPublicas = ({ children }) => {
  const { usuario } = useContext(Contexto)

  if (usuario) {
    return <Navigate replace to={obtenerRutaInicioRol(usuario?.rol ?? usuario?.role)} />
  }

  return children ? <>{children}</> : <Outlet />
}

export default RutasPublicas
