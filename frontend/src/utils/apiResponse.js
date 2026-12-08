const unwrapApiResponse = (response) => response?.data ?? response

const toApiCollection = (response) => {
  const result = unwrapApiResponse(response)
  if (Array.isArray(result)) return result
  if (Array.isArray(result?.data)) return result.data
  return []
}

export { toApiCollection, unwrapApiResponse }
