import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'
import { getRoleHomePath, normalizeRole } from '../constants/roles.js'

const ProtectedRoute = ({ allowedRoles = [] }) => {
  const { isAuthenticated, user } = useAuth()

  if (!isAuthenticated) return <Navigate replace to="/login" />

  const role = normalizeRole(user?.role)
  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    return <Navigate replace to={getRoleHomePath(role)} />
  }

  return <Outlet />
}

export { ProtectedRoute }
