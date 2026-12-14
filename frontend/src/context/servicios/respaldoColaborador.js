const projects = [
  { id: 'prj-201', name: 'Plataforma SGP', status: 'En Curso' },
  { id: 'prj-202', name: 'Portal de Clientes', status: 'En Curso' },
  { id: 'prj-203', name: 'App de Seguimiento', status: 'Planeación' },
]

const localDateValue = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const getWeekStart = () => {
  const today = new Date()
  today.setDate(today.getDate() - ((today.getDay() + 6) % 7))
  return localDateValue(today)
}

const addDays = (dateString, days) => {
  const date = new Date(`${dateString}T12:00:00`)
  date.setDate(date.getDate() + days)
  return localDateValue(date)
}

const weekStart = getWeekStart()

const taskSeeds = [
  {
    id: 'col-2011',
    projectId: 'prj-201',
    title: 'Módulo de Login · validaciones de campo',
    description: 'Implementar y probar validaciones del flujo de inicio de sesión.',
    acceptanceCriteria: 'Errores claros para campos vacíos, correo inválido y credenciales incorrectas; pruebas unitarias documentadas.',
    dueDate: '2026-12-15',
    priority: 'Alta',
    status: 'in_progress',
    progress: 68,
    reviewObservations: '',
    evidences: [],
  },
  {
    id: 'col-2012',
    projectId: 'prj-201',
    title: 'Integración de autenticación API',
    description: 'Conectar el formulario con el endpoint de autenticación.',
    acceptanceCriteria: 'Token de sesión persistido de forma segura y redirección al panel según el rol.',
    dueDate: '2026-12-13',
    priority: 'Alta',
    status: 'under_review',
    progress: 100,
    reviewObservations: '',
    evidences: [
      { id: 'evi-2012', fileName: 'flujo-autenticacion.pdf', link: '', notes: 'Flujo completo y capturas de respuesta.', uploadedAt: addDays(weekStart, -1) },
    ],
  },
  {
    id: 'col-2013',
    projectId: 'prj-201',
    title: 'Reporte PDF de actividad',
    description: 'Preparar la vista imprimible del reporte de actividad.',
    acceptanceCriteria: 'El PDF conserva encabezados y datos filtrados, sin controles de navegación.',
    dueDate: '2026-12-05',
    priority: 'Media',
    status: 'approved',
    progress: 100,
    reviewObservations: '',
    evidences: [
      { id: 'evi-2013', fileName: 'reporte-actividad.pdf', link: '', notes: 'Versión aprobada por producto.', uploadedAt: addDays(weekStart, -3) },
    ],
  },
  {
    id: 'col-2014',
    projectId: 'prj-201',
    title: 'Pruebas de accesibilidad',
    description: 'Revisar navegación por teclado y etiquetas de formularios.',
    acceptanceCriteria: 'Todos los formularios se operan por teclado y los campos tienen etiquetas accesibles.',
    dueDate: '2026-12-12',
    priority: 'Media',
    status: 'returned',
    progress: 55,
    reviewObservations: 'Adjunta una captura de la navegación por teclado y documenta el contraste de los estados de error.',
    evidences: [],
  },
  {
    id: 'col-2015',
    projectId: 'prj-201',
    title: 'Panel administrativo responsive',
    description: 'Completar ajustes responsive de las tablas y los indicadores.',
    acceptanceCriteria: 'Las tablas y tarjetas se adaptan a móvil sin pérdida de información.',
    dueDate: '2026-12-18',
    priority: 'Alta',
    status: 'pending',
    progress: 24,
    reviewObservations: '',
    evidences: [],
  },
  {
    id: 'col-2016',
    projectId: 'prj-201',
    title: 'Evidencias de pruebas de integración',
    description: 'Documentar escenarios de integración entre los módulos de proyecto.',
    acceptanceCriteria: 'Resultados de pruebas y casos límite quedan documentados y accesibles al equipo.',
    dueDate: '2026-12-14',
    priority: 'Media',
    status: 'under_review',
    progress: 100,
    reviewObservations: '',
    evidences: [
      { id: 'evi-2016', fileName: 'pruebas-integracion.xlsx', link: '', notes: 'Matriz de resultados y casos revisados.', uploadedAt: addDays(weekStart, -1) },
    ],
  },
  {
    id: 'col-2021',
    projectId: 'prj-202',
    title: 'Formulario de registro de clientes',
    description: 'Construir el formulario de alta de clientes del portal.',
    acceptanceCriteria: 'Validación de datos, estados de error y confirmación de registro.',
    dueDate: '2026-12-14',
    priority: 'Alta',
    status: 'in_progress',
    progress: 58,
    reviewObservations: '',
    evidences: [],
  },
  {
    id: 'col-2022',
    projectId: 'prj-202',
    title: 'Consulta de facturas',
    description: 'Mostrar facturas y el detalle de pago para el cliente.',
    acceptanceCriteria: 'El listado muestra fecha, importe, estado y enlace al comprobante.',
    dueDate: '2026-12-21',
    priority: 'Media',
    status: 'pending',
    progress: 15,
    reviewObservations: '',
    evidences: [],
  },
  {
    id: 'col-2031',
    projectId: 'prj-203',
    title: 'Mapa de experiencia móvil',
    description: 'Documentar los flujos principales de seguimiento desde móvil.',
    acceptanceCriteria: 'Flujos y estados de notificación revisados por producto.',
    dueDate: '2026-12-20',
    priority: 'Media',
    status: 'pending',
    progress: 18,
    reviewObservations: '',
    evidences: [],
  },
  {
    id: 'col-2032',
    projectId: 'prj-203',
    title: 'Prototipo de seguimiento',
    description: 'Preparar un prototipo navegable de hitos y notificaciones.',
    acceptanceCriteria: 'Prototipo mobile-first con estados de entrega representados.',
    dueDate: '2026-12-28',
    priority: 'Alta',
    status: 'in_progress',
    progress: 10,
    reviewObservations: '',
    evidences: [],
  },
]

const hourSeeds = [
  { id: 'col-hrs-2011', projectId: 'prj-201', taskId: 'col-2011', task: 'Módulo de Login · validaciones de campo', date: weekStart, hours: 8, progress: 60, status: 'approved', description: 'Validación de campos y manejo de errores.' },
  { id: 'col-hrs-2012', projectId: 'prj-201', taskId: 'col-2012', task: 'Integración de autenticación API', date: addDays(weekStart, 1), hours: 10, progress: 80, status: 'approved', description: 'Integración del endpoint y pruebas locales.' },
  { id: 'col-hrs-2013', projectId: 'prj-201', taskId: 'col-2014', task: 'Pruebas de accesibilidad', date: addDays(weekStart, 1), hours: 12, progress: 55, status: 'pending', description: 'Revisión de foco y navegación por teclado.' },
  { id: 'col-hrs-2014', projectId: 'prj-201', taskId: 'col-2015', task: 'Panel administrativo responsive', date: addDays(weekStart, 2), hours: 8, progress: 24, status: 'returned', description: 'Ajustes de tabla para pantallas pequeñas.', reviewNote: 'Desglosa las horas por componente.' },
  { id: 'col-hrs-2021', projectId: 'prj-202', taskId: 'col-2021', task: 'Formulario de registro de clientes', date: weekStart, hours: 5, progress: 40, status: 'approved', description: 'Estructura y validación del formulario.' },
  { id: 'col-hrs-2031', projectId: 'prj-203', taskId: 'col-2031', task: 'Mapa de experiencia móvil', date: weekStart, hours: 4, progress: 20, status: 'pending', description: 'Revisión de flujos y estados iniciales.' },
]

const userStates = new Map()
let idSequence = 0

const clone = (value) => JSON.parse(JSON.stringify(value))

const createError = (message, status = 422) => {
  const error = new Error(message)
  error.status = status
  return error
}

const getQuery = (path) => new URLSearchParams(path.split('?')[1] ?? '')

const getBodyValue = (body, key) => (
  typeof FormData !== 'undefined' && body instanceof FormData
    ? body.get(key)
    : body?.[key]
)

const getUserKey = (path, body) => (
  String(getQuery(path).get('userId') ?? getBodyValue(body, 'userId') ?? 'demo-collaborator')
)

const getUserState = (userKey) => {
  if (!userStates.has(userKey)) {
    userStates.set(userKey, {
      tasks: clone(taskSeeds),
      hours: clone(hourSeeds),
    })
  }
  return userStates.get(userKey)
}

const requireProjectId = (projectId, state) => {
  if (!projects.some((project) => project.id === projectId)
    || !state.tasks.some((task) => task.projectId === projectId)) {
    throw createError('El proyecto no está asignado a este colaborador.', 404)
  }
  return projectId
}

const getHoursInRange = (entries, startDate, endDate) => entries.filter((entry) => (
  (!startDate || entry.date >= startDate)
  && (!endDate || entry.date <= endDate)
))

const getDashboardData = (projectId, state) => {
  const project = projects.find((item) => item.id === projectId)
  const tasks = state.tasks.filter((task) => task.projectId === projectId)
  const weekStartDate = getWeekStart()
  const weekEndDate = addDays(weekStartDate, 6)
  const weeklyHours = getHoursInRange(
    state.hours.filter((entry) => entry.projectId === projectId && entry.status !== 'draft'),
    weekStartDate,
    weekEndDate,
  ).reduce((total, entry) => total + Number(entry.hours || 0), 0)
  const nextTask = tasks
    .filter((task) => task.status !== 'approved')
    .sort((left, right) => left.dueDate.localeCompare(right.dueDate))[0]

  return {
    project: clone(project),
    tasks: clone(tasks),
    tasksAssigned: tasks.length,
    weeklyHours,
    weeklyTargetHours: 42,
    deliveriesInReview: tasks.filter((task) => task.status === 'under_review').length,
    nextDelivery: nextTask ? clone(nextTask) : null,
    pendingTasks: tasks.filter((task) => ['pending', 'returned'].includes(task.status)).length,
    inProgressTasks: tasks.filter((task) => ['in_progress', 'under_review'].includes(task.status)).length,
  }
}

const handleEvidenceRequest = (method, path, body, state) => {
  const match = path.split('?')[0].match(/^\/collaborator\/deliverables\/([^/]+)\/evidence$/)
  if (!match || method !== 'POST') return { handled: false }

  const taskId = match[1]
  const projectId = requireProjectId(
    String(getQuery(path).get('projectId') ?? getBodyValue(body, 'projectId') ?? ''),
    state,
  )
  const task = state.tasks.find((item) => item.id === taskId && item.projectId === projectId)
  if (!task) throw createError('No se encontró la tarea asignada.', 404)

  const file = getBodyValue(body, 'file')
  const fileName = String(getBodyValue(body, 'fileName') ?? file?.name ?? '').trim()
  const link = String(getBodyValue(body, 'link') ?? '').trim()
  const notes = String(getBodyValue(body, 'notes') ?? '').trim()
  if (!fileName && !link && !notes) {
    throw createError('Agrega un archivo, enlace o nota antes de enviar la evidencia.')
  }
  if (file && Number(file.size) > 10 * 1024 * 1024) {
    throw createError('El archivo de evidencia no puede superar 10 MB.')
  }

  const evidenceId = String(getBodyValue(body, 'evidenceId') ?? '').trim()
  const evidence = {
    id: evidenceId || `col-evi-${++idSequence}`,
    fileName,
    link,
    notes,
    uploadedAt: new Date().toISOString(),
  }
  const evidenceIndex = task.evidences.findIndex((item) => item.id === evidence.id)
  if (evidenceIndex < 0) task.evidences.unshift(evidence)
  else task.evidences[evidenceIndex] = evidence
  const progress = Number(getBodyValue(body, 'progress') ?? task.progress ?? 0)
  if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
    throw createError('El porcentaje de avance debe estar entre 0% y 100%.')
  }
  task.progress = progress
  task.status = 'under_review'
  task.reviewObservations = ''

  return { handled: true, data: { task: clone(task), evidence: clone(evidence) } }
}

const handleHoursRequest = (method, path, body, state) => {
  const route = path.split('?')[0]
  if (route === '/collaborator/hours' && method === 'GET') {
    const query = getQuery(path)
    const projectId = query.get('projectId')
    if (projectId) requireProjectId(projectId, state)
    const selectedEntries = state.hours.filter((entry) => !projectId || entry.projectId === projectId)
    return {
      handled: true,
      data: clone(getHoursInRange(selectedEntries, query.get('startDate'), query.get('endDate'))),
    }
  }

  if (route !== '/collaborator/hours' || method !== 'POST') return { handled: false }
  const projectId = requireProjectId(String(getBodyValue(body, 'projectId') ?? ''), state)
  const taskId = String(getBodyValue(body, 'taskId') ?? '')
  const task = state.tasks.find((item) => item.id === taskId && item.projectId === projectId)
  if (!task) throw createError('Selecciona una tarea asignada al proyecto.', 422)

  const hoursValue = Number(getBodyValue(body, 'hours'))
  const progress = Number(getBodyValue(body, 'progress'))
  const description = String(getBodyValue(body, 'description') ?? '').trim()
  const status = String(getBodyValue(body, 'status') ?? 'pending')
  const allowedStatuses = ['draft', 'pending']
  if (!Number.isFinite(hoursValue) || hoursValue <= 0 || hoursValue > 24) {
    throw createError('Las horas deben ser mayores a 0 y no pueden superar 24.')
  }
  if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
    throw createError('El porcentaje de avance debe estar entre 0% y 100%.')
  }
  if (description.length < 8) {
    throw createError('Describe el trabajo realizado con al menos 8 caracteres.')
  }
  const evidenceFile = getBodyValue(body, 'file')
  if (evidenceFile && Number(evidenceFile.size) > 10 * 1024 * 1024) {
    throw createError('El archivo de evidencia no puede superar 10 MB.')
  }
  if (!allowedStatuses.includes(status)) {
    throw createError('Selecciona si guardar borrador o enviar a validación.')
  }

  const entry = {
    id: `col-hrs-demo-${++idSequence}`,
    projectId,
    taskId,
    task: task.title,
    date: localDateValue(new Date()),
    hours: hoursValue,
    progress,
    status,
    description,
    evidenceFileName: String(getBodyValue(body, 'fileName') ?? evidenceFile?.name ?? ''),
    evidenceLink: String(getBodyValue(body, 'evidenceLink') ?? ''),
    evidenceNotes: String(getBodyValue(body, 'evidenceNotes') ?? ''),
    reviewNote: '',
  }
  state.hours.unshift(entry)
  task.progress = Math.max(Number(task.progress) || 0, progress)
  return { handled: true, data: clone(entry) }
}

const handleCollaboratorFallback = (method, path, body) => {
  const route = path.split('?')[0]
  const userKey = getUserKey(path, body)
  const state = getUserState(userKey)

  if (method === 'GET' && route === '/collaborator/projects') {
    const assignedProjectIds = new Set(state.tasks.map((task) => task.projectId))
    return {
      handled: true,
      data: clone(projects.filter((project) => assignedProjectIds.has(project.id))),
    }
  }

  if (method === 'GET' && route === '/collaborator/dashboard') {
    const projectId = requireProjectId(getQuery(path).get('projectId') ?? '', state)
    return { handled: true, data: getDashboardData(projectId, state) }
  }

  if (method === 'GET' && route === '/collaborator/deliverables') {
    const projectId = getQuery(path).get('projectId')
    if (projectId) requireProjectId(projectId, state)
    return {
      handled: true,
      data: clone(state.tasks.filter((task) => !projectId || task.projectId === projectId)),
    }
  }

  const evidenceResult = handleEvidenceRequest(method, path, body, state)
  if (evidenceResult.handled) return evidenceResult

  const hoursResult = handleHoursRequest(method, path, body, state)
  if (hoursResult.handled) return hoursResult

  return { handled: false }
}

export { handleCollaboratorFallback, handleCollaboratorFallback as manejarRespaldoColaborador }
