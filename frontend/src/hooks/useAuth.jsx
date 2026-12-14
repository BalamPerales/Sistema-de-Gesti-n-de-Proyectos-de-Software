import { useContext } from 'react'
import { AuthContext } from '../context/authContext.jsx'

const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider.')
  return context
}

export { useAuth }
