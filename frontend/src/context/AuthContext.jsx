import { useEffect, useState } from 'react'
import { httpClient, setAuthToken } from '../api/httpClient.jsx'
import { normalizeRole, roleLabels, roles } from '../constants/roles.jsx'
import { AuthContext } from './authContext.jsx'

const readStoredSession = () => {
  const rawSession = window.sessionStorage.getItem('sgp-auth-session')
  if (!rawSession) return { user: null, token: null }

  let storedSession
  try {
    storedSession = JSON.parse(rawSession)
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
    console.warn('[AuthContext] La sesión guardada no es válida; se iniciará una sesión nueva.')
    window.sessionStorage.removeItem('sgp-auth-session')
    return { user: null, token: null }
  }

  if (!storedSession?.user || !normalizeRole(storedSession.user.role)) {
    window.sessionStorage.removeItem('sgp-auth-session')
    setAuthToken(null)
    return { user: null, token: null }
  }

  setAuthToken(storedSession.token)
  return storedSession
}

const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)

const isUnavailableAuthError = (error) => (
  error instanceof TypeError
  || error?.status === 404
  || (Number.isInteger(error?.status) && error.status >= 500)
)

const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(readStoredSession)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    setAuthToken(session.token)

    if (session.user) {
      window.sessionStorage.setItem('sgp-auth-session', JSON.stringify(session))
    } else {
      window.sessionStorage.removeItem('sgp-auth-session')
    }
  }, [session])

  const saveSession = (account, token) => {
    const accountRole = account?.role ?? account?.rol
    const normalizedRole = normalizeRole(accountRole)

    if (!account || !normalizedRole) {
      throw new Error('La respuesta de autenticación no contiene un usuario con un rol válido.')
    }

    const normalizedUser = {
      ...account,
      role: normalizedRole,
      name: account.name ?? account.nombre ?? account.email ?? 'Usuario',
    }

    setAuthToken(token)
    setSession({ user: normalizedUser, token })
    return normalizedUser
  }

  const login = async ({ email, password }) => {
    setIsLoading(true)

    try {
      let response

      try {
        response = await httpClient.post('/login', { email, username: email, password })
      } catch (error) {
        if (import.meta.env.DEV && isUnavailableAuthError(error)) {
          return loginWithDevelopmentFallback(email)
        }

        throw error
      }

      const payload = response?.data ?? response
      const account = payload?.user ?? payload?.usuario

      if (!account && payload?.message) throw new Error(payload.message)

      if (!account && import.meta.env.DEV && !payload?.message) {
        return loginWithDevelopmentFallback(email)
      }

      return saveSession(account, payload?.token ?? payload?.access_token)
    } finally {
      setIsLoading(false)
    }
  }

  const loginWithDevelopmentFallback = (email) => {
    const normalizedEmail = String(email ?? '').trim().toLowerCase()

    if (!isEmail(normalizedEmail)) {
      throw new Error('El respaldo de desarrollo requiere un correo electrónico válido.')
    }

    const role = normalizedEmail.startsWith('pm@')
      ? roles.projectManager
      : normalizedEmail.startsWith('colab@')
        ? roles.collaborator
        : normalizedEmail.startsWith('cliente@')
          ? roles.client
          : roles.admin

    console.warn(`[AuthContext] API de autenticación no disponible; sesión local de desarrollo como ${roleLabels[role]}.`)

    return saveSession({
      id: `development-${role}`,
      name: normalizedEmail.split('@')[0],
      email: normalizedEmail,
      role,
      isDevelopmentFallback: true,
    }, `development-token-${role}`)
  }

  const logout = () => {
    setAuthToken(null)
    window.sessionStorage.removeItem('sgp-active-project-id')
    setSession({ user: null, token: null })
  }

  return (
    <AuthContext.Provider
      value={{
        user: session.user,
        token: session.token,
        isAuthenticated: Boolean(session.user),
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export { AuthProvider }
