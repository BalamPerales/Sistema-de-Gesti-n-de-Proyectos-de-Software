import { useEffect, useState } from 'react'
import { httpClient, setAuthToken } from '../api/httpClient.jsx'
import { normalizeRole } from '../constants/roles.jsx'
import { AuthContext } from './authContextObject.jsx'

const AUTH_STORAGE_KEY = 'sgp-auth-session'

const clearStoredSession = () => {
  window.localStorage.removeItem(AUTH_STORAGE_KEY)
  window.sessionStorage.removeItem(AUTH_STORAGE_KEY)
}

const readStoredSession = () => {
  const rawSession = window.localStorage.getItem(AUTH_STORAGE_KEY)
    || window.sessionStorage.getItem(AUTH_STORAGE_KEY)
  if (!rawSession) return { user: null, token: null }

  let storedSession
  try {
    storedSession = JSON.parse(rawSession)
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
    console.warn('[AuthContext] La sesión guardada no es válida; se iniciará una sesión nueva.')
    clearStoredSession()
    return { user: null, token: null }
  }

  if (!storedSession?.user || !normalizeRole(storedSession.user.role) || !storedSession?.token) {
    clearStoredSession()
    setAuthToken(null)
    return { user: null, token: null }
  }

  setAuthToken(storedSession.token)
  return storedSession
}

const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(readStoredSession)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    setAuthToken(session.token)

    if (session.user && session.token) {
      const serialized = JSON.stringify(session)
      window.localStorage.setItem(AUTH_STORAGE_KEY, serialized)
      window.sessionStorage.setItem(AUTH_STORAGE_KEY, serialized)
    } else {
      clearStoredSession()
    }
  }, [session])

  const saveSession = (account, token) => {
    const accountRole = account?.role ?? account?.rol
    const normalizedRole = normalizeRole(accountRole)

    if (!account || !normalizedRole || !token) {
      throw new Error('La respuesta de autenticación no contiene un usuario o token válido.')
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
      const response = await httpClient.post('/login', { email: email.trim(), password })
      const payload = response?.data ?? response
      const account = payload?.user ?? payload?.usuario

      if (!account && payload?.message) {
        throw new Error(payload.message)
      }

      return saveSession(account, payload?.token ?? payload?.access_token)
    } finally {
      setIsLoading(false)
    }
  }

  const logout = async () => {
    try {
      if (session.token) {
        await httpClient.post('/logout')
      }
    } catch {
      // Aunque el servidor falle o el token ya haya expirado, limpiamos la sesión local
    } finally {
      setAuthToken(null)
      clearStoredSession()
      window.sessionStorage.removeItem('sgp-active-project-id')
      window.localStorage.removeItem('sgp-active-project-id')
      setSession({ user: null, token: null })
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user: session.user,
        token: session.token,
        isAuthenticated: Boolean(session.user && session.token),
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
