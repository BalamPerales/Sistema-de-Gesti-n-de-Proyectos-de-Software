const desempaquetarRespuesta = (respuesta) => respuesta?.data ?? respuesta

const aColeccionApi = (respuesta) => {
  const resultado = desempaquetarRespuesta(respuesta)
  if (Array.isArray(resultado)) return resultado
  if (Array.isArray(resultado?.data)) return resultado.data
  return []
}

export {
  aColeccionApi,
  desempaquetarRespuesta,
  aColeccionApi as toApiCollection,
  desempaquetarRespuesta as unwrapApiResponse,
}
