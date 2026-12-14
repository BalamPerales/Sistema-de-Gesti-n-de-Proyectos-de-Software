import { roleLabels, roles } from './roles.js'

const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60_000).toISOString()

const users = [
  { id: 'usr-1001', name: 'Ana Torres', email: 'ana.torres@sgp.mx', role: roles.admin, status: 'active', lastActiveAt: minutesAgo(12) },
  { id: 'usr-1002', name: 'Carlos Medina', email: 'carlos.medina@sgp.mx', role: roles.projectManager, status: 'active', lastActiveAt: minutesAgo(24) },
  { id: 'usr-1003', name: 'Lucía Herrera', email: 'lucia.herrera@sgp.mx', role: roles.projectManager, status: 'active', lastActiveAt: minutesAgo(48) },
  { id: 'usr-1004', name: 'Diego Ríos', email: 'diego.rios@sgp.mx', role: roles.collaborator, status: 'active', lastActiveAt: minutesAgo(87) },
  { id: 'usr-1005', name: 'Mariana Cruz', email: 'mariana.cruz@sgp.mx', role: roles.collaborator, status: 'active', lastActiveAt: minutesAgo(160) },
  { id: 'usr-1006', name: 'Grupo Horizonte', email: 'proyectos@horizonte.mx', role: roles.client, status: 'active', lastActiveAt: minutesAgo(310) },
  { id: 'usr-1007', name: 'Roberto Silva', email: 'roberto.silva@sgp.mx', role: roles.collaborator, status: 'inactive', lastActiveAt: minutesAgo(60 * 24 * 5) },
  { id: 'usr-1008', name: 'Elena Pardo', email: 'elena.pardo@sgp.mx', role: roles.client, status: 'inactive', lastActiveAt: minutesAgo(60 * 24 * 9) },
]

const projects = [
  { id: 'prj-201', name: 'Plataforma SGP', status: 'En Curso', manager: 'Carlos Medina', progress: 72, budget: 480000, updatedAt: minutesAgo(36) },
  { id: 'prj-202', name: 'Portal de Clientes', status: 'En Curso', manager: 'Lucía Herrera', progress: 58, budget: 325000, updatedAt: minutesAgo(180) },
  { id: 'prj-203', name: 'App de Seguimiento', status: 'Planeación', manager: 'Carlos Medina', progress: 18, budget: 210000, updatedAt: minutesAgo(60 * 22) },
  { id: 'prj-204', name: 'Modernización de API', status: 'En Revisión', manager: 'Lucía Herrera', progress: 91, budget: 390000, updatedAt: minutesAgo(60 * 31) },
  { id: 'prj-205', name: 'Migración de Datos', status: 'Completado', manager: 'Carlos Medina', progress: 100, budget: 165000, updatedAt: minutesAgo(60 * 24 * 2) },
]

const cancellationRequests = [
  { id: 'can-301', projectId: 'prj-203', projectName: 'App de Seguimiento', requestedBy: 'Grupo Horizonte', reason: 'Cambio en las prioridades del área comercial; solicitamos detener el proyecto antes de iniciar desarrollo.', status: 'pending', requestedAt: minutesAgo(60 * 3) },
  { id: 'can-302', projectId: 'prj-202', projectName: 'Portal de Clientes', requestedBy: 'Grupo Horizonte', reason: 'Revisión del alcance y costos por una reorganización del presupuesto anual.', status: 'pending', requestedAt: minutesAgo(60 * 19) },
  { id: 'can-303', projectId: 'prj-204', projectName: 'Modernización de API', requestedBy: 'Finanzas Norte', reason: 'El proyecto se reemplazará por una iniciativa corporativa consolidada.', status: 'pending', requestedAt: minutesAgo(60 * 24 * 2) },
]

let auditSequence = 0
const auditLog = [
  { id: 'aud-401', user: 'Carlos Medina', role: roleLabels[roles.projectManager], action: 'Actualizó el avance del proyecto', project: 'Plataforma SGP', previousValue: '68%', newValue: '72%', createdAt: minutesAgo(15) },
  { id: 'aud-402', user: 'Ana Torres', role: roleLabels[roles.admin], action: 'Actualizó el rol de usuario', project: '—', previousValue: 'Colaborador', newValue: 'Project Manager', createdAt: minutesAgo(55) },
  { id: 'aud-403', user: 'Lucía Herrera', role: roleLabels[roles.projectManager], action: 'Envió una solicitud de cancelación', project: 'Portal de Clientes', previousValue: 'Activo', newValue: 'Pendiente de revisión', createdAt: minutesAgo(60 * 2) },
  { id: 'aud-404', user: 'Diego Ríos', role: roleLabels[roles.collaborator], action: 'Registró horas de trabajo', project: 'Plataforma SGP', previousValue: 'Sin registro', newValue: '6 horas', createdAt: minutesAgo(60 * 5) },
  { id: 'aud-405', user: 'Ana Torres', role: roleLabels[roles.admin], action: 'Creó un proyecto', project: 'Modernización de API', previousValue: '—', newValue: 'En Planeación', createdAt: minutesAgo(60 * 24) },
  { id: 'aud-406', user: 'Mariana Cruz', role: roleLabels[roles.collaborator], action: 'Entregó evidencia', project: 'Portal de Clientes', previousValue: 'En proceso', newValue: 'En revisión', createdAt: minutesAgo(60 * 31) },
  { id: 'aud-407', user: 'Ana Torres', role: roleLabels[roles.admin], action: 'Desactivó una cuenta', project: '—', previousValue: 'Activo', newValue: 'Inactivo', createdAt: minutesAgo(60 * 48) },
  { id: 'aud-408', user: 'Carlos Medina', role: roleLabels[roles.projectManager], action: 'Actualizó presupuesto', project: 'App de Seguimiento', previousValue: '$195,000', newValue: '$210,000', createdAt: minutesAgo(60 * 72) },
  { id: 'aud-409', user: 'Grupo Horizonte', role: roleLabels[roles.client], action: 'Aprobó un entregable', project: 'Migración de Datos', previousValue: 'En revisión', newValue: 'Aprobado', createdAt: minutesAgo(60 * 120) },
]

const clone = (value) => JSON.parse(JSON.stringify(value))

const createError = (message, status = 422) => {
  const error = new Error(message)
  error.status = status
  return error
}

const createAuditEntry = ({ actor, action, project = '—', previousValue, newValue }) => {
  auditSequence += 1
  const entry = {
    id: `aud-demo-${auditSequence}`,
    user: actor?.name ?? 'Administrador',
    role: actor?.role ?? roleLabels[roles.admin],
    action,
    project,
    previousValue: previousValue ?? '—',
    newValue: newValue ?? '—',
    createdAt: new Date().toISOString(),
  }
  auditLog.unshift(entry)
  return entry
}

const getDashboardSummary = () => ({
  totalProjects: projects.length,
  activeUsers: users.filter((user) => user.status === 'active').length,
  pendingCancellations: cancellationRequests.filter((request) => request.status === 'pending').length,
  auditEntries: auditLog.length,
})

const getWeeklyActivity = () => {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setDate(date.getDate() - (6 - index))
    const day = date.toISOString().slice(0, 10)
    const label = new Intl.DateTimeFormat('es-MX', { weekday: 'short', timeZone: 'UTC' }).format(date)
    const count = auditLog.filter((entry) => entry.createdAt.slice(0, 10) === day).length
    return { day: label.replace('.', ''), date: day, count }
  })

  return days
}

const getRoleDistribution = () => {
  const activeUsers = users.filter((user) => user.status === 'active')
  const total = activeUsers.length

  return Object.values(roles).map((role) => {
    const count = activeUsers.filter((user) => user.role === role).length
    return {
      role,
      label: roleLabels[role],
      count,
      percentage: total ? Math.round((count / total) * 100) : 0,
    }
  })
}

const getDashboard = () => ({
  summary: getDashboardSummary(),
  weeklyActivity: getWeeklyActivity(),
  roleDistribution: getRoleDistribution(),
  recentActivity: clone(auditLog.slice(0, 8)),
})

const handleUserRequest = (method, path, body) => {
  const match = path.match(/^\/admin\/users(?:\/([^/]+))?$/)
  if (!match) return { handled: false }

  const [, id] = match
  if (method === 'GET' && !id) return { handled: true, data: clone(users) }

  if (method === 'POST' && !id) {
    const email = String(body?.email ?? '').trim().toLowerCase()
    const name = String(body?.name ?? '').trim()
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !Object.values(roles).includes(body?.role)) {
      throw createError('Completa nombre, correo y selecciona un rol válido.')
    }
    if (users.some((user) => user.email.toLowerCase() === email)) {
      throw createError('Ya existe una cuenta con ese correo.')
    }

    const user = {
      id: `usr-demo-${users.length + 1}`,
      name,
      email,
      role: body.role,
      status: body.status === 'inactive' ? 'inactive' : 'active',
      lastActiveAt: new Date().toISOString(),
    }
    users.unshift(user)
    createAuditEntry({
      actor: body.auditActor,
      action: 'Creó una cuenta de usuario',
      previousValue: '—',
      newValue: `${name} · ${roleLabels[user.role] ?? user.role}`,
    })
    return { handled: true, data: clone(user) }
  }

  if ((method === 'PATCH' || method === 'PUT') && id) {
    const userIndex = users.findIndex((user) => user.id === id)
    if (userIndex < 0) throw createError('No se encontró el usuario solicitado.', 404)

    const currentUser = users[userIndex]
    const email = String(body?.email ?? currentUser.email).trim().toLowerCase()
    const name = String(body?.name ?? currentUser.name).trim()
    const role = body?.role ?? currentUser.role
    const status = body?.status ?? currentUser.status

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw createError('Ingresa un nombre y un correo electrónico válido.')
    }
    if (!Object.values(roles).includes(role)) throw createError('Selecciona un rol válido.')
    if (!['active', 'inactive'].includes(status)) throw createError('Selecciona un estado válido.')
    if (users.some((user) => user.id !== id && user.email.toLowerCase() === email)) {
      throw createError('Ya existe una cuenta con ese correo.')
    }

    const updatedUser = { ...currentUser, name, email, role, status }
    users[userIndex] = updatedUser
    const changes = []

    if (body?.role && body.role !== currentUser.role) {
      changes.push(`rol: ${roleLabels[currentUser.role]} → ${roleLabels[body.role]}`)
    }
    if (body?.status && body.status !== currentUser.status) {
      changes.push(`estado: ${currentUser.status} → ${body.status}`)
    }
    if (body?.name && body.name !== currentUser.name) {
      changes.push(`nombre: ${currentUser.name} → ${body.name}`)
    }

    if (changes.length) {
      createAuditEntry({
        actor: body.auditActor,
        action: 'Actualizó una cuenta de usuario',
        previousValue: `${currentUser.name} · ${roleLabels[currentUser.role]} · ${currentUser.status}`,
        newValue: `${updatedUser.name} · ${roleLabels[updatedUser.role] ?? updatedUser.role} · ${updatedUser.status}`,
      })
    }

    return { handled: true, data: clone(updatedUser) }
  }

  return { handled: false }
}

const handleCancellationRequest = (method, path, body) => {
  const match = path.match(/^\/admin\/cancellations\/([^/]+)$/)
  if (!match) return { handled: false }

  const [, id] = match
  if (method !== 'PATCH' && method !== 'PUT') return { handled: false }

  const requestIndex = cancellationRequests.findIndex((request) => request.id === id)
  if (requestIndex < 0) throw createError('No se encontró la solicitud de cancelación.', 404)

  const currentRequest = cancellationRequests[requestIndex]
  const status = body?.status
  const reason = String(body?.decisionReason ?? '').trim()
  if (!['approved', 'rejected'].includes(status)) throw createError('Selecciona una decisión válida.')
  if (!reason) throw createError('El motivo de la decisión es obligatorio.')

  const updatedRequest = {
    ...currentRequest,
    status,
    decisionReason: reason,
    reviewedAt: new Date().toISOString(),
  }
  cancellationRequests[requestIndex] = updatedRequest
  createAuditEntry({
    actor: body.auditActor,
    action: status === 'approved' ? 'Aprobó una solicitud de cancelación' : 'Rechazó una solicitud de cancelación',
    project: currentRequest.projectName,
    previousValue: 'Pendiente',
    newValue: `${status === 'approved' ? 'Aprobada' : 'Rechazada'} · ${reason}`,
  })

  return { handled: true, data: clone(updatedRequest) }
}

const handleAdminFallback = (method, path, body) => {
  const route = path.split('?')[0]
  if (method === 'GET' && route === '/admin/dashboard') return { handled: true, data: getDashboard() }
  if (method === 'GET' && route === '/admin/projects') return { handled: true, data: clone(projects) }
  if (method === 'GET' && route === '/admin/cancellations') {
    return { handled: true, data: clone(cancellationRequests) }
  }
  if (method === 'GET' && route === '/admin/audit') return { handled: true, data: clone(auditLog) }

  const userResult = handleUserRequest(method, route, body)
  if (userResult.handled) return userResult

  const cancellationResult = handleCancellationRequest(method, route, body)
  if (cancellationResult.handled) return cancellationResult

  return { handled: false }
}

export { handleAdminFallback, handleAdminFallback as manejarRespaldoAdmin }
