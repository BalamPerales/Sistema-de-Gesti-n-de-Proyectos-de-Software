import { useContext } from 'react'
import { Navigate } from 'react-router-dom'
import Contexto from '../context/Contexto.jsx'
import { obtenerRutaInicioRol } from '../context/servicios/roles.js'

const Inicio = () => {
  const { usuario } = useContext(Contexto)
  return (
    <Navigate
      replace
      to={usuario ? obtenerRutaInicioRol(usuario?.rol ?? usuario?.role) : '/iniciar-sesion'}
    />
  )
}

export { Inicio }
export default Inicio
