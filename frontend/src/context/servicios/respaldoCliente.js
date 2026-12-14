const projects = [
  {
    id: 'prj-201',
    name: 'Plataforma SGP',
    status: 'En Curso',
    progress: 75,
    budgetConsumedMxn: 90000,
    budgetAuthorizedMxn: 120000,
    scheduleStatus: 'En Tiempo',
    milestonesCompleted: 2,
    milestonesTotal: 4,
    nextDelivery: { title: 'Despliegue en Producción', date: '2026-12-18' },
    milestones: [
      { id: 'mil-2011', title: 'Cronograma de Hitos Clave · Análisis', date: '2026-10-22', status: 'completed', progress: 100 },
      { id: 'mil-2012', title: 'Cronograma de Hitos Clave · Diseño', date: '2026-11-18', status: 'completed', progress: 100 },
      { id: 'mil-2013', title: 'Cronograma de Hitos Clave · Desarrollo', date: '2026-12-12', status: 'in_progress', progress: 75 },
      { id: 'mil-2014', title: 'Despliegue en Producción', date: '2026-12-18', status: 'pending', progress: 0 },
    ],
  },
  {
    id: 'prj-202',
    name: 'Portal de Clientes',
    status: 'En Curso',
    progress: 58,
    budgetConsumedMxn: 126000,
    budgetAuthorizedMxn: 180000,
    scheduleStatus: 'En Tiempo',
    milestonesCompleted: 2,
    milestonesTotal: 4,
    nextDelivery: { title: 'API de facturación', date: '2026-12-21' },
    milestones: [
      { id: 'mil-2021', title: 'Descubrimiento y alcance', date: '2026-11-08', status: 'completed', progress: 100 },
      { id: 'mil-2022', title: 'Diseño de experiencia', date: '2026-12-02', status: 'completed', progress: 100 },
      { id: 'mil-2023', title: 'Portal de autoservicio', date: '2026-12-21', status: 'in_progress', progress: 58 },
      { id: 'mil-2024', title: 'Facturación y liberación', date: '2027-01-20', status: 'pending', progress: 0 },
    ],
  },
  {
    id: 'prj-203',
    name: 'App de Seguimiento',
    status: 'Planeación',
    progress: 18,
    budgetConsumedMxn: 21000,
    budgetAuthorizedMxn: 90000,
    scheduleStatus: 'En Tiempo',
    milestonesCompleted: 0,
    milestonesTotal: 4,
    nextDelivery: { title: 'Prototipo móvil', date: '2026-12-28' },
    milestones: [
      { id: 'mil-2031', title: 'Definición de alcance', date: '2026-12-15', status: 'in_progress', progress: 55 },
      { id: 'mil-2032', title: 'Prototipo móvil', date: '2026-12-28', status: 'pending', progress: 0 },
      { id: 'mil-2033', title: 'Pruebas con usuarios', date: '2027-02-12', status: 'pending', progress: 0 },
      { id: 'mil-2034', title: 'Publicación', date: '2027-04-05', status: 'pending', progress: 0 },
    ],
  },
]

const validationSeeds = {
  'prj-201': {
    deliverables: [
      {
        id: 'cl-del-2011',
        title: 'Módulo Login · Campos',
        acceptanceCriteria: 'Inicio de sesión y validaciones de correo y contraseña funcionan en escritorio y móvil.',
        dueDate: '2026-12-12',
        status: 'pending_review',
        evidences: [
          { id: 'cl-evi-2011', fileName: 'capturas-login.pdf', href: '', notes: 'Capturas del flujo y estados de validación.' },
          { id: 'cl-evi-2012', fileName: 'pruebas-login.xlsx', href: '', notes: 'Matriz de casos aprobados por QA.' },
        ],
        decisionReason: '',
      },
      {
        id: 'cl-del-2012',
        title: 'Diseño de estados vacíos',
        acceptanceCriteria: 'Los estados vacíos explican el siguiente paso y mantienen el sistema visual aprobado.',
        dueDate: '2026-12-14',
        status: 'pending_review',
        evidences: [
          { id: 'cl-evi-2013', fileName: 'estados-vacios.png', href: '', notes: 'Propuesta responsive de estados vacíos.' },
        ],
        decisionReason: '',
      },
      {
        id: 'cl-del-2013',
        title: 'Arquitectura de navegación',
        acceptanceCriteria: 'La navegación por rol y el mapa de módulos cumplen los flujos acordados.',
        dueDate: '2026-11-22',
        status: 'approved',
        evidences: [
          { id: 'cl-evi-2014', fileName: 'mapa-navegacion.pdf', href: '', notes: 'Versión aprobada del mapa de navegación.' },
        ],
        decisionReason: '',
      },
    ],
    modifications: [
      {
        id: 'cl-chg-2011',
        type: 'Alcance',
        summary: 'Cambio de paleta de colores del panel del Cliente.',
        justification: 'Alinear el portal de cliente a la identidad corporativa aprobada.',
        impactDays: 2,
        budgetImpactMxn: 8500,
        requestedAt: '2026-12-06T16:30:00.000Z',
        status: 'pending',
        decisionReason: '',
      },
      {
        id: 'cl-chg-2012',
        type: 'Tiempo',
        summary: 'Mover la entrega de reportes al siguiente hito.',
        justification: 'Priorizar las validaciones del flujo de acceso antes de cerrar reportes.',
        impactDays: 3,
        budgetImpactMxn: 0,
        requestedAt: '2026-12-04T11:00:00.000Z',
        status: 'approved',
        decisionReason: '',
      },
    ],
  },
  'prj-202': {
    deliverables: [
      {
        id: 'cl-del-2021',
        title: 'Formulario de registro de clientes',
        acceptanceCriteria: 'Validación de datos, estados de error y confirmación de registro implementados.',
        dueDate: '2026-12-18',
        status: 'pending_review',
        evidences: [{ id: 'cl-evi-2021', fileName: 'registro-clientes.pdf', href: '', notes: 'Flujo principal y estados de error.' }],
        decisionReason: '',
      },
    ],
    modifications: [
      {
        id: 'cl-chg-2021',
        type: 'Costo',
        summary: 'Incorporar proveedor adicional para facturación.',
        justification: 'Se requiere una opción alterna para cumplir la cobertura regional del servicio.',
        impactDays: 5,
        budgetImpactMxn: 24500,
        requestedAt: '2026-12-05T11:00:00.000Z',
        status: 'pending',
        decisionReason: '',
      },
    ],
  },
  'prj-203': { deliverables: [], modifications: [] },
}

const invoiceSeeds = {
  'prj-201': [
    { id: 'cl-inv-2011', concept: 'Anticipo inicial', issuedAt: '2026-10-02', dueAt: '2026-10-09', subtotalMxn: 30000, taxMxn: 4800, totalMxn: 34800, status: 'paid', paidAt: '2026-10-07', paymentReference: 'PAY-2011' },
    { id: 'cl-inv-2012', concept: 'Hito de diseño y prototipo', issuedAt: '2026-11-20', dueAt: '2026-12-20', subtotalMxn: 22000, taxMxn: 3520, totalMxn: 25520, status: 'pending', paidAt: '', paymentReference: '' },
    { id: 'cl-inv-2013', concept: 'Integración y pruebas', issuedAt: '2026-10-25', dueAt: '2026-11-25', subtotalMxn: 15000, taxMxn: 2400, totalMxn: 17400, status: 'overdue', paidAt: '', paymentReference: '' },
  ],
  'prj-202': [
    { id: 'cl-inv-2021', concept: 'Anticipo del proyecto', issuedAt: '2026-11-02', dueAt: '2026-11-10', subtotalMxn: 36000, taxMxn: 5760, totalMxn: 41760, status: 'paid', paidAt: '2026-11-08', paymentReference: 'PAY-2021' },
    { id: 'cl-inv-2022', concept: 'Hito de experiencia de usuario', issuedAt: '2026-12-03', dueAt: '2026-12-18', subtotalMxn: 18000, taxMxn: 2880, totalMxn: 20880, status: 'pending', paidAt: '', paymentReference: '' },
  ],
  'prj-203': [
    { id: 'cl-inv-2031', concept: 'Inicio y definición de alcance', issuedAt: '2026-12-01', dueAt: '2026-12-15', subtotalMxn: 12000, taxMxn: 1920, totalMxn: 13920, status: 'pending', paidAt: '', paymentReference: '' },
  ],
}

const clientStates = new Map()
let idSequence = 0

const clone = (value) => JSON.parse(JSON.stringify(value))

const createError = (message, status = 422) => {
  const error = new Error(message)
  error.status = status
  return error
}

const getQuery = (path) => new URLSearchParams(path.split('?')[1] ?? '')

const getUserId = (path, body) => String(
  getQuery(path).get('userId') ?? body?.userId ?? 'demo-client',
)

const getProjectId = (path, body) => (
  getQuery(path).get('projectId') ?? body?.projectId ?? ''
)

const getClientState = (userId) => {
  if (!clientStates.has(userId)) {
    clientStates.set(userId, {
      validations: clone(validationSeeds),
      invoices: clone(invoiceSeeds),
    })
  }
  return clientStates.get(userId)
}

const requireProjectId = (projectId) => {
  if (!projects.some((project) => project.id === projectId)) {
    throw createError('Selecciona un proyecto disponible para tu cuenta.', 404)
  }
  return projectId
}

const getProjectData = (projectId, state) => {
  const project = projects.find((item) => item.id === projectId)
  const validationData = state.validations[projectId] ?? { deliverables: [], modifications: [] }
  const invoices = state.invoices[projectId] ?? []
  return { project, validationData, invoices }
}

const getDashboard = (projectId, state) => {
  const { project, validationData } = getProjectData(projectId, state)
  const pendingDeliverables = validationData.deliverables
    .filter((item) => item.status === 'pending_review')
  const pendingChanges = validationData.modifications
    .filter((item) => item.status === 'pending')
  const deliverableCounts = {
    approved: validationData.deliverables.filter((item) => item.status === 'approved').length,
    pending: pendingDeliverables.length,
    inProgress: validationData.deliverables.filter((item) => item.status === 'in_progress').length,
  }
  const actions = [
    ...pendingDeliverables.map((item) => ({
      id: item.id,
      type: 'deliverable',
      title: `Entregable · ${item.title}`,
      description: `Fecha de entrega: ${item.dueDate}`,
      route: '/client/approvals',
    })),
    ...pendingChanges.map((item) => ({
      id: item.id,
      type: 'change',
      title: `Solicitud de cambio · ${item.summary}`,
      description: `${item.impactDays} días · ${item.budgetImpactMxn ? 'impacto presupuestal' : 'sin impacto presupuestal'}`,
      route: '/client/approvals',
    })),
  ]

  return {
    project: clone(project),
    pendingDeliverables: pendingDeliverables.length,
    deliverableCounts,
    pendingActions: clone(actions),
    milestones: clone(project.milestones),
    nextDelivery: clone(project.nextDelivery),
  }
}

const getBillingSummary = (projectId, state) => {
  const { project, invoices } = getProjectData(projectId, state)
  const paidAmountMxn = invoices
    .filter((invoice) => invoice.status === 'paid')
    .reduce((total, invoice) => total + Number(invoice.totalMxn || 0), 0)

  return {
    project: clone(project),
    authorizedAmountMxn: project.budgetAuthorizedMxn,
    paidAmountMxn,
    balanceDueMxn: Math.max(0, project.budgetAuthorizedMxn - paidAmountMxn),
    invoices: clone(invoices),
  }
}

const handleDecision = (method, path, body, state, resource, routeName) => {
  const match = path.split('?')[0].match(new RegExp(`^/client/${routeName}/([^/]+)/decision$`))
  if (!match || method !== 'PATCH') return { handled: false }

  const projectId = requireProjectId(getProjectId(path, body))
  const list = state.validations[projectId]?.[resource] ?? []
  const item = list.find((entry) => entry.id === match[1])
  if (!item) throw createError('No se encontró el elemento solicitado.', 404)

  const decision = String(body?.decision ?? '')
  if (!['approved', 'rejected'].includes(decision)) {
    throw createError('Selecciona aprobar o rechazar el elemento.')
  }
  const reason = String(body?.reason ?? '').trim()
  if (decision === 'rejected' && !reason) {
    throw createError('Escribe el motivo antes de rechazar el elemento.')
  }
  if (item.status !== (resource === 'deliverables' ? 'pending_review' : 'pending')) {
    throw createError('Este elemento ya no está pendiente de validación.', 409)
  }

  item.status = decision
  item.decisionReason = reason
  item.decidedAt = new Date().toISOString()
  return { handled: true, data: clone(item) }
}

const handlePayment = (method, path, body, state) => {
  const route = path.split('?')[0]
  const match = route.match(/^\/client\/invoices\/([^/]+)\/pay$/)
  if (!match || method !== 'POST') return { handled: false }

  const projectId = requireProjectId(getProjectId(path, body))
  const invoice = (state.invoices[projectId] ?? []).find((item) => item.id === match[1])
  if (!invoice) throw createError('No se encontró la factura seleccionada.', 404)
  if (invoice.status === 'paid') throw createError('La factura ya aparece como pagada.', 409)

  invoice.status = 'paid'
  invoice.paidAt = new Date().toISOString()
  invoice.paymentReference = `PAY-${projectId}-${++idSequence}`
  return { handled: true, data: clone(invoice) }
}

const handleReceipt = (method, path, state) => {
  const match = path.split('?')[0].match(/^\/client\/invoices\/([^/]+)\/receipt$/)
  if (!match || method !== 'GET') return { handled: false }

  const projectId = requireProjectId(getProjectId(path))
  const invoice = (state.invoices[projectId] ?? []).find((item) => item.id === match[1])
  if (!invoice) throw createError('No se encontró la factura seleccionada.', 404)
  if (invoice.status !== 'paid') throw createError('El comprobante estará disponible después de confirmar el pago.', 409)

  const project = projects.find((item) => item.id === projectId)
  return {
    handled: true,
    data: {
      receiptNumber: invoice.paymentReference || `REC-${invoice.id}`,
      projectName: project.name,
      invoice: clone(invoice),
    },
  }
}

const handleClientFallback = (method, path, body) => {
  const route = path.split('?')[0]
  const state = getClientState(getUserId(path, body))

  if (method === 'GET' && route === '/client/projects') {
    return { handled: true, data: clone(projects.map(({ id, name, status }) => ({ id, name, status }))) }
  }

  if (method === 'GET' && route === '/client/dashboard') {
    const projectId = requireProjectId(getProjectId(path))
    return { handled: true, data: getDashboard(projectId, state) }
  }

  if (method === 'GET' && route === '/client/validations') {
    const projectId = requireProjectId(getProjectId(path))
    const { validationData } = getProjectData(projectId, state)
    return { handled: true, data: clone(validationData) }
  }

  if (method === 'GET' && route === '/client/billing') {
    const projectId = requireProjectId(getProjectId(path))
    return { handled: true, data: getBillingSummary(projectId, state) }
  }

  const deliverableDecision = handleDecision(
    method,
    path,
    body,
    state,
    'deliverables',
    'deliverables',
  )
  if (deliverableDecision.handled) return deliverableDecision

  const modificationDecision = handleDecision(
    method,
    path,
    body,
    state,
    'modifications',
    'modifications',
  )
  if (modificationDecision.handled) return modificationDecision

  const paymentResult = handlePayment(method, path, body, state)
  if (paymentResult.handled) return paymentResult

  const receiptResult = handleReceipt(method, path, state)
  if (receiptResult.handled) return receiptResult

  return { handled: false }
}

export { handleClientFallback, handleClientFallback as manejarRespaldoCliente }
