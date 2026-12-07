export const roles = {
  admin: 'admin',
  projectManager: 'project_manager',
  collaborator: 'collaborator',
  client: 'client',
}

const roleAliases = {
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

export const normalizeRole = (role) => {
  const value = typeof role === 'object' && role !== null
    ? role.name ?? role.nombre ?? role.slug
    : role

  if (typeof value !== 'string') return null

  const normalized = value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

  return roleAliases[normalized] ?? null
}

export const roleLabels = {
  [roles.admin]: 'Administrador',
  [roles.projectManager]: 'Project Manager',
  [roles.collaborator]: 'Colaborador',
  [roles.client]: 'Cliente',
}

export const getRoleHomePath = (role) => {
  const normalizedRole = normalizeRole(role)

  const homePaths = {
    [roles.admin]: '/admin',
    [roles.projectManager]: '/pm',
    [roles.collaborator]: '/colaborador',
    [roles.client]: '/cliente',
  }

  return homePaths[normalizedRole] ?? '/login'
}
