import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.jsx'
import { getRoleHomePath, normalizeRole } from '../constants/roles.jsx'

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
