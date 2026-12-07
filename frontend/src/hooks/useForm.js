import { useState } from 'react'

const useForm = (initialValues, rules = {}) => {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})

  const handleChange = (event) => {
    const { name, type, value, files } = event.target
    const nextValue = type === 'file' ? files?.[0] ?? null : value

    setValues((currentValues) => ({ ...currentValues, [name]: nextValue }))
    setErrors((currentErrors) => ({ ...currentErrors, [name]: '' }))
  }

  const setFieldValue = (name, value) => {
    setValues((currentValues) => ({ ...currentValues, [name]: value }))
    setErrors((currentErrors) => ({ ...currentErrors, [name]: '' }))
  }

  const validate = () => {
    const nextErrors = {}

    Object.entries(rules).forEach(([name, rule]) => {
      const value = String(values[name] ?? '').trim()

      if (rule.required && !value) {
        nextErrors[name] = rule.requiredMessage ?? 'Este campo es obligatorio.'
      } else if (rule.email && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        nextErrors[name] = 'Ingresa un correo electrónico válido.'
      } else if (rule.minLength && value.length < rule.minLength) {
        nextErrors[name] = `Escribe al menos ${rule.minLength} caracteres.`
      }
    })

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const reset = (nextValues = initialValues) => {
    setValues(nextValues)
    setErrors({})
  }

  return { values, errors, handleChange, setFieldValue, validate, reset }
}

export { useForm }
