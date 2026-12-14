import { useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Swal from 'sweetalert2'
import { BarraExportacion as ExportToolbar } from '../../components/BarraExportacion.jsx'
import { CampoBusqueda as SearchInput } from '../../components/CampoBusqueda.jsx'
import { TablaDatos as DataTable } from '../../components/TablaDatos.jsx'
import { CierreProyectoModal } from '../../components/modales/CierreProyectoModal.jsx'
import Contexto from '../../context/Contexto.jsx'
import { clienteHttp as httpClient } from '../../context/servicios/clienteHttp.js'
import { formatearFecha as formatDate, formatearNumero as formatNumber } from '../../context/servicios/formateadores.js'
import { desempaquetarRespuesta as unwrapApiResponse } from '../../context/servicios/respuestaApi.js'

const tabs = [
  { id: 'technical', label: 'Ficha Técnica', icon: 'fa-file-lines' },
  { id: 'reports', label: 'Reportes y Exportación', icon: 'fa-chart-column' },
  { id: 'closure', label: 'Cierre del Proyecto', icon: 'fa-flag-checkered' },
]

const reportOptions = [
  { id: 'progress', label: 'Reporte Ejecutivo de Avance' },
  { id: 'financial', label: 'Corte Financiero y Rentabilidad' },
  { id: 'hours', label: 'Desglose de Horas por Colaborador' },
  { id: 'changes', label: 'Modificaciones' },
]

const reportStatusLabels = {
  approved: 'Aprobado',
  in_progress: 'En proceso',
  pending: 'Pendiente',
  returned: 'Devuelto',
  rejected: 'Rechazada',
}

const formatProjectDate = (value) => {
  if (!value) return 'Sin definir'
  const dateOnlyMatch = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!dateOnlyMatch) return formatDate(value)

  const [, year, month, day] = dateOnlyMatch
  return new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' })
    .format(new Date(Number(year), Number(month) - 1, Number(day)))
}

const makeReportRows = (reportType, reportData, currency, formatCurrency) => {
  if (!reportData) return []

  const memberById = Object.fromEntries((reportData.team ?? []).map((member) => [member.id, member]))
  if (reportType === 'progress') {
    return (reportData.deliverables ?? []).map((item) => ({
      id: item.id,
      date: item.dueDate,
      deliverable: item.title,
      responsible: memberById[item.responsibleId]?.name ?? 'Sin asignar',
      dueDate: formatProjectDate(item.dueDate),
      progress: `${Number(item.progress) || 0}%`,
      status: reportStatusLabels[item.status] ?? item.status,
    }))
  }

  if (reportType === 'financial') {
    const approvedPayroll = (reportData.hours ?? [])
      .filter((entry) => entry.status === 'approved')
      .reduce((total, entry) => (
        total + (Number(entry.hours) || 0) * (Number(memberById[entry.memberId]?.internalRateMxn) || 0)
      ), 0)
    const actualTechnologyCosts = Math.max(0, (Number(reportData.budgetExercised) || 0) - approvedPayroll)
    const budget = Number(reportData.budget) || 0
    const exercised = Number(reportData.budgetExercised) || 0
    const financialRows = [
      { id: 'authorized-budget', label: 'Presupuesto autorizado', amount: budget },
      { id: 'exercised-budget', label: 'Presupuesto ejercido', amount: exercised },
      { id: 'available-budget', label: 'Saldo disponible', amount: budget - exercised },
      { id: 'approved-payroll', label: 'Costo interno de horas aprobadas', amount: approvedPayroll },
      { id: 'technology-costs', label: 'Costos tecnológicos ejecutados', amount: actualTechnologyCosts },
    ]

    return financialRows.map((row) => ({
      ...row,
      date: new Date().toISOString().slice(0, 10),
      amountLabel: formatCurrency(row.amount, 'MXN'),
      currency,
    }))
  }

  if (reportType === 'changes') {
    return (reportData.modifications ?? []).map((item) => ({
      id: item.id,
      date: String(item.requestedAt ?? '').slice(0, 10),
      type: item.type,
      summary: item.summary,
      impact: `${Number(item.impactDays) || 0} días`,
      status: reportStatusLabels[item.status] ?? item.status,
    }))
  }

  return (reportData.hours ?? []).map((entry) => ({
    id: entry.id,
    date: entry.date,
    collaborator: memberById[entry.memberId]?.name ?? 'Sin asignar',
    task: entry.task,
    hours: `${formatNumber(entry.hours)} h`,
    progress: `${Number(entry.progress) || 0}%`,
    status: reportStatusLabels[entry.status] ?? entry.status,
  }))
}

const getReportColumns = (reportType) => {
  if (reportType === 'progress') {
    return [
      { key: 'deliverable', label: 'Entregable' },
      { key: 'responsible', label: 'Responsable' },
      { key: 'dueDate', label: 'Fecha límite' },
      { key: 'progress', label: 'Avance' },
      { key: 'status', label: 'Estado' },
    ]
  }
  if (reportType === 'financial') {
    return [
      { key: 'label', label: 'Concepto' },
      { key: 'amountLabel', label: 'Importe' },
    ]
  }
  if (reportType === 'changes') {
    return [
      { key: 'type', label: 'Tipo' },
      { key: 'summary', label: 'Solicitud' },
      { key: 'impact', label: 'Impacto en tiempo' },
      { key: 'status', label: 'Estado' },
    ]
  }
  return [
    { key: 'collaborator', label: 'Colaborador' },
    { key: 'task', label: 'Actividad' },
    { key: 'hours', label: 'Horas' },
    { key: 'progress', label: 'Avance' },
    { key: 'status', label: 'Validación' },
  ]
}

const FichaTecnicaReportes = () => {
  const {
    proyectoActivoId: activeProjectId,
    proyectoActivo: activeProject,
    recargarProyectos: refreshProjects,
  } = useOutletContext()
  const { usuario: user, moneda: currency, formatearMoneda: formatCurrency } = useContext(Contexto)
  const [activeTab, setActiveTab] = useState('technical')
  const [reportData, setReportData] = useState(null)
  const [reportType, setReportType] = useState('progress')
  const [reportFormat, setReportFormat] = useState('PDF')
  const [reportSearch, setReportSearch] = useState('')
  const [dateRange, setDateRange] = useState({ start: '', end: '' })
  const [recentReports, setRecentReports] = useState([])
  const [hasPreview, setHasPreview] = useState(false)
  const [closureSummary, setClosureSummary] = useState('')
  const [isCloseModalOpen, setIsCloseModalOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(Boolean(activeProjectId))
  const [isClosing, setIsClosing] = useState(false)
  const [error, setError] = useState('')

  const fetchReportData = useCallback(async () => {
    if (!activeProjectId) return null
    return unwrapApiResponse(await httpClient.get(
        `/pm/reports?projectId=${encodeURIComponent(activeProjectId)}`,
    ))
  }, [activeProjectId])

  useEffect(() => {
    let isMounted = true
    const loadReportData = async () => {
      if (!activeProjectId) {
        setReportData(null)
        setIsLoading(false)
        return
      }

      setIsLoading(true)
      setError('')
      try {
        const result = await fetchReportData()
        if (isMounted) setReportData(result)
      } catch (requestError) {
        if (isMounted) setError(requestError.message || 'No se pudo cargar la ficha técnica del proyecto.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadReportData()
    return () => {
      isMounted = false
    }
  }, [activeProjectId, fetchReportData])

  const project = reportData?.project ?? activeProject
  const projectName = project?.name ?? 'Proyecto activo'
  const team = reportData?.team ?? []
  const deliverables = reportData?.deliverables ?? []
  const projectHours = reportData?.hours ?? []
  const modifications = reportData?.modifications ?? []
  const reportRows = useMemo(
    () => makeReportRows(reportType, reportData, currency, formatCurrency),
    [currency, formatCurrency, reportData, reportType],
  )
  const filteredReportRows = useMemo(() => {
    const normalizedSearch = reportSearch.trim().toLocaleLowerCase('es-MX')
    return reportRows.filter((row) => {
      const matchesSearch = !normalizedSearch
        || Object.values(row).join(' ').toLocaleLowerCase('es-MX').includes(normalizedSearch)
      const rowDate = String(row.date ?? '')
      const matchesStart = !dateRange.start || !rowDate || rowDate >= dateRange.start
      const matchesEnd = !dateRange.end || !rowDate || rowDate <= dateRange.end
      return matchesSearch && matchesStart && matchesEnd
    })
  }, [dateRange, reportRows, reportSearch])
  const reportColumns = useMemo(() => getReportColumns(reportType), [reportType])
  const allApprovedDeliverables = deliverables.length > 0
    && deliverables.every((item) => item.status === 'approved')
  const allHoursReconciled = projectHours.every((entry) => entry.status === 'approved')
  const budgetIsWithinLimit = Number(reportData?.budget) > 0
    && Number(reportData?.budgetExercised) <= Number(reportData?.budget)
  const noPendingModifications = !modifications.some((item) => item.status === 'pending')
  const fallbackReadiness = [
    {
      id: 'deliverables',
      label: 'Todos los entregables están aprobados',
      complete: allApprovedDeliverables,
      detail: `${deliverables.filter((item) => item.status === 'approved').length} de ${deliverables.length} aprobados`,
    },
    {
      id: 'hours',
      label: 'Las horas están conciliadas',
      complete: allHoursReconciled,
      detail: `${projectHours.filter((entry) => entry.status !== 'approved').length} registros por validar o corregir`,
    },
    {
      id: 'budget',
      label: 'El presupuesto está dentro del monto autorizado',
      complete: budgetIsWithinLimit,
      detail: `${formatCurrency(reportData?.budgetExercised ?? 0, 'MXN')} ejercidos de ${formatCurrency(reportData?.budget ?? 0, 'MXN')}`,
    },
    {
      id: 'modifications',
      label: 'No hay modificaciones pendientes',
      complete: noPendingModifications,
      detail: `${modifications.filter((item) => item.status === 'pending').length} solicitudes pendientes`,
    },
  ]
  const closureReadiness = reportData?.closureReadiness ?? fallbackReadiness
  const canCloseProject = closureReadiness.length > 0
    && closureReadiness.every((item) => item.complete)
  const isProjectClosed = project?.status === 'Cerrado'
  const approvedHours = projectHours
    .filter((entry) => entry.status === 'approved')
    .reduce((total, entry) => total + (Number(entry.hours) || 0), 0)
  const projectProgress = Number(reportData?.progress ?? project?.progress) || 0
  const closureMetrics = [
    { label: 'Avance general', value: `${projectProgress}%` },
    { label: 'Presupuesto ejecutado', value: formatCurrency(reportData?.budgetExercised ?? 0, 'MXN') },
    { label: 'Entregables aprobados', value: `${deliverables.filter((item) => item.status === 'approved').length} / ${deliverables.length}` },
    { label: 'Horas aprobadas', value: `${formatNumber(approvedHours)} h` },
  ]

  const handleGeneratePreview = () => {
    const selectedReport = reportOptions.find((option) => option.id === reportType)
    const timestamp = new Date().toISOString()
    setHasPreview(true)
    setRecentReports((current) => [{
      id: `${Date.now()}-${reportType}`,
      name: `${selectedReport?.label ?? 'Reporte'} · ${projectName}`,
      generatedBy: user?.name ?? 'Project Manager',
      generatedAt: timestamp,
      format: reportFormat,
      type: reportType,
    }, ...current])
  }

  const handleOpenRecentReport = (report) => {
    setReportType(report.type)
    setHasPreview(true)
    setActiveTab('reports')
  }

  const handleCloseProject = async ({ password, closureSummary: finalSummary }) => {
    if (!canCloseProject || isProjectClosed || !activeProjectId) return

    setIsClosing(true)
    setError('')
    setClosureSummary(finalSummary)
    try {
      const response = unwrapApiResponse(await httpClient.post(
        `/pm/projects/${encodeURIComponent(activeProjectId)}/close`,
        {
          projectId: activeProjectId,
          password,
          closedBy: user?.name ?? 'Project Manager',
          closureSummary: finalSummary,
        },
      ))
      if (response?.project) {
        setReportData((current) => current ? { ...current, project: response.project } : current)
      }

      let refreshError = ''
      try {
        await refreshProjects()
      } catch (requestError) {
        refreshError = requestError.message || 'No se pudo actualizar el estado del encabezado.'
      }
      setIsCloseModalOpen(false)
      await Swal.fire({
        icon: refreshError ? 'warning' : 'success',
        title: refreshError ? 'Proyecto cerrado' : 'Cierre completado',
        text: refreshError
          ? `El proyecto quedó cerrado, pero no se actualizó el encabezado: ${refreshError}`
          : 'El proyecto quedó cerrado y sus acciones de edición están bloqueadas.',
        confirmButtonText: 'Entendido',
      })
    } catch (requestError) {
      setError(requestError.message || 'No se pudo cerrar el proyecto.')
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo cerrar el proyecto',
        text: requestError.message || 'Verifica los requisitos y vuelve a intentarlo.',
        confirmButtonText: 'Aceptar',
      })
    } finally {
      setIsClosing(false)
    }
  }

  const recentReportColumns = [
    { key: 'name', label: 'Nombre del reporte' },
    { key: 'generatedBy', label: 'Generado por' },
    {
      key: 'generatedAt',
      label: 'Fecha',
      accessor: (report) => formatDate(report.generatedAt),
    },
    { key: 'format', label: 'Formato' },
    {
      key: 'actions',
      label: 'Acciones',
      render: (report) => (
        <button
          className="pm-secondary-button pm-small-button"
          onClick={() => handleOpenRecentReport(report)}
          type="button"
        >
          Ver reporte
        </button>
      ),
      exportValue: () => '',
    },
  ]

  return (
    <section className="pm-page pm-technical-page">
      <header className="pm-page-header">
        <div>
          <span className="pm-eyebrow">DOCUMENTACIÓN Y CONTROL</span>
          <h1>Ficha Técnica y Reportes</h1>
          <p>Resumen, exportaciones y cierre administrativo de {projectName}.</p>
        </div>
        <span className={`pm-status-pill${isProjectClosed ? ' pm-status-pill--closed' : ''}`}>
          <i /> {project?.status ?? 'Sin estado'}
        </span>
      </header>

      {error && <div className="pm-alert" role="alert">{error}</div>}
      {isLoading && <div className="pm-empty-state">Cargando información del proyecto…</div>}
      {!activeProjectId && <div className="pm-empty-state">Selecciona un proyecto activo desde el encabezado.</div>}

      {activeProjectId && !isLoading && (
        <>
          <div aria-label="Secciones de ficha técnica y reportes" className="pm-report-tabs" role="tablist">
            {tabs.map((tab) => (
              <button
                aria-controls={`pm-report-panel-${tab.id}`}
                aria-selected={activeTab === tab.id}
                className={`pm-report-tab${activeTab === tab.id ? ' pm-report-tab--active' : ''}`}
                id={`pm-report-tab-${tab.id}`}
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                role="tab"
                type="button"
              >
                <i aria-hidden="true" className={`fa-solid ${tab.icon}`} />
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'technical' && (
            <section
              aria-labelledby="pm-report-tab-technical"
              className="pm-report-tab-panel"
              id="pm-report-panel-technical"
              role="tabpanel"
            >
              <div className="pm-report-summary-grid">
                <article className="pm-panel pm-technical-summary">
                  <div className="pm-panel-heading">
                    <div>
                      <span className="pm-eyebrow">RESUMEN TÉCNICO</span>
                      <h2>{projectName}</h2>
                    </div>
                    <span className={`pm-status-pill${isProjectClosed ? ' pm-status-pill--closed' : ''}`}>
                      <i /> {project?.status ?? 'Sin estado'}
                    </span>
                  </div>
                  <p className="pm-technical-scope">{project?.scope ?? 'No se ha registrado el alcance del proyecto.'}</p>
                  <dl className="pm-technical-details">
                    <div><dt>Cliente</dt><dd>{project?.client ?? 'Sin asignar'}</dd></div>
                    <div><dt>PM responsable</dt><dd>{project?.manager ?? 'Sin asignar'}</dd></div>
                    <div><dt>Arquitectura</dt><dd>{project?.architecture ?? 'Por definir'}</dd></div>
                    <div><dt>Inicio</dt><dd>{formatProjectDate(project?.startDate)}</dd></div>
                    <div><dt>Fin estimado</dt><dd>{formatProjectDate(project?.estimatedEndDate)}</dd></div>
                    <div className="pm-technical-detail-wide">
                      <dt>Stack tecnológico</dt>
                      <dd className="pm-technical-tags">
                        {(project?.stack ?? []).length
                          ? project.stack.map((technology) => <span key={technology}>{technology}</span>)
                          : 'Por definir'}
                      </dd>
                    </div>
                    <div className="pm-technical-detail-wide">
                      <dt>Entornos</dt>
                      <dd>{(project?.environments ?? []).join(' · ') || 'Por definir'}</dd>
                    </div>
                    <div className="pm-technical-detail-wide">
                      <dt>Repositorio</dt>
                      <dd>
                        {project?.repository
                          ? <a href={project.repository} rel="noreferrer" target="_blank">{project.repository}</a>
                          : 'No registrado'}
                      </dd>
                    </div>
                  </dl>
                </article>

                <article className="pm-panel pm-technical-documents">
                  <div className="pm-panel-heading">
                    <div>
                      <span className="pm-eyebrow">DOCUMENTACIÓN Y REFERENCIAS</span>
                      <h2>Enlaces del proyecto</h2>
                    </div>
                    <span className="pm-count-chip">
                      <i className="fa-solid fa-link" /> {(project?.technicalDocuments ?? []).length}
                    </span>
                  </div>
                  <div className="pm-document-list">
                    {(project?.technicalDocuments ?? []).map((document) => (
                      <div className="pm-document-row" key={document.id}>
                        <span className="pm-document-icon"><i className="fa-regular fa-file-lines" /></span>
                        <span className="pm-document-copy">
                          <strong>{document.name}</strong>
                          <small>{document.type}</small>
                        </span>
                        {document.href
                          ? (
                            <a aria-label={`Abrir ${document.name}`} className="pm-icon-button" href={document.href} rel="noreferrer" target="_blank">
                              <i className="fa-solid fa-arrow-up-right-from-square" />
                            </a>
                          )
                          : <span className="pm-muted-cell">Referencia interna</span>}
                      </div>
                    ))}
                    {!project?.technicalDocuments?.length && (
                      <p className="pm-empty-inline">Aún no hay documentos o enlaces de referencia.</p>
                    )}
                  </div>
                </article>
              </div>

              <div className="pm-inline-metrics pm-technical-metrics">
                <div className="pm-inline-metric">
                  <span>Avance ponderado</span>
                  <strong>{projectProgress}%</strong>
                  <div className="pm-progress-track"><span style={{ width: `${Math.min(100, Math.max(0, projectProgress))}%` }} /></div>
                </div>
                <div className="pm-inline-metric">
                  <span>Horas aprobadas / estimadas</span>
                  <strong>{formatNumber(approvedHours)} / {formatNumber(reportData?.hoursEstimated ?? project?.estimatedHours ?? 0)} h</strong>
                </div>
                <div className="pm-inline-metric">
                  <span>Presupuesto autorizado · {currency}</span>
                  <strong>{formatCurrency(reportData?.budget ?? project?.budget ?? 0, 'MXN')}</strong>
                </div>
                <div className="pm-inline-metric">
                  <span>Equipo asignado</span>
                  <strong>{team.length} integrantes</strong>
                </div>
              </div>

              <section className="pm-panel pm-list-panel">
                <div className="pm-panel-heading pm-list-heading">
                  <div><span className="pm-eyebrow">RECURSOS</span><h2>Equipo del proyecto</h2></div>
                  <span className="pm-count-chip"><i className="fa-solid fa-users" /> {team.length} integrantes</span>
                </div>
                <DataTable
                  ariaLabel="Equipo técnico del proyecto"
                  columns={[
                    { key: 'name', label: 'Integrante' },
                    { key: 'profile', label: 'Perfil técnico' },
                    { key: 'estimatedHours', label: 'Horas estimadas', accessor: (member) => `${formatNumber(member.estimatedHours)} h` },
                    { key: 'commercialRateMxn', label: 'Tarifa comercial / h', accessor: (member) => formatCurrency(member.commercialRateMxn, 'MXN') },
                  ]}
                  emptyMessage="No hay integrantes asignados."
                  rows={team}
                />
              </section>
            </section>
          )}

          {activeTab === 'reports' && (
            <section
              aria-labelledby="pm-report-tab-reports"
              className="pm-report-tab-panel"
              id="pm-report-panel-reports"
              role="tabpanel"
            >
              <section className="pm-panel pm-report-generator">
                <div className="pm-panel-heading">
                  <div><span className="pm-eyebrow">GENERAR REPORTE</span><h2>Define los datos a consultar</h2></div>
                </div>
                <div className="pm-report-options">
                  <label className="pm-form-field">
                    <span>Tipo de reporte</span>
                    <select onChange={(event) => {
                      setReportType(event.target.value)
                      setHasPreview(false)
                    }} value={reportType}>
                      {reportOptions.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                    </select>
                  </label>
                  <label className="pm-form-field">
                    <span>Formato de referencia</span>
                    <select onChange={(event) => setReportFormat(event.target.value)} value={reportFormat}>
                      <option>PDF</option>
                      <option>CSV</option>
                      <option>Excel</option>
                    </select>
                  </label>
                  <label className="pm-form-field">
                    <span>Fecha inicial</span>
                    <input onChange={(event) => setDateRange((current) => ({ ...current, start: event.target.value }))} type="date" value={dateRange.start} />
                  </label>
                  <label className="pm-form-field">
                    <span>Fecha final</span>
                    <input onChange={(event) => setDateRange((current) => ({ ...current, end: event.target.value }))} type="date" value={dateRange.end} />
                  </label>
                  <button className="pm-primary-button pm-report-preview-button" onClick={handleGeneratePreview} type="button">
                    <i className="fa-solid fa-eye" /> Generar vista previa
                  </button>
                </div>
              </section>

              {hasPreview && (
                <section className="pm-panel pm-list-panel">
                  <div className="pm-panel-heading pm-list-heading">
                    <div>
                      <span className="pm-eyebrow">VISTA PREVIA · {projectName}</span>
                      <h2>{reportOptions.find((option) => option.id === reportType)?.label}</h2>
                    </div>
                    <span className="pm-count-chip"><i className="fa-solid fa-coins" /> Moneda {currency}</span>
                  </div>
                  <div className="pm-list-toolbar">
                    <SearchInput
                      label="Buscar en vista previa"
                      onChange={setReportSearch}
                      placeholder="Buscar en los datos del reporte…"
                      value={reportSearch}
                    />
                    <ExportToolbar
                      columns={reportColumns}
                      filename={`reporte-${reportType}-${activeProjectId}`}
                      rows={filteredReportRows}
                    />
                  </div>
                  <DataTable
                    ariaLabel="Vista previa del reporte"
                    className="admin-print-target"
                    columns={reportColumns}
                    emptyMessage="No hay registros con los filtros seleccionados."
                    rows={filteredReportRows}
                  />
                  <div className="admin-table-footer">
                    <span>{filteredReportRows.length} de {reportRows.length} registros</span>
                    <span>Los botones Excel y CSV exportan los datos filtrados.</span>
                  </div>
                </section>
              )}

              <section className="pm-panel pm-list-panel">
                <div className="pm-panel-heading pm-list-heading">
                  <div><span className="pm-eyebrow">HISTORIAL</span><h2>Reportes recientes</h2></div>
                  <span className="pm-count-chip"><i className="fa-solid fa-clock-rotate-left" /> {recentReports.length}</span>
                </div>
                <DataTable
                  ariaLabel="Reportes recientes generados"
                  columns={recentReportColumns}
                  emptyMessage="Los reportes que generes en esta sesión aparecerán aquí."
                  rows={recentReports}
                />
              </section>
            </section>
          )}

          {activeTab === 'closure' && (
            <section
              aria-labelledby="pm-report-tab-closure"
              className="pm-report-tab-panel"
              id="pm-report-panel-closure"
              role="tabpanel"
            >
              <section className="pm-panel pm-closure-summary">
                <div className="pm-panel-heading">
                  <div><span className="pm-eyebrow">RESUMEN DE CIERRE DEL PROYECTO</span><h2>{projectName}</h2></div>
                  <span className={`pm-status-pill${isProjectClosed ? ' pm-status-pill--closed' : ''}`}>
                    <i /> {isProjectClosed ? 'Cerrado' : 'En revisión'}
                  </span>
                </div>
                <div className="pm-closure-metrics">
                  <div><span>Estado final</span><strong>{isProjectClosed ? 'Completado' : project?.status ?? 'Pendiente'}</strong></div>
                  <div><span>Presupuesto ejecutado</span><strong>{formatCurrency(reportData?.budgetExercised ?? 0, 'MXN')}</strong></div>
                  <div><span>Fecha de cierre</span><strong>{project?.closedAt ? formatDate(project.closedAt) : 'Pendiente'}</strong></div>
                  <div><span>Total de horas válidas</span><strong>{formatNumber(approvedHours)} h</strong></div>
                </div>
              </section>

              <section className="pm-panel pm-closure-checklist">
                <div className="pm-panel-heading">
                  <div><span className="pm-eyebrow">VALIDACIÓN PREVIA</span><h2>Requisitos para cerrar</h2></div>
                  <span className="pm-count-chip">
                    <i className="fa-solid fa-list-check" />
                    {closureReadiness.filter((item) => item.complete).length}/{closureReadiness.length} listos
                  </span>
                </div>
                <div className="pm-closure-check-list">
                  {closureReadiness.map((item) => (
                    <div className={`pm-closure-check${item.complete ? ' pm-closure-check--complete' : ''}`} key={item.id}>
                      <span className="pm-closure-check-icon">
                        <i className={`fa-solid ${item.complete ? 'fa-circle-check' : 'fa-circle-xmark'}`} />
                      </span>
                      <span><strong>{item.label}</strong><small>{item.detail}</small></span>
                      <span className="pm-closure-check-state">{item.complete ? 'Validado' : 'Pendiente'}</span>
                    </div>
                  ))}
                </div>
                <div className="pm-closure-deliverables">
                  <h3>Entregables validados</h3>
                  {deliverables.map((item) => (
                    <div className="pm-closure-deliverable" key={item.id}>
                      <span className={item.status === 'approved' ? 'pm-check-indicator pm-check-indicator--done' : 'pm-check-indicator'}>
                        <i className={`fa-solid ${item.status === 'approved' ? 'fa-check' : 'fa-minus'}`} />
                      </span>
                      <span>{item.title}</span>
                      <small>{reportStatusLabels[item.status] ?? item.status}</small>
                    </div>
                  ))}
                  {!deliverables.length && <p className="pm-empty-inline">No hay entregables para validar.</p>}
                </div>
                <label className="pm-form-field pm-closure-comments">
                  <span>Comentarios del cierre</span>
                  <textarea
                    disabled={isProjectClosed}
                    onChange={(event) => setClosureSummary(event.target.value)}
                    placeholder="Resumen final de entrega, observaciones o acuerdos…"
                    rows="3"
                    value={closureSummary || project?.closureSummary || ''}
                  />
                </label>
                {user?.isDevelopmentFallback && !isProjectClosed && (
                  <p className="pm-development-note">
                    En la sesión demo, la contraseña se solicita y el respaldo local valida que no esté vacía. La validación real de identidad corresponde al servidor.
                  </p>
                )}
                {isProjectClosed && (
                  <div className="pm-closed-notice" role="status">
                    <i className="fa-solid fa-lock" /> Proyecto cerrado el {formatProjectDate(project.closedAt)}. Las acciones de edición están bloqueadas.
                  </div>
                )}
                <div className="pm-closure-actions">
                  <button
                    className="pm-primary-button pm-danger-button"
                    disabled={!canCloseProject || isProjectClosed || isClosing}
                    onClick={() => setIsCloseModalOpen(true)}
                    type="button"
                  >
                    <i className={`fa-solid ${isClosing ? 'fa-spinner fa-spin' : isProjectClosed ? 'fa-lock' : 'fa-file-circle-check'}`} />
                    {isClosing ? 'Cerrando proyecto…' : isProjectClosed ? 'Proyecto cerrado' : 'Cerrar proyecto definitivamente'}
                  </button>
                  {!canCloseProject && !isProjectClosed && (
                    <span className="pm-closure-hint">Completa los requisitos pendientes antes de solicitar el cierre.</span>
                  )}
                </div>
              </section>
            </section>
          )}
        </>
      )}
      <CierreProyectoModal
        initialSummary={closureSummary || project?.closureSummary || ''}
        isSaving={isClosing}
        metrics={closureMetrics}
        onClose={() => setIsCloseModalOpen(false)}
        onSubmit={handleCloseProject}
        open={isCloseModalOpen && canCloseProject && !isProjectClosed}
        projectName={projectName}
      />
    </section>
  )
}

export { FichaTecnicaReportes }
export default FichaTecnicaReportes
