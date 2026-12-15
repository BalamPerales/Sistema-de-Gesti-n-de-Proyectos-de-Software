import { handleAdminFallback } from './adminFallback.jsx'
import { handlePmFallback } from './pmFallback.jsx'
import { handleCollaboratorFallback } from './collaboratorFallback.jsx'
import { handleClientFallback } from './clientFallback.jsx'

const fallbackResponses = {
  'GET /dashboard/summary': {
    projects: 12,
    activeUsers: 28,
    pendingCancellations: 2,
    auditEntries: 146,
  },
  'GET /projects': [
    { id: 'demo-project-1', name: 'Plataforma SGP', status: 'En progreso' },
    { id: 'demo-project-2', name: 'Portal de clientes', status: 'Planeación' },
  ],
  'GET /activity': [
    {
      id: 'demo-activity-1',
      description: 'Se actualizó el estado de un entregable',
      createdAt: '2026-12-07T10:30:00.000Z',
    },
  ],
}

const AUTH_STORAGE_KEY = 'sgp-auth-session'

let authToken = null

const getApiPath = (path) => {
  if (path.startsWith('/api/')) return path
  if (path === '/api') return path
  return `/api${path.startsWith('/') ? path : `/${path}`}`
}

const readResponse = async (response) => {
  const text = await response.text()
  if (!text) return null

  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

const isDevDemoFallbackEnabled = () => (
  import.meta.env.DEV && String(import.meta.env.VITE_ENABLE_DEMO_FALLBACK ?? '').toLowerCase() === 'true'
)

const getFallback = (method, path) => {
  if (!isDevDemoFallbackEnabled()) return null
  const fallback = fallbackResponses[`${method} ${path}`]
  if (fallback === undefined) return null

  console.warn(`[httpClient] API no disponible; usando datos demo para ${method} ${path}.`)
  return JSON.parse(JSON.stringify(fallback))
}

const getRequestFallback = (method, path, body) => {
  if (isDevDemoFallbackEnabled()) {
    const adminResult = handleAdminFallback(method, path, body)
    if (adminResult.handled) {
      console.warn(`[httpClient] API no disponible; usando datos demo para ${method} ${path}.`)
      return { handled: true, data: adminResult.data }
    }

    const pmResult = handlePmFallback(method, path, body)
    if (pmResult.handled) {
      console.warn(`[httpClient] API no disponible; usando datos demo para ${method} ${path}.`)
      return { handled: true, data: pmResult.data }
    }

    const collaboratorResult = handleCollaboratorFallback(method, path, body)
    if (collaboratorResult.handled) {
      console.warn(`[httpClient] API no disponible; usando datos demo para ${method} ${path}.`)
      return { handled: true, data: collaboratorResult.data }
    }

    const clientResult = handleClientFallback(method, path, body)
    if (clientResult.handled) {
      console.warn(`[httpClient] API no disponible; usando datos demo para ${method} ${path}.`)
      return { handled: true, data: clientResult.data }
    }
  }

  const fallback = getFallback(method, path)
  return fallback === null ? { handled: false } : { handled: true, data: fallback }
}

const request = async (path, options = {}) => {
  const method = (options.method ?? 'GET').toUpperCase()
  const apiPath = getApiPath(path)
  const fallbackPath = apiPath.replace(/^\/api(?=\/|$)/, '') || '/'
  const headers = new Headers(options.headers ?? {})
  headers.set('Accept', 'application/json')

  let effectiveToken = authToken
  if (!effectiveToken && typeof window !== 'undefined') {
    try {
      const rawSession = window.localStorage.getItem(AUTH_STORAGE_KEY)
        || window.sessionStorage.getItem(AUTH_STORAGE_KEY)
      if (rawSession) {
        const parsed = JSON.parse(rawSession)
        effectiveToken = parsed?.token ?? null
      }
    } catch {
      effectiveToken = null
    }
  }
  if (effectiveToken) headers.set('Authorization', `Bearer ${effectiveToken}`)

  const requestData = options.body
  let body = options.body
  if (body !== undefined && !(typeof FormData !== 'undefined' && body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(body)
  }

  try {
    const response = await fetch(apiPath, { ...options, method, headers, body })
    const data = await readResponse(response)

    if (response.status === 404 || response.status === 501) {
      const fallback = getRequestFallback(method, fallbackPath, requestData)
      if (fallback.handled) return fallback.data
    }

    if (!response.ok) {
      const error = new Error(data?.message ?? `La solicitud falló (${response.status}).`)
      error.status = response.status
      error.data = data
      throw error
    }

    return data
  } catch (error) {
    if (error instanceof TypeError) {
      const fallback = getRequestFallback(method, fallbackPath, requestData)
      if (fallback.handled) return fallback.data
    }

    throw error
  }
}

export const setAuthToken = (token) => {
  authToken = token || null
}

export const httpClient = {
  get: (path, options = {}) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options = {}) => request(path, { ...options, method: 'POST', body }),
  put: (path, body, options = {}) => request(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options = {}) => request(path, { ...options, method: 'PATCH', body }),
  delete: (path, options = {}) => request(path, { ...options, method: 'DELETE' }),
}
