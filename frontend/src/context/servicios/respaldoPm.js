const projects = [
  {
    id: 'prj-201',
    name: 'Plataforma SGP',
    status: 'En Curso',
    manager: 'Carlos Medina',
    client: 'Grupo Roldán',
    startDate: '2026-10-01',
    estimatedEndDate: '2027-01-31',
    scope: 'Diseño, desarrollo y puesta en marcha de la plataforma de gestión de proyectos, seguimiento de entregables y control económico.',
    architecture: 'Microservicios',
    stack: ['React', 'Node.js', 'PostgreSQL'],
    repository: 'https://github.com/grupo-roldan/plataforma-sgp',
    environments: ['AWS · Desarrollo', 'AWS · Staging', 'AWS · Producción'],
    technicalDocuments: [
      { id: 'doc-2011', name: 'Especificación de requerimientos v2.1.2', type: 'PDF', href: '' },
      { id: 'doc-2012', name: 'Diagrama de arquitectura', type: 'Enlace', href: '' },
      { id: 'doc-2013', name: 'Manual técnico de API', type: 'Documento', href: '' },
      { id: 'doc-2014', name: 'Acta de reunión de Kick-off', type: 'Google Doc', href: '' },
    ],
    progress: 72,
    budget: 480000,
    estimatedHours: 520,
    durationMonths: 4,
    elapsedMonths: 2,
  },
  {
    id: 'prj-202',
    name: 'Portal de Clientes',
    status: 'En Curso',
    manager: 'Lucía Herrera',
    client: 'Norte Digital',
    startDate: '2026-11-01',
    estimatedEndDate: '2027-02-01',
    scope: 'Portal de autoservicio para consulta de proyectos, aprobaciones y facturación.',
    architecture: 'Aplicación web modular',
    stack: ['React', 'Laravel', 'MariaDB'],
    repository: 'https://github.com/norte-digital/portal-clientes',
    environments: ['AWS · Desarrollo', 'AWS · Producción'],
    technicalDocuments: [],
    progress: 58,
    budget: 325000,
    estimatedHours: 360,
    durationMonths: 3,
    elapsedMonths: 1,
  },
  {
    id: 'prj-203',
    name: 'App de Seguimiento',
    status: 'Planeación',
    manager: 'Carlos Medina',
    client: 'Grupo Roldán',
    startDate: '2027-01-05',
    estimatedEndDate: '2027-04-05',
    scope: 'Aplicación móvil para consultar avances y notificaciones de proyecto.',
    architecture: 'Aplicación móvil',
    stack: ['React Native', 'Node.js', 'PostgreSQL'],
    repository: '',
    environments: ['AWS · Desarrollo'],
    technicalDocuments: [],
    progress: 18,
    budget: 210000,
    estimatedHours: 280,
    durationMonths: 3,
    elapsedMonths: 0,
  },
]

const teams = {
  'prj-201': [
    { id: 'mem-2011', name: 'Diego Ríos', profile: 'Desarrollador Frontend', commercialRateMxn: 850, internalRateMxn: 430, estimatedHours: 170 },
    { id: 'mem-2012', name: 'Mariana Cruz', profile: 'Desarrolladora Backend', commercialRateMxn: 920, internalRateMxn: 470, estimatedHours: 210 },
    { id: 'mem-2013', name: 'Jorge Salas', profile: 'Diseñador UX/UI', commercialRateMxn: 780, internalRateMxn: 390, estimatedHours: 140 },
  ],
  'prj-202': [
    { id: 'mem-2021', name: 'Diego Ríos', profile: 'Desarrollador Frontend', commercialRateMxn: 850, internalRateMxn: 430, estimatedHours: 190 },
    { id: 'mem-2022', name: 'Mariana Cruz', profile: 'Desarrolladora Backend', commercialRateMxn: 920, internalRateMxn: 470, estimatedHours: 170 },
  ],
  'prj-203': [
    { id: 'mem-2031', name: 'Jorge Salas', profile: 'Diseñador UX/UI', commercialRateMxn: 780, internalRateMxn: 390, estimatedHours: 100 },
    { id: 'mem-2032', name: 'Diego Ríos', profile: 'Desarrollador Frontend', commercialRateMxn: 850, internalRateMxn: 430, estimatedHours: 180 },
  ],
}

const deliverables = {
  'prj-201': [
    { id: 'del-2011', title: 'Arquitectura de navegación', responsibleId: 'mem-2013', dueDate: '2026-12-10', acceptanceCriteria: 'Flujos principales aprobados por producto y prototipo navegable.', status: 'approved', estimatedHours: 48, progress: 100 },
    { id: 'del-2012', title: 'Autenticación y perfiles', responsibleId: 'mem-2012', dueDate: '2026-12-15', acceptanceCriteria: 'Inicio de sesión, roles y permisos cubiertos por pruebas.', status: 'in_progress', estimatedHours: 120, progress: 65 },
    { id: 'del-2013', title: 'Panel administrativo', responsibleId: 'mem-2011', dueDate: '2026-12-18', acceptanceCriteria: 'Indicadores, tablas y filtros responsive.', status: 'pending', estimatedHours: 160, progress: 15 },
    { id: 'del-2014', title: 'Diseño de estados vacíos', responsibleId: 'mem-2013', dueDate: '2026-12-08', acceptanceCriteria: 'Estados vacíos incluyen acciones y guía contextual.', status: 'returned', estimatedHours: 32, progress: 35 },
  ],
  'prj-202': [
    { id: 'del-2021', title: 'Flujo de registro', responsibleId: 'mem-2021', dueDate: '2026-12-14', acceptanceCriteria: 'Validación de datos y recuperación de contraseña.', status: 'in_progress', estimatedHours: 100, progress: 58 },
    { id: 'del-2022', title: 'API de facturación', responsibleId: 'mem-2022', dueDate: '2026-12-21', acceptanceCriteria: 'Emisión y consulta de facturas con errores documentados.', status: 'pending', estimatedHours: 130, progress: 10 },
  ],
  'prj-203': [
    { id: 'del-2031', title: 'Mapa de experiencia', responsibleId: 'mem-2031', dueDate: '2026-12-20', acceptanceCriteria: 'Flujos de seguimiento y notificación revisados.', status: 'pending', estimatedHours: 100, progress: 18 },
    { id: 'del-2032', title: 'Prototipo móvil', responsibleId: 'mem-2032', dueDate: '2026-12-28', acceptanceCriteria: 'Prototipo mobile-first con estados de entrega.', status: 'pending', estimatedHours: 180, progress: 0 },
  ],
}

const hours = {
  'prj-201': [
    { id: 'hrs-2011', memberId: 'mem-2011', task: 'Componentes de navegación', date: '2026-12-07', hours: 6, progress: 75, status: 'approved', note: 'Menú responsive listo para pruebas.' },
    { id: 'hrs-2012', memberId: 'mem-2012', task: 'Autenticación API', date: '2026-12-07', hours: 7, progress: 60, status: 'pending', note: 'Integración de endpoints de acceso.' },
    { id: 'hrs-2013', memberId: 'mem-2013', task: 'Revisión de prototipos', date: '2026-12-06', hours: 4, progress: 100, status: 'approved', note: 'Se incorporaron comentarios de producto.' },
    { id: 'hrs-2014', memberId: 'mem-2011', task: 'Estados vacíos', date: '2026-12-05', hours: 5, progress: 35, status: 'returned', note: 'Falta documentar la acción principal.' },
    { id: 'hrs-2015', memberId: 'mem-2012', task: 'Pruebas de permisos', date: '2026-12-04', hours: 6, progress: 40, status: 'pending', note: 'Cobertura inicial de perfiles.' },
  ],
  'prj-202': [
    { id: 'hrs-2021', memberId: 'mem-2021', task: 'Formulario de registro', date: '2026-12-07', hours: 5, progress: 58, status: 'pending', note: 'Validaciones de correo y contraseña.' },
    { id: 'hrs-2022', memberId: 'mem-2022', task: 'Consulta de facturas', date: '2026-12-06', hours: 6, progress: 30, status: 'approved', note: 'Contrato de respuesta documentado.' },
  ],
  'prj-203': [
    { id: 'hrs-2031', memberId: 'mem-2031', task: 'Mapa de experiencia', date: '2026-12-07', hours: 4, progress: 18, status: 'pending', note: 'Entrevistas iniciales con usuarios.' },
  ],
}

const technologyCosts = {
  'prj-201': [
    { id: 'tech-2011', name: 'Infraestructura cloud', amountMxn: 6800, frequency: 'monthly', months: 4 },
    { id: 'tech-2012', name: 'Certificado y dominio', amountMxn: 2400, frequency: 'one_time', months: 1 },
  ],
  'prj-202': [
    { id: 'tech-2021', name: 'Servicio de correo', amountMxn: 1900, frequency: 'monthly', months: 3 },
    { id: 'tech-2022', name: 'Licencia de diseño', amountMxn: 3600, frequency: 'one_time', months: 1 },
  ],
  'prj-203': [
    { id: 'tech-2031', name: 'Servicios de mapas', amountMxn: 1200, frequency: 'monthly', months: 3 },
  ],
}

const modifications = {
  'prj-201': [
    { id: 'chg-2011', type: 'Alcance', requester: 'Carlos Medina', summary: 'Agregar exportación de actividad a Excel.', impactDays: 3, budgetImpactMxn: 18600, status: 'pending', requestedAt: '2026-12-08T16:30:00.000Z' },
    { id: 'chg-2012', type: 'Tiempo', requester: 'Mariana Cruz', summary: 'Ajustar fecha de integración de autenticación.', impactDays: 2, budgetImpactMxn: 0, status: 'approved', requestedAt: '2026-12-07T13:15:00.000Z' },
  ],
  'prj-202': [
    { id: 'chg-2021', type: 'Costo', requester: 'Lucía Herrera', summary: 'Incorporar proveedor adicional para facturación.', impactDays: 5, budgetImpactMxn: 24500, status: 'pending', requestedAt: '2026-12-08T11:00:00.000Z' },
  ],
  'prj-203': [],
}

const economyScenarios = []
let idSequence = 0

const clone = (value) => JSON.parse(JSON.stringify(value))

const createError = (message, status = 422) => {
  const error = new Error(message)
  error.status = status
  return error
}

const getProjectId = (path, body) => (
  new URLSearchParams(path.split('?')[1] ?? '').get('projectId')
  ?? body?.projectId
)

const requireProjectId = (projectId) => {
  if (!projects.some((project) => project.id === projectId)) {
    throw createError('Selecciona un proyecto válido para continuar.', 404)
  }
  return projectId
}

const ensureProjectOpen = (projectId) => {
  const project = projects.find((item) => item.id === projectId)
  if (project?.status === 'Cerrado') {
    throw createError('El proyecto está cerrado y no admite modificaciones.', 409)
  }
}

const getProjectSummary = (projectId) => {
  const project = projects.find((item) => item.id === projectId)
  const projectTeam = teams[projectId] ?? []
  const memberById = Object.fromEntries(projectTeam.map((member) => [member.id, member]))
  const projectHours = hours[projectId] ?? []
  const approvedHours = projectHours
    .filter((entry) => entry.status === 'approved')
    .reduce((total, entry) => total + Number(entry.hours || 0), 0)
  const budgetExercised = projectHours
    .filter((entry) => entry.status === 'approved')
    .reduce((total, entry) => {
      const rate = memberById[entry.memberId]?.internalRateMxn ?? 0
      return total + Number(entry.hours || 0) * rate
    }, 0)
    + (technologyCosts[projectId] ?? []).reduce((total, cost) => (
      total + Number(cost.amountMxn || 0) * (cost.frequency === 'monthly' ? project.elapsedMonths : 1)
    ), 0)
  const projectDeliverables = deliverables[projectId] ?? []
  const totalEstimatedHours = projectDeliverables.reduce((total, item) => total + Number(item.estimatedHours || 0), 0)
  const weightedProgress = totalEstimatedHours
    ? projectDeliverables.reduce((total, item) => (
      total + Number(item.progress || 0) * Number(item.estimatedHours || 0)
    ), 0) / totalEstimatedHours
    : 0

  return {
    project: clone(project),
    progress: Math.round(weightedProgress),
    hoursConsumed: approvedHours,
    hoursEstimated: project.estimatedHours,
    budgetExercised,
    budget: project.budget,
    deliverablesPending: projectDeliverables.filter((item) => item.status !== 'approved').length,
    teamCount: projectTeam.length,
    hoursPending: projectHours
      .filter((entry) => entry.status === 'pending')
      .reduce((total, entry) => total + Number(entry.hours || 0), 0),
  }
}

const getProjectReportData = (projectId) => {
  const summary = getProjectSummary(projectId)
  const projectDeliverables = deliverables[projectId] ?? []
  const projectHours = hours[projectId] ?? []
  const projectModifications = modifications[projectId] ?? []
  const closureReadiness = [
    {
      id: 'deliverables',
      label: 'Todos los entregables están aprobados',
      complete: projectDeliverables.length > 0
        && projectDeliverables.every((item) => item.status === 'approved'),
      detail: `${projectDeliverables.filter((item) => item.status === 'approved').length} de ${projectDeliverables.length} aprobados`,
    },
    {
      id: 'hours',
      label: 'Las horas están conciliadas',
      complete: projectHours.every((entry) => entry.status === 'approved'),
      detail: `${projectHours.filter((entry) => entry.status !== 'approved').length} registros por validar o corregir`,
    },
    {
      id: 'budget',
      label: 'El presupuesto está dentro del monto autorizado',
      complete: Number(summary.budget) > 0 && summary.budgetExercised <= summary.budget,
      detail: `${summary.budgetExercised <= summary.budget ? 'Disponible' : 'Excedido'} · ${summary.budget > 0
        ? `${Math.max(0, ((summary.budget - summary.budgetExercised) / summary.budget) * 100).toFixed(1)}% restante`
        : 'Sin presupuesto autorizado'}`,
    },
    {
      id: 'modifications',
      label: 'No hay modificaciones pendientes',
      complete: !projectModifications.some((item) => item.status === 'pending'),
      detail: `${projectModifications.filter((item) => item.status === 'pending').length} solicitudes pendientes`,
    },
  ]

  return {
    ...summary,
    team: clone(teams[projectId] ?? []),
    deliverables: clone(projectDeliverables),
    hours: clone(projectHours),
    modifications: clone(projectModifications),
    closureReadiness,
  }
}

const handleProjectClosure = (method, path, body) => {
  const match = path.split('?')[0].match(/^\/pm\/projects\/([^/]+)\/close$/)
  if (!match) return { handled: false }
  if (method !== 'POST') return { handled: false }

  const projectId = requireProjectId(match[1])
  const project = projects.find((item) => item.id === projectId)
  if (project.status === 'Cerrado') {
    throw createError('El proyecto ya está cerrado.', 409)
  }
  if (!String(body?.password ?? '').trim()) {
    throw createError('La contraseña es obligatoria para confirmar el cierre.')
  }

  const reportData = getProjectReportData(projectId)
  const incompleteItems = reportData.closureReadiness.filter((item) => !item.complete)
  if (incompleteItems.length) {
    throw createError(`No se puede cerrar el proyecto: ${incompleteItems.map((item) => item.label).join('; ')}.`, 409)
  }

  project.status = 'Cerrado'
  project.closedAt = new Date().toISOString()
  project.closedBy = String(body?.closedBy ?? '').trim() || 'Project Manager'
  project.closureSummary = String(body?.closureSummary ?? '').trim()
  return { handled: true, data: { project: clone(project) } }
}

const handleTeamRequest = (method, path, body) => {
  const route = path.split('?')[0]
  const match = route.match(/^\/pm\/team(?:\/([^/]+))?$/)
  if (!match) return { handled: false }
  const [, memberId] = match
  const projectId = requireProjectId(getProjectId(path, body))
  if (method !== 'GET') ensureProjectOpen(projectId)
  const projectTeam = teams[projectId] ?? (teams[projectId] = [])

  if (method === 'GET' && !memberId) return { handled: true, data: clone(projectTeam) }
  if (method === 'POST' && !memberId) {
    const name = String(body?.name ?? '').trim()
    const profile = String(body?.profile ?? '').trim()
    const commercialRateMxn = Number(body?.commercialRateMxn)
    const internalRateMxn = Number(body?.internalRateMxn)
    if (!name || !profile || !Number.isFinite(commercialRateMxn) || commercialRateMxn <= 0
      || !Number.isFinite(internalRateMxn) || internalRateMxn <= 0) {
      throw createError('Completa nombre, perfil y tarifas válidas.')
    }

    const member = {
      id: `mem-demo-${++idSequence}`,
      name,
      profile,
      commercialRateMxn,
      internalRateMxn,
      estimatedHours: Number(body?.estimatedHours) || 0,
    }
    projectTeam.push(member)
    return { handled: true, data: clone(member) }
  }

  if ((method === 'PATCH' || method === 'PUT') && memberId) {
    const memberIndex = projectTeam.findIndex((member) => member.id === memberId)
    if (memberIndex < 0) throw createError('No se encontró el integrante del equipo.', 404)
    const currentMember = projectTeam[memberIndex]
    const updatedMember = {
      ...currentMember,
      name: String(body?.name ?? currentMember.name).trim(),
      profile: String(body?.profile ?? currentMember.profile).trim(),
      commercialRateMxn: Number(body?.commercialRateMxn ?? currentMember.commercialRateMxn),
      internalRateMxn: Number(body?.internalRateMxn ?? currentMember.internalRateMxn),
      estimatedHours: Number(body?.estimatedHours ?? currentMember.estimatedHours),
    }
    if (!updatedMember.name || !updatedMember.profile
      || !Number.isFinite(updatedMember.commercialRateMxn) || updatedMember.commercialRateMxn <= 0
      || !Number.isFinite(updatedMember.internalRateMxn) || updatedMember.internalRateMxn <= 0) {
      throw createError('El perfil y las tarifas deben ser válidos.')
    }
    projectTeam[memberIndex] = updatedMember
    return { handled: true, data: clone(updatedMember) }
  }

  return { handled: false }
}

const handleDeliverableRequest = (method, path, body) => {
  const route = path.split('?')[0]
  const match = route.match(/^\/pm\/deliverables(?:\/([^/]+))?$/)
  if (!match) return { handled: false }
  const [, id] = match
  const projectId = requireProjectId(getProjectId(path, body))
  if (method !== 'GET') ensureProjectOpen(projectId)
  const list = deliverables[projectId] ?? (deliverables[projectId] = [])

  if (method === 'GET' && !id) return { handled: true, data: clone(list) }
  if (method === 'POST' && !id) {
    const title = String(body?.title ?? '').trim()
    const acceptanceCriteria = String(body?.acceptanceCriteria ?? '').trim()
    if (!title || !acceptanceCriteria || !body?.dueDate) {
      throw createError('Completa el entregable, los criterios de aceptación y la fecha límite.')
    }
    const item = {
      id: `del-demo-${++idSequence}`,
      projectId,
      title,
      responsibleId: body.responsibleId || '',
      dueDate: body.dueDate,
      acceptanceCriteria,
      status: body.status || 'pending',
      estimatedHours: Number(body.estimatedHours) || 0,
      progress: Number(body.progress) || 0,
    }
    if (item.estimatedHours < 0 || item.progress < 0 || item.progress > 100) {
      throw createError('Las horas estimadas y el progreso deben estar dentro de rangos válidos.')
    }
    list.unshift(item)
    return { handled: true, data: clone(item) }
  }

  if ((method === 'PATCH' || method === 'PUT') && id) {
    const index = list.findIndex((item) => item.id === id)
    if (index < 0) throw createError('No se encontró el entregable.', 404)
    const currentItem = list[index]
    const updatedItem = {
      ...currentItem,
      ...body,
      projectId,
      estimatedHours: Number(body?.estimatedHours ?? currentItem.estimatedHours) || 0,
      progress: Number(body?.progress ?? currentItem.progress) || 0,
    }
    if (!updatedItem.title || !updatedItem.acceptanceCriteria) {
      throw createError('El título y los criterios de aceptación son obligatorios.')
    }
    if (updatedItem.estimatedHours < 0 || updatedItem.progress < 0 || updatedItem.progress > 100) {
      throw createError('Las horas estimadas y el progreso deben estar dentro de rangos válidos.')
    }
    list[index] = updatedItem
    return { handled: true, data: clone(updatedItem) }
  }

  return { handled: false }
}

const handleHoursRequest = (method, path, body) => {
  const route = path.split('?')[0]
  const match = route.match(/^\/pm\/hours(?:\/([^/]+))?$/)
  if (!match) return { handled: false }
  const [, id] = match
  const projectId = requireProjectId(getProjectId(path, body))
  if (method !== 'GET') ensureProjectOpen(projectId)
  const projectHours = hours[projectId] ?? (hours[projectId] = [])

  if (method === 'GET' && !id) return { handled: true, data: clone(projectHours) }
  if ((method === 'PATCH' || method === 'PUT') && id) {
    const index = projectHours.findIndex((entry) => entry.id === id)
    if (index < 0) throw createError('No se encontró el registro de horas.', 404)
    if (!['approved', 'returned'].includes(body?.status)) {
      throw createError('Selecciona una decisión válida para el avance.')
    }
    if (body.status === 'returned' && !String(body?.reviewNote ?? '').trim()) {
      throw createError('Agrega observaciones antes de devolver el avance.')
    }
    projectHours[index] = {
      ...projectHours[index],
      status: body.status,
      reviewNote: String(body?.reviewNote ?? '').trim(),
      reviewedAt: new Date().toISOString(),
    }
    return { handled: true, data: clone(projectHours[index]) }
  }

  return { handled: false }
}

const handleModificationRequest = (method, path, body) => {
  const route = path.split('?')[0]
  const match = route.match(/^\/pm\/modifications(?:\/([^/]+))?$/)
  if (!match) return { handled: false }
  const [, id] = match
  const projectId = requireProjectId(getProjectId(path, body))
  if (method !== 'GET') ensureProjectOpen(projectId)
  const list = modifications[projectId] ?? (modifications[projectId] = [])

  if (method === 'GET' && !id) return { handled: true, data: clone(list) }
  if (method === 'POST' && !id) {
    const summary = String(body?.summary ?? '').trim()
    const justification = String(body?.justification ?? '').trim()
    const type = String(body?.type ?? '').trim()
    if (!summary || !justification || !type) throw createError('Indica el tipo, el resumen y la justificación del cambio.')
    const item = {
      id: `chg-demo-${++idSequence}`,
      projectId,
      type,
      requester: String(body?.requester ?? 'Project Manager'),
      summary,
      justification,
      impactDays: Number(body?.impactDays) || 0,
      budgetImpactMxn: Number(body?.budgetImpactMxn) || 0,
      status: 'pending',
      requestedAt: new Date().toISOString(),
    }
    if (item.impactDays < 0 || !Number.isFinite(item.budgetImpactMxn)) {
      throw createError('El impacto en días y presupuesto debe ser válido.')
    }
    list.unshift(item)
    return { handled: true, data: clone(item) }
  }
  if ((method === 'PUT' || method === 'PATCH') && id) {
    const index = list.findIndex((item) => item.id === id)
    if (index < 0) throw createError('No se encontró la solicitud de modificación.', 404)
    if (list[index].status !== 'pending') {
      throw createError('Solo se pueden editar solicitudes pendientes de aprobación.')
    }
    const updatedItem = {
      ...list[index],
      ...body,
      projectId,
      impactDays: Number(body?.impactDays ?? list[index].impactDays) || 0,
      budgetImpactMxn: Number(body?.budgetImpactMxn ?? list[index].budgetImpactMxn) || 0,
    }
    if (!String(updatedItem.summary).trim() || updatedItem.impactDays < 0
      || !String(updatedItem.justification ?? '').trim()
      || !Number.isFinite(updatedItem.budgetImpactMxn)) {
      throw createError('El resumen y los impactos de la solicitud deben ser válidos.')
    }
    list[index] = updatedItem
    return { handled: true, data: clone(updatedItem) }
  }

  return { handled: false }
}

const handlePmFallback = (method, path, body) => {
  const route = path.split('?')[0]
  if (method === 'GET' && route === '/pm/projects') {
    return { handled: true, data: clone(projects) }
  }

  if (method === 'GET' && route === '/pm/reports') {
    const projectId = requireProjectId(getProjectId(path))
    return { handled: true, data: getProjectReportData(projectId) }
  }

  const closureResult = handleProjectClosure(method, path, body)
  if (closureResult.handled) return closureResult

  if (method === 'GET' && route === '/pm/dashboard') {
    return { handled: true, data: getProjectSummary(requireProjectId(getProjectId(path))) }
  }

  if (method === 'GET' && route === '/pm/economy') {
    const projectId = requireProjectId(getProjectId(path))
    const savedScenario = economyScenarios.find((scenario) => scenario.projectId === projectId)?.scenario
    return {
      handled: true,
      data: {
        resources: clone(savedScenario?.resources
          ?? (teams[projectId] ?? []).map((member) => ({ ...member, hours: member.estimatedHours }))),
        technologyCosts: clone(savedScenario?.technologyCosts ?? technologyCosts[projectId] ?? []),
        scenario: clone(savedScenario ?? null),
        recurringMonths: projects.find((project) => project.id === projectId).durationMonths,
      },
    }
  }

  if (method === 'POST' && route === '/pm/economy/scenarios') {
    const projectId = requireProjectId(getProjectId(path, body))
    ensureProjectOpen(projectId)
    const scenario = {
      id: `eco-demo-${++idSequence}`,
      projectId,
      scenario: body?.scenario ?? body,
      justification: String(body?.justification ?? ''),
      savedAt: new Date().toISOString(),
    }
    economyScenarios.unshift(scenario)
    return { handled: true, data: clone(scenario) }
  }

  const handlers = [
    handleTeamRequest,
    handleDeliverableRequest,
    handleHoursRequest,
    handleModificationRequest,
  ]
  for (const handler of handlers) {
    const result = handler(method, path, body)
    if (result.handled) return result
  }

  return { handled: false }
}

export { handlePmFallback, handlePmFallback as manejarRespaldoPm }
