import { manejarRespaldoAdmin } from './respaldoAdmin.js'
import { manejarRespaldoCliente } from './respaldoCliente.js'
import { manejarRespaldoColaborador } from './respaldoColaborador.js'
import { manejarRespaldoPm } from './respaldoPm.js'

const respuestasRespaldo = {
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

let tokenAutenticacion = null

const URL_BASE_API = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')

const obtenerRutaApi = (ruta) => {
  if (/^https?:\/\//i.test(ruta)) return ruta
  if (ruta.startsWith(`${URL_BASE_API}/`) || ruta === URL_BASE_API) return ruta
  if (ruta.startsWith('/api/')) return `${URL_BASE_API}${ruta.slice(4)}`
  if (ruta === '/api') return URL_BASE_API
  return `${URL_BASE_API}${ruta.startsWith('/') ? ruta : `/${ruta}`}`
}

const obtenerRutaRespaldo = (ruta) => {
  if (ruta.startsWith(`${URL_BASE_API}/`)) return ruta.slice(URL_BASE_API.length) || '/'
  if (ruta === URL_BASE_API) return '/'
  return ruta.replace(/^\/api(?=\/|$)/, '') || '/'
}

const leerRespuesta = async (respuesta) => {
  const texto = await respuesta.text()
  if (!texto) return null

  try {
    return JSON.parse(texto)
  } catch {
    return texto
  }
}

const obtenerRespaldoBasico = (metodo, ruta) => {
  const respaldo = respuestasRespaldo[`${metodo} ${ruta}`]
  if (respaldo === undefined) return null

  console.warn(`[clienteHttp] API no disponible; usando datos de demostración para ${metodo} ${ruta}.`)
  return JSON.parse(JSON.stringify(respaldo))
}

const obtenerRespaldoSolicitud = (metodo, ruta, cuerpo) => {
  if (import.meta.env.DEV) {
    const manejadores = [
      manejarRespaldoAdmin,
      manejarRespaldoPm,
      manejarRespaldoColaborador,
      manejarRespaldoCliente,
    ]

    for (const manejar of manejadores) {
      const resultado = manejar(metodo, ruta, cuerpo)
      if (resultado.handled) {
        console.warn(`[clienteHttp] API no disponible; usando datos de demostración para ${metodo} ${ruta}.`)
        return { manejado: true, datos: resultado.data }
      }
    }
  }

  const respaldo = obtenerRespaldoBasico(metodo, ruta)
  return respaldo === null ? { manejado: false } : { manejado: true, datos: respaldo }
}

const solicitar = async (ruta, opciones = {}) => {
  const metodo = (opciones.method ?? 'GET').toUpperCase()
  const rutaApi = obtenerRutaApi(ruta)
  const rutaRespaldo = obtenerRutaRespaldo(rutaApi)
  const encabezados = new Headers(opciones.headers ?? {})
  encabezados.set('Accept', 'application/json')

  if (tokenAutenticacion) {
    encabezados.set('Authorization', `Bearer ${tokenAutenticacion}`)
  }

  const datosOriginales = opciones.body
  let cuerpo = opciones.body
  if (cuerpo !== undefined && !(typeof FormData !== 'undefined' && cuerpo instanceof FormData)) {
    encabezados.set('Content-Type', 'application/json')
    cuerpo = JSON.stringify(cuerpo)
  }

  try {
    const respuesta = await fetch(rutaApi, { ...opciones, method: metodo, headers: encabezados, body: cuerpo })
    const datos = await leerRespuesta(respuesta)

    if (respuesta.status === 404 || respuesta.status === 501) {
      const respaldo = obtenerRespaldoSolicitud(metodo, rutaRespaldo, datosOriginales)
      if (respaldo.manejado) return respaldo.datos
    }

    if (!respuesta.ok) {
      const error = new Error(datos?.message ?? `La solicitud falló (${respuesta.status}).`)
      error.status = respuesta.status
      error.data = datos
      throw error
    }

    return datos
  } catch (error) {
    if (error instanceof TypeError) {
      const respaldo = obtenerRespaldoSolicitud(metodo, rutaRespaldo, datosOriginales)
      if (respaldo.manejado) return respaldo.datos
    }

    throw error
  }
}

export const establecerTokenAutenticacion = (token) => {
  tokenAutenticacion = token || null
}

export const clienteHttp = {
  get: (ruta, opciones = {}) => solicitar(ruta, { ...opciones, method: 'GET' }),
  post: (ruta, cuerpo, opciones = {}) => solicitar(ruta, { ...opciones, method: 'POST', body: cuerpo }),
  put: (ruta, cuerpo, opciones = {}) => solicitar(ruta, { ...opciones, method: 'PUT', body: cuerpo }),
  patch: (ruta, cuerpo, opciones = {}) => solicitar(ruta, { ...opciones, method: 'PATCH', body: cuerpo }),
  delete: (ruta, opciones = {}) => solicitar(ruta, { ...opciones, method: 'DELETE' }),
}

export { clienteHttp as httpClient, establecerTokenAutenticacion as setAuthToken }
