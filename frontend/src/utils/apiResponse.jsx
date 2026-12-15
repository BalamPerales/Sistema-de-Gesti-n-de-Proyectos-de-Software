const unwrapApiResponse = (response) => response?.data ?? response

const toApiCollection = (response) => {
  const result = unwrapApiResponse(response)
  if (Array.isArray(result)) return result
  if (Array.isArray(result?.data)) return result.data
  if (Array.isArray(result?.proyectos)) return result.proyectos
  if (Array.isArray(result?.usuarios?.data)) return result.usuarios.data
  if (Array.isArray(result?.usuarios)) return result.usuarios
  if (Array.isArray(result?.entregables)) return result.entregables
  if (Array.isArray(result?.solicitudes)) return result.solicitudes
  if (Array.isArray(result?.revisiones)) return result.revisiones
  return []
}

export { toApiCollection, unwrapApiResponse }
