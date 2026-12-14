import tipos from './tipos.jsx'

const MiReducer = (estado = {}, accion) => {
  switch (accion.type) {
    case tipos.inicioSesion: {
      const carga = accion.carga ?? accion.payload ?? accion.playload
      return {
        ...estado,
        autenticado: true,
        usuario: carga?.usuario ?? carga,
        token: carga?.token ?? null,
      }
    }
    case tipos.cierreSesion: {
      return {
        ...estado,
        autenticado: false,
        usuario: null,
        token: null,
      }
    }
    case tipos.moneda: {
      return {
        ...estado,
        moneda: accion.carga ?? accion.payload ?? accion.playload ?? 'MXN',
      }
    }
    default: {
      return estado
    }
  }
}

export default MiReducer
