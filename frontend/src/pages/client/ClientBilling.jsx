import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Swal from 'sweetalert2'
import { httpClient } from '../../api/httpClient.jsx'
import { DataTable } from '../../components/shared/DataTable.jsx'
import { ExportToolbar } from '../../components/shared/ExportToolbar.jsx'
import { SearchInput } from '../../components/shared/SearchInput.jsx'
import { ProjectKpiCard } from '../../components/pm/ProjectKpiCard.jsx'
import { useCurrency } from '../../hooks/useCurrency.jsx'
import { useForm } from '../../hooks/useForm.jsx'
import { unwrapApiResponse } from '../../utils/apiResponse.jsx'
import { formatDate, formatNumber } from '../../utils/formatters.jsx'
import '../../styles/pm.css'
import '../../styles/client.css'

const clientBillingFilters = { search: '' }

const invoiceStatusLabels = {
  paid: 'Pagada',
  pending: 'Pendiente',
  overdue: 'Vencida',
}

const localDateFormat = (value) => {
  if (!value) return 'Sin fecha'
  const dateOnlyMatch = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!dateOnlyMatch) return formatDate(value)
  const [, year, month, day] = dateOnlyMatch
  return new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })
    .format(new Date(Number(year), Number(month) - 1, Number(day)))
}

const escapeHtml = (value) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;')

const mapCondicionToInvoice = (condicion, index, presupuesto, proyecto) => {
  const porcentaje = Number(condicion.porcentaje ?? 0) || 0
  const baseTotal = Number(presupuesto.precio_total_propuesta ?? presupuesto.subtotal_antes_impuestos ?? 0) || 0
  const rawTotal = Number(condicion.monto ?? condicion.importe ?? 0) || (baseTotal * porcentaje / 100)
  const ivaRate = Number(presupuesto.tasa_iva ?? 16) / 100
  const subtotal = ivaRate > 0 ? Math.round((rawTotal / (1 + ivaRate)) * 100) / 100 : rawTotal
  const tax = Math.round((rawTotal - subtotal) * 100) / 100

  const rawEstado = String(condicion.estado ?? 'pendiente').toLowerCase()
  let status = 'pending'
  if (['pagado', 'paid', 'liquidado'].includes(rawEstado)) status = 'paid'
  else if (['vencido', 'overdue'].includes(rawEstado)) status = 'overdue'

  return {
    id: condicion.id ?? `HITO-${index + 1}`,
    concept: condicion.concepto ?? condicion.descripcion ?? condicion.hito ?? `Exhibición ${index + 1} (${porcentaje}%)`,
    issuedAt: condicion.fecha_emision ?? presupuesto.created_at ?? proyecto.fecha_inicio_programada,
    dueAt: condicion.fecha_estimada ?? condicion.fecha_vencimiento ?? proyecto.fecha_fin_programada,
    paidAt: condicion.fecha_pago ?? condicion.updated_at,
    subtotalMxn: subtotal,
    taxMxn: tax,
    totalMxn: Math.round(rawTotal * 100) / 100,
    status,
    paymentReference: condicion.referencia_pago ?? `REC-${proyecto.codigo ?? proyecto.id}-${index + 1}`,
  }
}

const ClientBilling = () => {
  const { activeProjectId, activeProject } = useOutletContext()
  const { currency, formatCurrency } = useCurrency()
  const { values, setFieldValue } = useForm(clientBillingFilters)
  const [statusFilter, setStatusFilter] = useState('all')
  const [projectPayload, setProjectPayload] = useState(null)
  const [paidDatesById, setPaidDatesById] = useState({})
  const [isLoading, setIsLoading] = useState(Boolean(activeProjectId))
  const [isDownloadingId, setIsDownloadingId] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true
    const loadBilling = async () => {
      if (!activeProjectId) return
      setIsLoading(true)
      setError('')
      try {
        const data = unwrapApiResponse(await httpClient.get(
          `/cliente/proyectos/${encodeURIComponent(activeProjectId)}`,
        ))
        if (isMounted) setProjectPayload(data)
      } catch (requestError) {
        if (isMounted) setError(requestError.message || 'No se pudo cargar el estado de cuenta.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadBilling()
    return () => {
      isMounted = false
    }
  }, [activeProjectId])

  const rawProyecto = useMemo(
    () => projectPayload?.proyecto ?? {},
    [projectPayload],
  )
  const presupuestoVigente = useMemo(
    () => rawProyecto.presupuesto_vigente ?? rawProyecto.presupuestoVigente ?? {},
    [rawProyecto],
  )
  const deliverables = useMemo(
    () => (Array.isArray(rawProyecto.entregables) ? rawProyecto.entregables : []),
    [rawProyecto],
  )

  const invoices = useMemo(() => {
    const condiciones = Array.isArray(presupuestoVigente.condiciones_pago)
      ? presupuestoVigente.condiciones_pago
      : Array.isArray(presupuestoVigente.condicionesPago) ? presupuestoVigente.condicionesPago : []

    if (condiciones.length > 0) {
      return condiciones.map((cond, idx) => {
        const mapped = mapCondicionToInvoice(cond, idx, presupuestoVigente, rawProyecto)
        if (paidDatesById[mapped.id]) {
          return { ...mapped, status: 'paid', paidAt: paidDatesById[mapped.id] }
        }
        return mapped
      })
    }

    const total = Number(presupuestoVigente.precio_total_propuesta ?? presupuestoVigente.subtotal_antes_impuestos ?? 0) || 0
    if (total <= 0) return []
    const subtotal = Number(presupuestoVigente.subtotal_antes_impuestos ?? total) || total
    const tax = Math.max(0, Math.round((total - subtotal) * 100) / 100)
    const id = `PRES-${presupuestoVigente.id ?? 1}`
    return [{
      id,
      concept: `Propuesta económica vigente (${presupuestoVigente.version ?? 'v1'})`,
      issuedAt: presupuestoVigente.created_at ?? rawProyecto.fecha_inicio_programada,
      dueAt: rawProyecto.fecha_fin_programada,
      paidAt: paidDatesById[id] ?? null,
      subtotalMxn: subtotal,
      taxMxn: tax,
      totalMxn: total,
      status: paidDatesById[id] ? 'paid' : 'pending',
      paymentReference: `REC-${rawProyecto.codigo ?? rawProyecto.id}-01`,
    }]
  }, [paidDatesById, presupuestoVigente, rawProyecto])

  const filteredInvoices = useMemo(() => {
    const query = values.search.trim().toLocaleLowerCase('es-MX')
    return invoices.filter((invoice) => {
      const matchesSearch = !query
        || `${invoice.concept} ${invoice.id} ${invoiceStatusLabels[invoice.status] ?? invoice.status}`
          .toLocaleLowerCase('es-MX')
          .includes(query)
      const matchesStatus = statusFilter === 'all' || invoice.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [invoices, statusFilter, values.search])

  const authorizedAmountMxn = Number(
    presupuestoVigente.precio_total_propuesta
    ?? presupuestoVigente.subtotal_antes_impuestos
    ?? invoices.reduce((acc, inv) => acc + inv.totalMxn, 0),
  ) || 0

  const paidAmountMxn = useMemo(
    () => invoices.filter((inv) => inv.status === 'paid').reduce((acc, inv) => acc + inv.totalMxn, 0),
    [invoices],
  )

  const balanceDueMxn = Math.max(0, Math.round((authorizedAmountMxn - paidAmountMxn) * 100) / 100)

  const handlePayInvoice = async (invoice) => {
    const confirmation = await Swal.fire({
      icon: 'warning',
      title: 'Confirmar pago',
      text: `Se registrará el pago de ${formatCurrency(invoice.totalMxn, 'MXN')} por "${invoice.concept}".`,
      showCancelButton: true,
      confirmButtonText: 'Pagar factura',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#2563eb',
    })
    if (!confirmation.isConfirmed) return

    const paidDate = new Date().toISOString().slice(0, 10)
    setPaidDatesById((current) => ({ ...current, [invoice.id]: paidDate }))
    await Swal.fire({
      icon: 'success',
      title: 'Pago registrado',
      text: `Referencia: ${invoice.paymentReference}`,
      confirmButtonText: 'Aceptar',
    })
  }

  const downloadReceipt = async (invoice) => {
    setIsDownloadingId(invoice.id)
    try {
      const projectName = rawProyecto.nombre ?? activeProject?.name ?? 'Proyecto SGP'
      const content = `<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><title>Comprobante ${escapeHtml(invoice.paymentReference)}</title>
<style>body{font:16px/1.5 Arial,sans-serif;max-width:720px;margin:48px auto;padding:24px;color:#0f172a}h1{color:#1e3a8a}table{width:100%;border-collapse:collapse;margin:24px 0}td{padding:10px;border-bottom:1px solid #cbd5e1}.amount{text-align:right;font-weight:700}.note{color:#475569}</style></head>
<body><h1>Comprobante de pago</h1><p class="note">Referencia: ${escapeHtml(invoice.paymentReference)}</p>
<p>Proyecto: ${escapeHtml(projectName)}</p><p>Concepto: ${escapeHtml(invoice.concept)}</p>
<table><tr><td>Subtotal</td><td class="amount">${escapeHtml(formatCurrency(invoice.subtotalMxn, 'MXN'))}</td></tr>
<tr><td>IVA</td><td class="amount">${escapeHtml(formatCurrency(invoice.taxMxn, 'MXN'))}</td></tr>
<tr><td>Total pagado</td><td class="amount">${escapeHtml(formatCurrency(invoice.totalMxn, 'MXN'))}</td></tr>
<tr><td>Fecha de pago</td><td class="amount">${escapeHtml(localDateFormat(invoice.paidAt))}</td></tr></table>
<p class="note">Comprobante generado desde el portal de cliente.</p></body></html>`
      const file = new Blob([content], { type: 'text/html;charset=utf-8' })
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = `comprobante-${invoice.paymentReference}.html`
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      await Swal.fire({
        icon: 'success',
        title: 'Comprobante descargado',
        text: 'Puedes abrir el archivo HTML o imprimirlo como PDF.',
        timer: 1800,
        showConfirmButton: false,
      })
    } finally {
      setIsDownloadingId('')
    }
  }

  const invoiceColumns = [
    { key: 'concept', label: 'Concepto' },
    {
      key: 'issuedAt',
      label: 'Emisión',
      className: 'admin-cell-nowrap',
      accessor: (invoice) => localDateFormat(invoice.issuedAt),
    },
    {
      key: 'dueAt',
      label: 'Vencimiento',
      className: 'admin-cell-nowrap',
      accessor: (invoice) => localDateFormat(invoice.dueAt),
    },
    {
      key: 'subtotalMxn',
      label: 'Subtotal',
      className: 'admin-cell-nowrap',
      accessor: (invoice) => formatCurrency(invoice.subtotalMxn, 'MXN'),
    },
    {
      key: 'taxMxn',
      label: 'IVA (16%)',
      className: 'admin-cell-nowrap',
      accessor: (invoice) => formatCurrency(invoice.taxMxn, 'MXN'),
    },
    {
      key: 'totalMxn',
      label: 'Total',
      className: 'admin-cell-nowrap',
      accessor: (invoice) => formatCurrency(invoice.totalMxn, 'MXN'),
    },
    {
      key: 'status',
      label: 'Estado',
      render: (invoice) => (
        <span className={`client-status client-status--${invoice.status}`}>
          {invoiceStatusLabels[invoice.status] ?? invoice.status}
        </span>
      ),
      exportValue: (invoice) => invoiceStatusLabels[invoice.status] ?? invoice.status,
    },
    {
      key: 'actions',
      label: 'Acciones',
      render: (invoice) => (
        <div className="client-row-actions">
          {invoice.status === 'paid'
            ? (
              <button
                className="pm-secondary-button pm-small-button"
                disabled={isDownloadingId === invoice.id}
                onClick={() => downloadReceipt(invoice)}
                type="button"
              >
                <i className={`fa-solid ${isDownloadingId === invoice.id ? 'fa-spinner fa-spin' : 'fa-download'}`} />
                Descargar comprobante
              </button>
            )
            : (
              <button
                className="pm-primary-button pm-small-button"
                onClick={() => handlePayInvoice(invoice)}
                type="button"
              >
                <i className="fa-solid fa-credit-card" />
                Pagar Factura
              </button>
            )}
        </div>
      ),
      exportValue: (invoice) => invoice.status === 'paid' ? 'Comprobante disponible' : 'Pago disponible',
    },
  ]

  const completedMilestones = deliverables.filter(
    (d) => ['aprobada', 'aprobado'].includes(String(d.estado_aprobacion_cliente ?? '').toLowerCase()),
  ).length
  const totalMilestones = deliverables.length
  const progress = Math.round(Number(
    projectPayload?.avance_general
    ?? rawProyecto.avance_general_validado
    ?? activeProject?.progress
    ?? 0,
  ) || 0)

  const budgetPercent = authorizedAmountMxn > 0
    ? Math.min(100, (paidAmountMxn / authorizedAmountMxn) * 100)
    : 0

  const nextDeliverable = deliverables.find(
    (d) => !['aprobada', 'aprobado'].includes(String(d.estado_aprobacion_cliente ?? '').toLowerCase()),
  )

  return (
    <section className="pm-page client-page">
      <header className="pm-page-header">
        <div>
          <span className="pm-eyebrow">SEGUIMIENTO FINANCIERO</span>
          <h1>Reportes y Facturación</h1>
          <p>Consulta el avance ejecutivo y el estado de cuenta de {rawProyecto.nombre ?? activeProject?.name ?? 'tu proyecto'}.</p>
        </div>
        <span className="pm-status-pill"><i /> {rawProyecto.estado ?? activeProject?.status ?? 'Proyecto activo'}</span>
      </header>

      {error && <div className="pm-alert" role="alert">{error}</div>}
      <section className="client-report-section">
        <div className="client-section-title">
          <div><span className="pm-eyebrow">REPORTE DE AVANCE</span><h2>Resumen ejecutivo</h2></div>
          <span className="client-currency-note">Importes en {currency}</span>
        </div>
        <div aria-busy={isLoading} className="pm-kpi-grid client-report-kpis">
          <ProjectKpiCard
            helper="Avance ponderado de entregables"
            icon="fa-chart-pie"
            progress={progress}
            title="Avance del Proyecto"
            tone="blue"
            value={isLoading ? '—' : `${progress}%`}
          />
          <ProjectKpiCard
            helper="Monto pagado / autorizado"
            icon="fa-wallet"
            progress={budgetPercent}
            title="Presupuesto Ejercido"
            tone="green"
            value={isLoading
              ? '—'
              : `${formatCurrency(paidAmountMxn, 'MXN')} / ${formatCurrency(authorizedAmountMxn, 'MXN')}`}
          />
          <article className="pm-kpi-card client-schedule-card">
            <div className="pm-kpi-heading"><span>Estado del Cronograma</span><span className="pm-kpi-icon"><i className="fa-solid fa-calendar-check" /></span></div>
            <strong className="pm-kpi-value">En Tiempo</strong>
            <span className="pm-kpi-helper">
              {completedMilestones} de {totalMilestones} hitos completados
            </span>
          </article>
        </div>
        <div className="client-report-summary-grid">
          <article className="pm-panel client-panel client-report-progress">
            <div className="pm-panel-heading">
              <div><span className="pm-eyebrow">ENTREGABLES</span><h2>Avance de entregables</h2></div>
            </div>
            <div className="client-report-ring">
              <div className="client-report-ring-value" style={{ '--client-progress': `${progress}%` }}>
                <span>{progress}%</span>
              </div>
              <div className="pm-progress-track"><span style={{ width: `${Math.min(100, progress)}%` }} /></div>
            </div>
            <div className="client-report-legend">
              <span><i className="client-legend-dot client-legend-dot--green" /> Aprobados</span>
              <span><i className="client-legend-dot client-legend-dot--amber" /> En revisión</span>
              <span><i className="client-legend-dot client-legend-dot--blue" /> En curso</span>
            </div>
          </article>
          <article className="pm-panel client-panel client-executive-summary">
            <div className="pm-panel-heading">
              <div><span className="pm-eyebrow">RESUMEN EJECUTIVO</span><h2>Hitos del proyecto</h2></div>
            </div>
            <div className="client-executive-row">
              <span className="client-summary-icon client-summary-icon--green"><i className="fa-solid fa-circle-check" /></span>
              <div><strong>Hitos completados recientemente</strong><small>{completedMilestones} hitos aprobados en el cronograma.</small></div>
            </div>
            <div className="client-executive-row">
              <span className="client-summary-icon client-summary-icon--blue"><i className="fa-solid fa-calendar-day" /></span>
              <div>
                <strong>Próximo hito a vencer</strong>
                <small>
                  {nextDeliverable?.titulo ?? 'Sin hito próximo'} · {localDateFormat(nextDeliverable?.fecha_compromiso ?? nextDeliverable?.fecha_entrega_programada)}
                </small>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section className="pm-panel client-panel client-billing-panel">
        <div className="pm-panel-heading">
          <div><span className="pm-eyebrow">CONTRATO Y ESTADO DE CUENTA</span><h2>Facturación</h2></div>
          <span className="client-currency-note">Moneda: {currency}</span>
        </div>
        <div aria-busy={isLoading} className="client-finance-summary">
          <article>
            <span>Monto Total Autorizado</span>
            <strong>{isLoading ? '—' : formatCurrency(authorizedAmountMxn, 'MXN')}</strong>
          </article>
          <article>
            <span>Pagado</span>
            <strong className="client-finance-paid">{isLoading ? '—' : formatCurrency(paidAmountMxn, 'MXN')}</strong>
          </article>
          <article>
            <span>Saldo Pendiente</span>
            <strong className="client-finance-due">{isLoading ? '—' : formatCurrency(balanceDueMxn, 'MXN')}</strong>
          </article>
        </div>
        <div className="client-invoice-toolbar">
          <div>
            <h3>Estado de Cuenta / Facturas</h3>
            <p>Subtotal, IVA del 16% y total facturado.</p>
          </div>
          <div className="client-invoice-filters">
            <SearchInput
              label="Buscar facturas"
              onChange={(value) => setFieldValue('search', value)}
              placeholder="Concepto o folio…"
              value={values.search}
            />
            <label className="pm-filter-control">
              <span>Estado</span>
              <select aria-label="Filtrar facturas por estado" onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
                <option value="all">Todos</option>
                <option value="paid">Pagada</option>
                <option value="pending">Pendiente</option>
                <option value="overdue">Vencida</option>
              </select>
            </label>
            <ExportToolbar columns={invoiceColumns} filename="estado-de-cuenta-cliente" rows={filteredInvoices} />
          </div>
        </div>
        <DataTable
          ariaLabel="Estado de cuenta y facturas del cliente"
          className="admin-print-target"
          columns={invoiceColumns}
          emptyMessage={isLoading ? 'Cargando facturas…' : 'No hay facturas con esos filtros.'}
          rows={filteredInvoices}
        />
        <div className="admin-table-footer">
          <span>{formatNumber(filteredInvoices.length)} de {formatNumber(invoices.length)} facturas</span>
          {isLoading && <span className="admin-loading-label">Actualizando estado de cuenta…</span>}
        </div>
      </section>
    </section>
  )
}

export { ClientBilling }
