export const roles = {
  admin: 'admin',
  projectManager: 'project_manager',
  collaborator: 'collaborator',
  client: 'client',
}

const aliasRoles = {
  admin: roles.admin,
  administrador: roles.admin,
  administradora: roles.admin,
  project_manager: roles.projectManager,
  'project manager': roles.projectManager,
  pm: roles.projectManager,
  colaborador: roles.collaborator,
  colaboradora: roles.collaborator,
  collaborator: roles.collaborator,
  cliente: roles.client,
  client: roles.client,
}

export const normalizarRol = (rol) => {
  const valor = typeof rol === 'object' && rol !== null
    ? rol.name ?? rol.nombre ?? rol.slug
    : rol

  if (typeof valor !== 'string') return null

  const normalizado = valor
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

  return aliasRoles[normalizado] ?? null
}

export const etiquetasRol = {
  [roles.admin]: 'Administrador',
  [roles.projectManager]: 'Gerente de Proyecto',
  [roles.collaborator]: 'Colaborador',
  [roles.client]: 'Cliente',
}

export const obtenerRutaInicioRol = (rol) => {
  const rolNormalizado = normalizarRol(rol)

  const rutasInicio = {
    [roles.admin]: '/admin',
    [roles.projectManager]: '/pm',
    [roles.collaborator]: '/colaborador',
    [roles.client]: '/cliente',
  }

  return rutasInicio[rolNormalizado] ?? '/iniciar-sesion'
}

export {
  etiquetasRol as roleLabels,
  normalizarRol as normalizeRole,
  obtenerRutaInicioRol as getRoleHomePath,
}
