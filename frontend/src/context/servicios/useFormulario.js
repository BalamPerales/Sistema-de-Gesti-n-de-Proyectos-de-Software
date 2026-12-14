import { useCallback, useState } from 'react'

const useFormulario = (valoresIniciales, reglas = {}) => {
  const [valores, setValores] = useState(valoresIniciales)
  const [errores, setErrores] = useState({})

  const manejarCambio = useCallback((evento) => {
    const { name, type, value, files } = evento.target
    const siguienteValor = type === 'file' ? files?.[0] ?? null : value

    setValores((actuales) => ({ ...actuales, [name]: siguienteValor }))
    setErrores((actuales) => ({ ...actuales, [name]: '' }))
  }, [])

  const asignarCampo = useCallback((nombre, valor) => {
    setValores((actuales) => ({ ...actuales, [nombre]: valor }))
    setErrores((actuales) => ({ ...actuales, [nombre]: '' }))
  }, [])

  const validar = useCallback(() => {
    const siguientesErrores = {}

    Object.entries(reglas).forEach(([nombre, regla]) => {
      const valor = String(valores[nombre] ?? '').trim()

      if (regla.required && !valor) {
        siguientesErrores[nombre] = regla.requiredMessage ?? 'Este campo es obligatorio.'
      } else if (regla.email && valor && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)) {
        siguientesErrores[nombre] = 'Ingresa un correo electrónico válido.'
      } else if (regla.minLength && valor.length < regla.minLength) {
        siguientesErrores[nombre] = `Escribe al menos ${regla.minLength} caracteres.`
      }
    })

    setErrores(siguientesErrores)
    return Object.keys(siguientesErrores).length === 0
  }, [reglas, valores])

  const reiniciar = useCallback((siguientesValores = valoresIniciales) => {
    setValores(siguientesValores)
    setErrores({})
  }, [valoresIniciales])

  return {
    valores,
    errores,
    manejarCambio,
    asignarCampo,
    validar,
    reiniciar,
    values: valores,
    errors: errores,
    handleChange: manejarCambio,
    setFieldValue: asignarCampo,
    validate: validar,
    reset: reiniciar,
  }
}

export { useFormulario, useFormulario as useForm }
