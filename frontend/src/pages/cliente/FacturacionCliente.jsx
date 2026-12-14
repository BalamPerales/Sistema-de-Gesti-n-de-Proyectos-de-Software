import { useContext, useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Swal from 'sweetalert2'
import { BarraExportacion as ExportToolbar } from '../../components/BarraExportacion.jsx'
import { CampoBusqueda as SearchInput } from '../../components/CampoBusqueda.jsx'
import { TablaDatos as DataTable } from '../../components/TablaDatos.jsx'
import { TarjetaKpiProyecto as ProjectKpiCard } from '../../components/TarjetaKpiProyecto.jsx'
import Contexto from '../../context/Contexto.jsx'
import { clienteHttp as httpClient } from '../../context/servicios/clienteHttp.js'
import { formatearFecha as formatDate, formatearNumero as formatNumber } from '../../context/servicios/formateadores.js'
import { desempaquetarRespuesta as unwrapApiResponse } from '../../context/servicios/respuestaApi.js'
import { useFormulario as useForm } from '../../context/servicios/useFormulario.js'

const clientBillingFilters = { search: '' }
const EMPTY_INVOICES = []

const invoiceStatusLabels = {
  paid: 'Pagada',
  pending: 'Pendiente',
  overdue: 'Vencida',
}

const localDateFormat = (value) => {
  if (!value) return 'Sin fecha'
  const dateOnlyMatch = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/)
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

const FacturacionCliente = () => {
  const { proyectoActivoId: activeProjectId, proyectoActivo: activeProject } = useOutletContext()
  const { usuario: user, moneda: currency, formatearMoneda: formatCurrency } = useContext(Contexto)
  const { values, setFieldValue } = useForm(clientBillingFilters)
  const [statusFilter, setStatusFilter] = useState('all')
  const [billing, setBilling] = useState(null)
  const [isLoading, setIsLoading] = useState(Boolean(activeProjectId))
  const [isPayingId, setIsPayingId] = useState('')
  const [isDownloadingId, setIsDownloadingId] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true
    const loadBilling = async () => {
      if (!activeProjectId) return
      setIsLoading(true)
      setError('')
      try {
        const userId = encodeURIComponent(user?.id ?? user?.email ?? '')
        const data = unwrapApiResponse(await httpClient.get(
          `/client/billing?projectId=${encodeURIComponent(activeProjectId)}&userId=${userId}`,
        ))
        if (isMounted) setBilling(data)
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
  }, [activeProjectId, user?.email, user?.id])

  const invoices = billing?.invoices ?? EMPTY_INVOICES
  const project = billing?.project ?? activeProject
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

  const handlePayInvoice = async (invoice) => {
    const confirmation = await Swal.fire({
      icon: 'warning',
      title: 'Confirmar pago',
      text: `Se registrará el pago de ${formatCurrency(invoice.totalMxn, 'MXN')} por "${invoice.concept}".`,
      showCancelButton: true,
      confirmButtonText: 'Pagar factura',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#073B27',
    })
    if (!confirmation.isConfirmed) return

    setIsPayingId(invoice.id)
    setError('')
    try {
      const userId = String(user?.id ?? user?.email ?? '')
      const updatedInvoice = unwrapApiResponse(await httpClient.post(
        `/client/invoices/${encodeURIComponent(invoice.id)}/pay?projectId=${encodeURIComponent(activeProjectId)}&userId=${encodeURIComponent(userId)}`,
        { projectId: activeProjectId, userId },
      ))
      setBilling((current) => {
        if (!current) return current
        const updatedInvoices = current.invoices.map((item) => (
          item.id === updatedInvoice.id ? updatedInvoice : item
        ))
        const paidAmountMxn = updatedInvoices
          .filter((item) => item.status === 'paid')
          .reduce((total, item) => total + Number(item.totalMxn || 0), 0)
        return {
          ...current,
          invoices: updatedInvoices,
          paidAmountMxn,
          balanceDueMxn: Math.max(0, Number(current.authorizedAmountMxn) - paidAmountMxn),
        }
      })
      await Swal.fire({
        icon: 'success',
        title: 'Pago registrado',
        text: `Referencia: ${updatedInvoice.paymentReference}`,
        confirmButtonText: 'Aceptar',
      })
    } catch (requestError) {
      setError(requestError.message || 'No se pudo registrar el pago.')
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo pagar',
        text: requestError.message || 'Intenta de nuevo más tarde.',
        confirmButtonText: 'Aceptar',
      })
    } finally {
      setIsPayingId('')
    }
  }

  const downloadReceipt = async (invoice) => {
    setIsDownloadingId(invoice.id)
    try {
      const userId = encodeURIComponent(user?.id ?? user?.email ?? '')
      const receipt = unwrapApiResponse(await httpClient.get(
        `/client/invoices/${encodeURIComponent(invoice.id)}/receipt?projectId=${encodeURIComponent(activeProjectId)}&userId=${userId}`,
      ))
      const receiptInvoice = receipt.invoice
      const content = `<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><title>Comprobante ${escapeHtml(receipt.receiptNumber)}</title>
<style>body{font:16px/1.5 Arial,sans-serif;max-width:720px;margin:48px auto;padding:24px;color:#0f172a}h1{color:#1e3a8a}table{width:100%;border-collapse:collapse;margin:24px 0}td{padding:10px;border-bottom:1px solid #cbd5e1}.amount{text-align:right;font-weight:700}.note{color:#475569}</style></head>
<body><h1>Comprobante de pago</h1><p class="note">Referencia: ${escapeHtml(receipt.receiptNumber)}</p>
<p>Proyecto: ${escapeHtml(receipt.projectName)}</p><p>Concepto: ${escapeHtml(receiptInvoice.concept)}</p>
<table><tr><td>Subtotal</td><td class="amount">${escapeHtml(formatCurrency(receiptInvoice.subtotalMxn, 'MXN'))}</td></tr>
<tr><td>IVA</td><td class="amount">${escapeHtml(formatCurrency(receiptInvoice.taxMxn, 'MXN'))}</td></tr>
<tr><td>Total pagado</td><td class="amount">${escapeHtml(formatCurrency(receiptInvoice.totalMxn, 'MXN'))}</td></tr>
<tr><td>Fecha de pago</td><td class="amount">${escapeHtml(localDateFormat(receiptInvoice.paidAt))}</td></tr></table>
<p class="note">Comprobante generado desde el portal de cliente.</p></body></html>`
      const file = new Blob([content], { type: 'text/html;charset=utf-8' })
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = `comprobante-${receipt.receiptNumber}.html`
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
    } catch (requestError) {
      setError(requestError.message || 'No se pudo descargar el comprobante.')
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo descargar',
        text: requestError.message || 'Intenta de nuevo más tarde.',
        confirmButtonText: 'Aceptar',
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
                disabled={Boolean(isPayingId)}
                onClick={() => handlePayInvoice(invoice)}
                type="button"
              >
                <i className={`fa-solid ${isPayingId === invoice.id ? 'fa-spinner fa-spin' : 'fa-credit-card'}`} />
                Pagar Factura
              </button>
            )}
        </div>
      ),
      exportValue: (invoice) => invoice.status === 'paid' ? 'Comprobante disponible' : 'Pago disponible',
    },
  ]

  const completedMilestones = Number(
    project?.milestonesCompleted
      ?? project?.milestones?.filter((milestone) => milestone.status === 'completed').length
      ?? 0,
  )
  const totalMilestones = Number(project?.milestonesTotal ?? project?.milestones?.length ?? 0)
  const progress = Number(project?.progress) || 0
  const budgetPercent = project?.budgetAuthorizedMxn
    ? Math.min(100, Number(project.budgetConsumedMxn) / Number(project.budgetAuthorizedMxn) * 100)
    : 0

  return (
    <section className="pm-page client-page">
      <header className="pm-page-header">
        <div>
          <span className="pm-eyebrow">SEGUIMIENTO FINANCIERO</span>
          <h1>Reportes y Facturación</h1>
          <p>Consulta el avance ejecutivo y el estado de cuenta de {project?.name ?? 'tu proyecto'}.</p>
        </div>
        <span className="pm-status-pill"><i /> {project?.status ?? 'Proyecto activo'}</span>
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
            helper="Monto consumido / autorizado"
            icon="fa-wallet"
            progress={budgetPercent}
            title="Presupuesto Consumido"
            tone="green"
            value={isLoading
              ? '—'
              : `${formatCurrency(project?.budgetConsumedMxn ?? 0, 'MXN')} / ${formatCurrency(project?.budgetAuthorizedMxn ?? 0, 'MXN')}`}
          />
          <article className="pm-kpi-card client-schedule-card">
            <div className="pm-kpi-heading"><span>Estado del Cronograma</span><span className="pm-kpi-icon"><i className="fa-solid fa-calendar-check" /></span></div>
            <strong className="pm-kpi-value">{project?.scheduleStatus ?? 'En Tiempo'}</strong>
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
              <div><strong>Próximo hito a vencer</strong><small>{project?.nextDelivery?.title ?? 'Sin hito próximo'} · {localDateFormat(project?.nextDelivery?.date)}</small></div>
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
            <strong>{isLoading ? '—' : formatCurrency(billing?.authorizedAmountMxn ?? 0, 'MXN')}</strong>
          </article>
          <article>
            <span>Pagado</span>
            <strong className="client-finance-paid">{isLoading ? '—' : formatCurrency(billing?.paidAmountMxn ?? 0, 'MXN')}</strong>
          </article>
          <article>
            <span>Saldo Pendiente</span>
            <strong className="client-finance-due">{isLoading ? '—' : formatCurrency(billing?.balanceDueMxn ?? 0, 'MXN')}</strong>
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

export { FacturacionCliente }
export default FacturacionCliente
