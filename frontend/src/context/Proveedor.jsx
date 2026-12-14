import { useCallback, useEffect, useReducer, useState } from 'react'
import Contexto from './Contexto.jsx'
import MiReducer from './MiReducer.jsx'
import tipos from './tipos.jsx'
import { clienteHttp, establecerTokenAutenticacion } from './servicios/clienteHttp.js'
import { etiquetasRol, normalizarRol, roles } from './servicios/roles.js'

const tasasCambio = {
  MXN: 1,
  USD: 0.058,
  EUR: 0.054,
}

const nombresMoneda = {
  MXN: 'Peso mexicano',
  USD: 'Dólar estadounidense',
  EUR: 'Euro',
}

const esCorreo = (valor) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)

const esErrorAutenticacionNoDisponible = (error) => (
  error instanceof TypeError
  || error?.status === 404
  || (Number.isInteger(error?.status) && error.status >= 500)
)

const normalizarCuentaUsuario = (cuenta) => {
  if (!cuenta) return null
  const rolCuenta = cuenta.role ?? cuenta.rol
  const rolNormalizado = normalizarRol(rolCuenta)
  if (!rolNormalizado) return null

  const nombreVisible = cuenta.nombre ?? cuenta.name ?? cuenta.usuario ?? cuenta.email ?? 'Usuario'
  return {
    ...cuenta,
    rol: rolNormalizado,
    role: rolNormalizado,
    nombre: nombreVisible,
    name: nombreVisible,
    usuario: cuenta.email ?? nombreVisible,
  }
}

const inicio = () => {
  const monedaGuardada = window.localStorage.getItem('sgp-moneda')
    ?? window.localStorage.getItem('sgp-currency')
    ?? window.sessionStorage.getItem('sgp-currency')
  const monedaInicial = tasasCambio[monedaGuardada] ? monedaGuardada : 'MXN'

  const sesionCruda = window.localStorage.getItem('usuario')
    ?? window.sessionStorage.getItem('sgp-auth-session')

  if (!sesionCruda) {
    establecerTokenAutenticacion(null)
    return {
      autenticado: false,
      usuario: null,
      token: null,
      moneda: monedaInicial,
    }
  }

  try {
    const datos = JSON.parse(sesionCruda)
    const candidato = datos?.usuario ?? datos?.user ?? datos
    const usuarioNormalizado = normalizarCuentaUsuario(candidato)
    const token = datos?.token ?? null

    if (!usuarioNormalizado) {
      window.localStorage.removeItem('usuario')
      window.sessionStorage.removeItem('sgp-auth-session')
      establecerTokenAutenticacion(null)
      return {
        autenticado: false,
        usuario: null,
        token: null,
        moneda: monedaInicial,
      }
    }

    establecerTokenAutenticacion(token)
    return {
      autenticado: true,
      usuario: usuarioNormalizado,
      token,
      moneda: monedaInicial,
    }
  } catch {
    window.localStorage.removeItem('usuario')
    window.sessionStorage.removeItem('sgp-auth-session')
    establecerTokenAutenticacion(null)
    return {
      autenticado: false,
      usuario: null,
      token: null,
      moneda: monedaInicial,
    }
  }
}

const Proveedor = ({ children }) => {
  const [estadoSesion, dispatch] = useReducer(MiReducer, {}, inicio)
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    establecerTokenAutenticacion(estadoSesion.token)
  }, [estadoSesion.token])

  const guardarSesion = useCallback((cuenta, token) => {
    const usuarioNormalizado = normalizarCuentaUsuario(cuenta)
    if (!usuarioNormalizado) {
      throw new Error('La respuesta de autenticación no contiene un usuario con un rol válido.')
    }

    const sesion = { usuario: usuarioNormalizado, token: token ?? null }
    establecerTokenAutenticacion(sesion.token)
    window.localStorage.setItem('usuario', JSON.stringify(sesion))
    dispatch({
      type: tipos.inicioSesion,
      carga: sesion,
    })
    return usuarioNormalizado
  }, [])

  const iniciarConRespaldoDesarrollo = useCallback((identificadorEntrada) => {
    const identificador = String(identificadorEntrada ?? '').trim().toLowerCase()
    const correoNormalizado = esCorreo(identificador)
      ? identificador
      : identificador.length >= 3
        ? `${identificador}@sgp.local`
        : ''

    if (!correoNormalizado) {
      throw new Error('Ingresa un correo electrónico o usuario válido.')
    }

    const rol = correoNormalizado.startsWith('pm@') || identificador === 'pm'
      ? roles.projectManager
      : correoNormalizado.startsWith('colab@') || identificador.startsWith('colab')
        ? roles.collaborator
        : correoNormalizado.startsWith('cliente@') || identificador.startsWith('cliente')
          ? roles.client
          : roles.admin

    console.warn(`[Contexto] API de autenticación no disponible; sesión local de desarrollo como ${etiquetasRol[rol]}.`)

    return guardarSesion({
      id: `desarrollo-${rol}`,
      nombre: correoNormalizado.split('@')[0],
      email: correoNormalizado,
      rol,
      esRespaldoDesarrollo: true,
    }, `token-desarrollo-${rol}`)
  }, [guardarSesion])

  const iniciarSesion = useCallback(async (credenciales) => {
    const email = credenciales?.email ?? credenciales?.correo ?? credenciales?.usuario ?? ''
    const password = credenciales?.password ?? credenciales?.contrasena ?? ''
    setCargando(true)

    try {
      let respuesta
      try {
        respuesta = await clienteHttp.post('/login', { email, username: email, password })
      } catch (error) {
        if (import.meta.env.DEV && esErrorAutenticacionNoDisponible(error)) {
          return iniciarConRespaldoDesarrollo(email)
        }
        throw error
      }

      const carga = respuesta?.data ?? respuesta
      const cuenta = carga?.usuario ?? carga?.user

      if (!cuenta && carga?.message) {
        throw new Error(carga.message)
      }

      if (!cuenta && import.meta.env.DEV && !carga?.message) {
        return iniciarConRespaldoDesarrollo(email)
      }

      return guardarSesion(cuenta, carga?.token ?? carga?.access_token)
    } finally {
      setCargando(false)
    }
  }, [guardarSesion, iniciarConRespaldoDesarrollo])

  const cerrarSesion = useCallback(() => {
    if (estadoSesion.token && !String(estadoSesion.token).startsWith('token-desarrollo-')) {
      clienteHttp.post('/logout').catch(() => {})
    }
    establecerTokenAutenticacion(null)
    window.localStorage.removeItem('usuario')
    window.sessionStorage.removeItem('sgp-auth-session')
    window.sessionStorage.removeItem('sgp-proyecto-activo-id')
    window.sessionStorage.removeItem('sgp-active-project-id')
    dispatch({
      type: tipos.cierreSesion,
      carga: null,
    })
  }, [estadoSesion.token])

  const cambiarMoneda = useCallback((siguienteMoneda) => {
    if (!tasasCambio[siguienteMoneda]) return
    window.localStorage.setItem('sgp-moneda', siguienteMoneda)
    window.sessionStorage.setItem('sgp-currency', siguienteMoneda)
    dispatch({
      type: tipos.moneda,
      carga: siguienteMoneda,
    })
  }, [])

  const monedaActual = estadoSesion.moneda ?? 'MXN'

  const convertirMonto = useCallback((monto, monedaOrigen = 'MXN') => {
    const valor = Number(monto)
    if (!Number.isFinite(valor)) return 0

    const montoEnMxn = monedaOrigen === 'MXN'
      ? valor
      : valor / (tasasCambio[monedaOrigen] ?? 1)

    return montoEnMxn * (tasasCambio[monedaActual] ?? 1)
  }, [monedaActual])

  const formatearMoneda = useCallback((monto, monedaOrigen = 'MXN') => {
    const configuracionRegional = monedaActual === 'USD' ? 'en-US' : 'es-MX'
    return new Intl.NumberFormat(configuracionRegional, {
      style: 'currency',
      currency: monedaActual,
      maximumFractionDigits: 2,
    }).format(convertirMonto(monto, monedaOrigen))
  }, [convertirMonto, monedaActual])

  const estaAutenticado = Boolean(estadoSesion.autenticado && estadoSesion.usuario)

  return (
    <Contexto.Provider
      value={{
        ...estadoSesion,
        autenticado: estaAutenticado,
        logged: estaAutenticado,
        usuario: estadoSesion.usuario,
        user: estadoSesion.usuario,
        isAuthenticated: estaAutenticado,
        cargando,
        isLoading: cargando,
        iniciarSesion,
        login: iniciarSesion,
        cerrarSesion,
        cerrar_sesion: cerrarSesion,
        logout: cerrarSesion,
        moneda: monedaActual,
        currency: monedaActual,
        cambiarMoneda,
        setCurrency: cambiarMoneda,
        monedas: Object.keys(nombresMoneda),
        currencies: Object.keys(nombresMoneda),
        nombresMoneda,
        currencyNames: nombresMoneda,
        convertirMonto,
        convertAmount: convertirMonto,
        formatearMoneda,
        formatCurrency: formatearMoneda,
      }}
    >
      {children}
    </Contexto.Provider>
  )
}

export default Proveedor
